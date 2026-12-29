import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Bot, MessageCircle, Send, Minimize2, Maximize2, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/useWebSocket-clean';
import { Message, User } from '@/types/message';
import { messageApi } from '@/lib/api';

interface ClientChatBoxProps {
    isOpen: boolean;
    onToggle: () => void;
    adminUser?: User;
}

export default function ClientChatBox({ isOpen, onToggle, adminUser }: ClientChatBoxProps) {
    const location = useLocation();
    const { t } = useTranslation();
    const { toast } = useToast();
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isMinimized, setIsMinimized] = useState(false);
    const [hasNewMessages, setHasNewMessages] = useState(false);
    const [sending, setSending] = useState(false);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [supportContacts, setSupportContacts] = useState<User[]>([]);
    const [selectedContactId, setSelectedContactId] = useState<number | null>(adminUser?.id || null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const shouldScrollToBottomRef = useRef<boolean>(false);
    const loadedConversationRef = useRef<boolean>(false);

    const DEFAULT_ADMIN_ID = 1;
    const selectedSupportContact = supportContacts.find((contact) => contact.id === selectedContactId) || supportContacts[0] || adminUser || null;
    const targetAdminId = selectedSupportContact?.id || DEFAULT_ADMIN_ID;
    const shouldHideFloatingChat = location.pathname.startsWith('/campaigns/free-tree');

    const isContainerAtBottom = (container: HTMLElement) => {
        const tolerance = 40;
        return container.scrollHeight - container.scrollTop - container.clientHeight < tolerance;
    };

    const {
        socket,
        isConnected,
        sendMessage,
        joinConversation,
        leaveConversation,
        getConversationMessages
    } = useWebSocket({
        onNewMessage: (data: any) => {
            if (data?.message) {
                console.log('📨 New message received:', data.message);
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

                if (isMinimized || !isOpen) {
                    setHasNewMessages(true);
                }
            }
        }
    });

    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            setSupportContacts([]);
            return;
        }

        let cancelled = false;
        messageApi.getSupportContacts()
            .then((res: any) => {
                if (cancelled) return;
                const contacts = res?.data?.contacts || [];
                setSupportContacts(contacts);
                if (contacts[0]?.id) {
                    setSelectedContactId((current) => current || contacts[0].id);
                }
            })
            .catch((error) => {
                console.error('Failed to load support contacts:', error);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        loadedConversationRef.current = false;
        setMessages([]);
        setHasMore(true);
    }, [targetAdminId]);

    useEffect(() => {
        if (shouldScrollToBottomRef.current) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            shouldScrollToBottomRef.current = false;
        }
    }, [messages]);

    useEffect(() => {
        if (isOpen && socket && isConnected && !loadedConversationRef.current) {
            console.log('Joining conversation with admin:', targetAdminId);
            joinConversation(targetAdminId);

            setMessagesLoading(true);
            const handleMessages = (data: any) => {
                if (data?.success && Array.isArray(data.messages)) {
                    setMessages(data.messages);
                    setHasMore(data.pagination?.hasMore || false);
                    shouldScrollToBottomRef.current = true;
                    loadedConversationRef.current = true;
                }
                setMessagesLoading(false);
                socket.off('conversationMessages', handleMessages);
            };

            socket.once('conversationMessages', handleMessages);
            getConversationMessages(targetAdminId, { limit: 20 });
        }

        return () => {
            if (socket && isConnected) {
                leaveConversation(targetAdminId);
            }
        };
    }, [isOpen, socket, isConnected, targetAdminId, joinConversation, leaveConversation]);

    useEffect(() => {
        if (isOpen && !isMinimized) {
            setHasNewMessages(false);
        }
    }, [isOpen, isMinimized]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        const content = newMessage.trim();
        if (!content || !socket || !isConnected) return;

        setSending(true);
        sendMessage(targetAdminId, content);
        setNewMessage('');

        setTimeout(() => setSending(false), 1000);
    };

    const formatMessageTime = (dateString: string) => {
        if (!dateString) return '';

        try {
            const localLike = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$/;
            const hasTZ = /[zZ]|[+-]\d{2}:?\d{2}$/.test(dateString);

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
            return parsed.toLocaleTimeString('vi-VN', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Asia/Ho_Chi_Minh'
            });
        } catch (e) {
            const fallback = new Date(dateString);
            return fallback.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        }
    };

    const getCurrentUserId = () => {
        try {
            const token = localStorage.getItem('auth_token');
            if (token) {
                const payload = JSON.parse(atob(token.split('.')[1]));
                return payload.userId || payload.id;
            }
        } catch (error) {
            console.error('Error getting current user ID:', error);
        }
        return null;
    };

    if (shouldHideFloatingChat) {
        return null;
    }

    if (!isOpen) {
        return (
            <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
                <Button asChild className="h-12 w-12 rounded-full shadow-lg" size="icon" variant="secondary">
                    <Link to="/ai-chat" aria-label="Mở trợ lý AI iWE FARM">
                        <Bot className="h-5 w-5" />
                    </Link>
                </Button>
                <Button
                    onClick={onToggle}
                    className="h-14 w-14 rounded-full shadow-lg"
                    size="icon"
                    aria-label="Mở chat hỗ trợ"
                >
                    <MessageCircle className="h-6 w-6" />
                    {hasNewMessages && (
                        <Badge className="absolute -top-2 -right-2 h-6 w-6 p-0 flex items-center justify-center">
                            !
                        </Badge>
                    )}
                </Button>
            </div>
        );
    }

    return (
        <Card className="fixed bottom-6 right-6 w-80 h-96 shadow-xl z-50 flex flex-col">
            <CardHeader className="pb-3 px-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                            <AvatarImage src={selectedSupportContact?.avatar_url || adminUser?.avatar_url} />
                            <AvatarFallback>
                                {selectedSupportContact?.full_name?.charAt(0) || adminUser?.full_name?.charAt(0) || 'A'}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h3 className="text-sm font-semibold">
                                {selectedSupportContact?.full_name || adminUser?.full_name || 'Hỗ trợ'}
                            </h3>
                            <div className="flex items-center gap-1">
                                <div className={`h-2 w-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-gray-400'
                                    }`} />
                                <span className="text-xs text-muted-foreground">
                                    {isConnected ? 'Trực tuyến' : 'Ngoại tuyến'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <Link to="/ai-chat" aria-label="Mở trợ lý AI iWE FARM">
                                <Bot className="h-4 w-4" />
                            </Link>
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setIsMinimized(!isMinimized)}
                        >
                            {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={onToggle}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>

            {!isMinimized && (
                <>
                    {supportContacts.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto border-t px-3 py-2">
                            {supportContacts.map((contact) => (
                                <button
                                    key={contact.id}
                                    type="button"
                                    onClick={() => setSelectedContactId(contact.id)}
                                    className={`shrink-0 rounded-md border px-2 py-1 text-xs ${targetAdminId === contact.id ? 'border-primary bg-primary/10 text-primary' : 'bg-background text-muted-foreground'}`}
                                >
                                    {contact.role === 'provider' ? 'Nhà vườn' : contact.role === 'admin' ? 'Admin' : 'Hỗ trợ'}
                                </button>
                            ))}
                        </div>
                    )}
                    <CardContent className="flex-1 p-0 overflow-hidden">
                        <div
                            ref={messagesContainerRef}
                            className="h-full overflow-y-auto p-4 bg-gray-50"
                        >
                            {messagesLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">Bắt đầu cuộc trò chuyện</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {messages.map((message) => {
                                        const isSentByMe = message.from_user_id === getCurrentUserId();
                                        return (
                                            <div
                                                key={message.id}
                                                className={`flex ${isSentByMe ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div className={`max-w-[80%] ${isSentByMe ? 'order-2' : 'order-1'}`}>
                                                    <div className={`
                                                        inline-block p-3 rounded-2xl text-sm
                                                        ${isSentByMe
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-white border shadow-sm'
                                                        }
                                                    `}>
                                                        {message.content}
                                                    </div>
                                                    <div className="mt-1 text-xs text-muted-foreground text-center">
                                                        {formatMessageTime(message.created_at)}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </div>
                            )}
                        </div>
                    </CardContent>

                    <div className="border-t p-3">
                        <form onSubmit={handleSendMessage} className="flex gap-2">
                            <Textarea
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                placeholder={!isConnected ? 'Đang kết nối...' : 'Nhập tin nhắn...'}
                                className="flex-1 min-h-0 h-9 resize-none"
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
                                size="icon"
                                className="h-9 w-9"
                                disabled={!newMessage.trim() || sending || !isConnected}
                            >
                                {sending ? '...' : <Send className="h-4 w-4" />}
                            </Button>
                        </form>
                    </div>
                </>
            )}

            {hasNewMessages && isMinimized && (
                <Badge className="absolute -top-2 -left-2">
                    Tin nhắn mới
                </Badge>
            )}
        </Card>
    );
}
