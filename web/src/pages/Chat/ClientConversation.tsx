import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Conversation, Message, User } from '@/types/message';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/useWebSocket-clean';

interface ClientConversationProps {
    conversation: Conversation;
    onlineUsers: User[];
    onBack: () => void;
    onSendPending?: (content: string) => void;
}

export default function ClientConversation({ conversation, onlineUsers, onBack, onSendPending }: ClientConversationProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [newMessage, setNewMessage] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [sending, setSending] = useState(false);
    const INITIAL_PAGE_SIZE = 6;
    const OLDER_PAGE_SIZE = 20;
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement | null>(null);
    const loadedConversationRef = useRef<string | number | null>(null);
    const shouldScrollToBottomRef = useRef<boolean>(false);
    const scrollDebounceRef = useRef<number | null>(null);
    const [hasNewMessages, setHasNewMessages] = useState(false);

    const isContainerAtBottom = (container: HTMLElement) => {
        const tolerance = 40;
        return container.scrollHeight - container.scrollTop - container.clientHeight < tolerance;
    };

    const {
        socket,
        isConnected,
        joinConversation,
        leaveConversation,
        sendMessage,
        deleteMessage
    } = useWebSocket({
        onNewMessage: (data: any) => {
            if (data?.message) {
                const container = messagesContainerRef.current as HTMLElement | null;
                const atBottom = container ? isContainerAtBottom(container) : true;

                setMessages(prev => {
                    const exists = prev.some(m => m.id === data.message.id);
                    if (exists) return prev;
                    return [...prev, data.message];
                });

                if (atBottom) {
                    shouldScrollToBottomRef.current = true;
                } else {
                    setHasNewMessages(true);
                }
            }
        },
        onMessageDeleted: (data: any) => {
            if (data?.messageId) {
                setMessages(prev => prev.filter(m => m.id !== data.messageId));
            }
        }
    });

    useEffect(() => {
        if (shouldScrollToBottomRef.current) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            shouldScrollToBottomRef.current = false;
        }
    }, [messages]);

    useEffect(() => {
        if (socket && isConnected && conversation?.otherUser?.id) {
            joinConversation(conversation.otherUser.id);
        }
        return () => {
            if (socket && conversation?.otherUser?.id) {
                leaveConversation(conversation.otherUser.id);
            }
        };
    }, [socket, isConnected, conversation?.otherUser?.id, joinConversation, leaveConversation]);

    useEffect(() => {
        const conversationId = conversation?.otherUser?.id;

        if (!socket || !isConnected || !conversationId) {
            return;
        }

        if (loadedConversationRef.current === conversationId) return;

        if (loadedConversationRef.current !== conversationId) setMessages([]);

        setMessagesLoading(true);

        const handleMessages = (data: any) => {
            if (data?.success && Array.isArray(data.messages)) {
                setMessages(data.messages);
                loadedConversationRef.current = conversationId;
                setHasMore(data.messages.length >= INITIAL_PAGE_SIZE);
                shouldScrollToBottomRef.current = true;
            }
            setMessagesLoading(false);
            socket.off('conversationMessages', handleMessages);
        };

        socket.on('conversationMessages', handleMessages);
        socket.emit('getConversationMessages', { otherUserId: conversationId, limit: INITIAL_PAGE_SIZE });

        return () => {
            socket.off('conversationMessages', handleMessages);
        };
    }, [socket, isConnected, conversation?.otherUser?.id]);

    const loadOlderMessages = useCallback(() => {
        const conversationId = conversation?.otherUser?.id;
        if (!socket || !isConnected || !conversationId) return;
        if (loadingOlder || !hasMore) return;
        if (messages.length === 0) return;

        const earliestId = messages[0]?.id;
        if (!earliestId) return;

        setLoadingOlder(true);

        const handleOlder = (data: any) => {
            if (data?.success && Array.isArray(data.messages)) {
                const newMessages = data.messages;
                if (newMessages.length > 0) {
                    const container = messagesContainerRef.current;
                    const prevScroll = container?.scrollHeight || 0;
                    setMessages(prev => [...newMessages, ...prev]);
                    setTimeout(() => {
                        const nowScroll = container?.scrollHeight || 0;
                        if (container) container.scrollTop = nowScroll - prevScroll;
                    }, 0);
                }
                if (newMessages.length < OLDER_PAGE_SIZE) setHasMore(false);
            }
            setLoadingOlder(false);
            socket.off('conversationMessages', handleOlder);
        };

        socket.on('conversationMessages', handleOlder);
        socket.emit('getConversationMessages', { otherUserId: conversationId, beforeMessageId: earliestId, limit: OLDER_PAGE_SIZE });
    }, [socket, isConnected, loadingOlder, hasMore, messages, conversation?.otherUser?.id]);

    const handleScroll = useCallback(() => {
        const container = messagesContainerRef.current;
        if (!container) return;
        if (scrollDebounceRef.current) window.clearTimeout(scrollDebounceRef.current);
        scrollDebounceRef.current = window.setTimeout(() => {
            if (container.scrollTop < 150) loadOlderMessages();
            if (isContainerAtBottom(container)) setHasNewMessages(false);
        }, 100);
    }, [loadOlderMessages]);

    useEffect(() => {
        return () => { if (scrollDebounceRef.current) window.clearTimeout(scrollDebounceRef.current); };
    }, []);

    const handleSendMessage = async (e?: React.SyntheticEvent) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const content = newMessage.trim();
        if (!content || !socket || !isConnected) return;

        setSending(true);
        if (!conversation.otherUser?.id) {
            try { onSendPending?.(content); } catch (e) { console.warn(e); }
        } else {
            sendMessage(conversation.otherUser.id, content);
        }
        setNewMessage('');
        setTimeout(() => setSending(false), 1000);
    };

    const handleDeleteMessage = (messageId: number) => {
        if (!confirm(t('admin.chat.confirmDeleteMessage'))) return;
        deleteMessage(messageId);
    };

    const formatMessageTime = (dateString: string) => {
        if (!dateString) return '';
        const localLike = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/;
        const hasTZ = /[zZ]|[+-]\d{2}:?\d{2}$/.test(dateString);
        try {
            if (localLike.test(dateString) && !hasTZ) {
                const s = dateString.replace('T', ' ');
                const [datePart, timePart] = s.split(' ');
                const [y, mo, d] = datePart.split('-').map(Number);
                const [hh, mm, ss] = timePart.split(':').map(Number);
                const dt = new Date(y, mo - 1, d, hh, mm, ss);
                return dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            }
            if (hasTZ) {
                if (/[zZ]$/.test(dateString)) {
                    const parsed = new Date(dateString);
                    const hh = String(parsed.getUTCHours()).padStart(2, '0');
                    const mm = String(parsed.getUTCMinutes()).padStart(2, '0');
                    return `${hh}:${mm}`;
                }
                const timeMatch = dateString.match(/[T ](\d{2}):(\d{2})/);
                if (timeMatch) return `${timeMatch[1]}:${timeMatch[2]}`;
            }
            const parsed = new Date(dateString);
            return parsed.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
        } catch (e) {
            const fallback = new Date(dateString);
            return fallback.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        }
    };

    const isOnline = onlineUsers.some(user => user.id === conversation.otherUser.id);

    return (
        <div className="flex-1 flex items-stretch h-full">
            <div className="flex-1 flex flex-col bg-white shadow-sm rounded min-h-0 h-full">
                <div className="flex items-center gap-3 p-3 border-b sticky top-0 bg-white z-10">
                    <Button variant="ghost" size="sm" onClick={onBack} className="ml-1"><ArrowLeft className="h-5 w-5" /></Button>
                    <Avatar className="h-10 w-10"><AvatarImage src={conversation.otherUser.avatar} /><AvatarFallback>{conversation.otherUser.full_name.charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                    <div className="flex-1">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-sm font-semibold">{conversation.otherUser.full_name}</h3>
                                <div className="text-xs text-muted-foreground">{isOnline ? 'Hoạt động gần đây' : 'Offline'}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div ref={messagesContainerRef} onScroll={handleScroll} className="relative flex-1 h-full overflow-y-auto p-6 pb-24 bg-gray-100" style={{ backgroundImage: "url('/placeholder.svg')", backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }}>
                    {messagesLoading ? (
                        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div><span className="ml-2">{t('admin.chat.loadingMessages')}</span></div>
                    ) : messages.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground"><p>{t('admin.chat.noMessagesYet')}</p></div>
                    ) : (
                        <div className="space-y-6">
                            {loadingOlder && (<div className="flex items-center justify-center mb-4"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" /><span className="ml-2 text-sm text-muted-foreground">{t('admin.chat.loadingOlderMessages')}</span></div>)}
                            {messages.map((message) => {
                                const isSentByAdmin = message.from_user_id !== conversation.otherUser.id;
                                return (
                                    <div key={message.id} className={`flex items-end ${isSentByAdmin ? 'justify-end' : 'justify-start'}`}>
                                        {!isSentByAdmin && (<div className="mr-3"><Avatar className="h-8 w-8"><AvatarImage src={conversation.otherUser.avatar} /></Avatar></div>)}
                                        <div className={`max-w-[70%] ${isSentByAdmin ? 'text-right' : 'text-left'}`}>
                                            <div className={`${isSentByAdmin ? 'bg-blue-600 text-white' : 'bg-white border'} inline-block p-3 rounded-2xl shadow-sm`}>
                                                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                            </div>
                                            <div className="mt-1 text-[11px] text-muted-foreground">{formatMessageTime(message.created_at)}</div>
                                        </div>
                                        {isSentByAdmin && (<div className="ml-3" />)}
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                            {hasNewMessages && (<div className="absolute right-4 bottom-24"><Button size="sm" onClick={() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); setHasNewMessages(false); }}>{t('admin.chat.viewNewMessages')}</Button></div>)}
                        </div>
                    )}
                </div>

                <div className="sticky bottom-0 z-10 border-t bg-white">
                    <form onSubmit={handleSendMessage} className="flex items-center gap-3 py-2">
                        <div className="flex-1 h-full">
                            <div className="relative h-full flex items-center">
                                <Textarea id="message-input" name="message" aria-label="Message" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder={!isConnected ? t('admin.chat.placeholderDisconnected') : t('admin.chat.typeMessageShort')} className="w-full rounded-full h-[36px] min-h-0 px-3 py-0 text-sm bg-white border border-gray-200 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-100" style={{ paddingRight: '3.25rem', resize: 'none' }} rows={1} disabled={!isConnected} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }} />

                                <Button type="submit" aria-label="Send message" disabled={!newMessage.trim() || sending || !isConnected} size="icon" className={`absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full p-0 shadow-sm ${(!newMessage.trim() || sending || !isConnected) ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}>{sending ? '...' : <Send className="h-4 w-4" />}</Button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
