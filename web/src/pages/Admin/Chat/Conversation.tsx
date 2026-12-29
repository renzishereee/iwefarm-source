import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Send, Trash2, Check, CheckCheck, MoreVertical } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { Conversation, Message, User } from '@/types/message';
import { useWebSocket } from '@/hooks/useWebSocket-clean';

interface ConversationViewProps {
    conversation: Conversation;
    onlineUsers: User[];
    onBack: () => void;
}

export default function ConversationView({ conversation, onlineUsers, onBack }: ConversationViewProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [newMessage, setNewMessage] = useState('');
    const [messages, setMessages] = useState<Message[]>([]);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement | null>(null);
    const loadedConversationRef = useRef<string | null>(null);
    const shouldScrollToBottomRef = useRef<boolean>(false);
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
                console.log('📨 Processing new message:', data.message.id);
                const container = messagesContainerRef.current as HTMLElement | null;
                const atBottom = container ? isContainerAtBottom(container) : true;

                setMessages(prev => {
                    const exists = prev.some(m => m.id === data.message.id);
                    if (exists) {
                        console.log('⚠️ Message already exists, skipping:', data.message.id);
                        return prev;
                    }
                    console.log('✅ Adding new message:', data.message.id);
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

        if (loadedConversationRef.current === String(conversationId)) {
            return;
        }

        if (loadedConversationRef.current !== String(conversationId)) {
            setMessages([]);
        }

        console.log('Loading ALL messages for conversation:', conversationId);
        setMessagesLoading(true);

        const handleMessages = (data: any) => {
            if (data?.success && Array.isArray(data.messages)) {
                setMessages(data.messages);
                loadedConversationRef.current = String(conversationId);
                shouldScrollToBottomRef.current = true;
            }
            setMessagesLoading(false);
            socket.off && socket.off('conversationMessages', handleMessages);
        };

        if (socket.once) {
            socket.once('conversationMessages', handleMessages);
        } else {
            socket.on('conversationMessages', handleMessages);
        }
        socket.emit('getConversationMessages', {
            otherUserId: conversationId
        });

        return () => {
            socket.off('conversationMessages', handleMessages);
        };
    }, [socket, isConnected, conversation?.otherUser?.id]);

    const handleScroll = useCallback(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        if (isContainerAtBottom(container)) {
            setHasNewMessages(false);
        }
    }, []);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const content = newMessage.trim();
        if (!content || !socket || !isConnected) return;

        setSending(true);
        sendMessage(conversation.otherUser.id, content);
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
        const hasTZ = /[zZ]|[+\-]\d{2}:?\d{2}$/.test(dateString);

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
                if (timeMatch) {
                    return `${timeMatch[1]}:${timeMatch[2]}`;
                }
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
        <div className="flex-1 flex flex-col border-2 bg-white shadow-sm rounded min-h-0 h-full">
            <div className="flex items-center gap-3 p-3 border-b bg-white z-10">
                <Button variant="ghost" size="sm" onClick={onBack} className="ml-1">
                    <ArrowLeft className="h-5 w-5" />
                </Button>

                <Avatar className="h-10 w-10">
                    <AvatarImage src={conversation.otherUser.avatar} />
                    <AvatarFallback>
                        {conversation.otherUser.full_name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold">{conversation.otherUser.full_name}</h3>
                            <div className="text-xs text-muted-foreground">{isOnline ? 'Hoạt động gần đây' : 'Offline'}</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 relative min-h-0">
                <div
                    ref={messagesContainerRef}
                    onScroll={handleScroll}
                    className="absolute inset-0 overflow-y-auto p-6 bg-gray-50"
                    style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
                >
                    {messagesLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            <span className="ml-2">{t('admin.chat.loadingMessages')}</span>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>{t('admin.chat.noMessagesYet')}</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {messages.map((message) => {
                                const isSentByAdmin = message.from_user_id !== conversation.otherUser.id;
                                return (
                                    <div key={message.id} className={`flex items-end gap-2 ${isSentByAdmin ? 'justify-end' : 'justify-start'}`}>
                                        {!isSentByAdmin && (
                                            <div className="flex-shrink-0">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={conversation.otherUser.avatar} />
                                                    <AvatarFallback className="text-xs">
                                                        {conversation.otherUser.full_name.charAt(0).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                            </div>
                                        )}

                                        <div className={`flex flex-col ${isSentByAdmin ? 'items-end' : 'items-start'} max-w-[75%]`}>
                                            <div className={`${isSentByAdmin ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200'} px-4 py-2 rounded-2xl shadow-sm break-words`}>
                                                <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                                            </div>
                                            <div className="mt-1 px-2">
                                                <span className="text-[11px] text-muted-foreground">
                                                    {formatMessageTime(message.created_at)}
                                                </span>
                                            </div>
                                        </div>

                                        {isSentByAdmin && (
                                            <div className="flex-shrink-0 w-8" />
                                        )}
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>
                    )}
                </div>

                {hasNewMessages && (
                    <div className="absolute right-6 bottom-6">
                        <Button
                            size="sm"
                            className="shadow-lg"
                            onClick={() => {
                                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
                                setHasNewMessages(false);
                            }}
                        >
                            {t('admin.chat.viewNewMessages')}
                        </Button>
                    </div>
                )}
            </div>

            <div className="h-[60px] border-t bg-white flex-shrink-0">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3 h-full px-4">
                    <div className="flex-1 h-full">
                        <div className="relative h-full flex items-center">
                            <textarea
                                id="message-input"
                                name="message"
                                aria-label="Message"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder={!isConnected ? t('admin.chat.placeholderDisconnected') : t('admin.chat.typeMessageShort')}
                                className="w-full rounded-full h-[36px] max-h-[36px] min-h-[36px] px-3 py-2 text-sm bg-white border border-gray-200 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-100 resize-none overflow-hidden leading-5"
                                style={{ paddingRight: '3.25rem' }}
                                rows={1}
                                disabled={!isConnected}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage(e);
                                    }
                                }}
                            />

                            <Button
                                type="submit"
                                aria-label="Send message"
                                disabled={!newMessage.trim() || sending || !isConnected}
                                size="icon"
                                className={`absolute right-2 top-1/2 -translate-y-1/2 h-[28px] w-[28px] rounded-full p-0 shadow-sm ${(!newMessage.trim() || sending || !isConnected) ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-emerald-500 text-white hover:bg-emerald-600'}`}
                            >
                                {sending ? '...' : <Send className="h-3.5 w-3.5" />}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}