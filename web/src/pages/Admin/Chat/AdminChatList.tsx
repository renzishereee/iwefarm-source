import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, MessageCircle, Users, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/hooks/useWebSocket-clean';
import { Conversation, User } from '@/types/message';
import { messageApi } from '@/lib/api';

interface AdminChatListProps {
    onSelectConversation: (conversation: Conversation) => void;
    selectedConversationId?: number;
}

export default function AdminChatList({ onSelectConversation, selectedConversationId }: AdminChatListProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [supportContacts, setSupportContacts] = useState<User[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const isRequestingListRef = useRef(false);
    const hasInitializedRef = useRef(false);

    const {
        socket,
        isConnected,
        onlineUsers,
        getConversationList
    } = useWebSocket({
        onConversationList: (data: any) => {
            console.log('📋 Received conversation list:', data);
            if (data.success && data.conversations) {
                const formattedConversations = data.conversations.map((conv: any) => ({
                    id: conv.user.id,
                    otherUser: conv.user,
                    lastMessage: conv.lastMessage,
                    unreadCount: conv.unreadCount || 0,
                    isOnline: conv.isOnline || false,
                    updatedAt: conv.lastMessage?.created_at
                }));
                setConversations(formattedConversations);
                setLoading(false);
                setRefreshing(false);
                isRequestingListRef.current = false;
                hasInitializedRef.current = true;
            }
        },
        onConversationListUpdate: (data: any) => {
            console.log('🔔 Conversation list update event:', data);
        },
        onNewMessage: (data: any) => {
            if (data?.message) {
                setConversations(prev => {
                    const updatedConversations = [...prev];
                    const conversationIndex = updatedConversations.findIndex(
                        conv => conv.otherUser.id === data.message.from_user_id ||
                            conv.otherUser.id === data.message.to_user_id
                    );

                    if (conversationIndex !== -1) {
                        updatedConversations[conversationIndex] = {
                            ...updatedConversations[conversationIndex],
                            lastMessage: data.message,
                            unreadCount: data.message.from_user_id !== getCurrentUserId()
                                ? (updatedConversations[conversationIndex].unreadCount || 0) + 1
                                : 0,
                            updatedAt: data.message.created_at
                        };
                    } else if (data.message.from_user_id !== getCurrentUserId()) {
                        updatedConversations.unshift({
                            id: data.message.from_user_id,
                            otherUser: data.message.fromUser,
                            lastMessage: data.message,
                            unreadCount: 1,
                            isOnline: onlineUsers.some(u => u.id === data.message.from_user_id),
                            updatedAt: data.message.created_at
                        });
                    }

                    return updatedConversations.sort((a, b) =>
                        new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
                    );
                });
            }
        },
        onUserOnline: (data: any) => {
            if (data.userId) {
                setConversations(prev =>
                    prev.map(conv =>
                        conv.otherUser.id === data.userId
                            ? { ...conv, isOnline: true }
                            : conv
                    )
                );
            }
        },
        onUserOffline: (data: any) => {
            if (data.userId) {
                setConversations(prev =>
                    prev.map(conv =>
                        conv.otherUser.id === data.userId
                            ? { ...conv, isOnline: false }
                            : conv
                    )
                );
            }
        }
    });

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

    useEffect(() => {
        if (socket && isConnected && !isRequestingListRef.current && !hasInitializedRef.current) {
            console.log('🚀 Initializing conversation list request');
            setLoading(true);
            isRequestingListRef.current = true;
            getConversationList();
        }
    }, [socket, isConnected]);

    useEffect(() => {
        let cancelled = false;
        messageApi.getSupportContacts()
            .then((res: any) => {
                if (cancelled) return;
                setSupportContacts(res?.data?.contacts || []);
            })
            .catch((error) => {
                console.error('Failed to load support contacts:', error);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (!isConnected) {
            console.log('🔌 Connection lost, resetting flags');
            isRequestingListRef.current = false;
            hasInitializedRef.current = false;
        }
    }, [isConnected]);

    const handleRefresh = () => {
        if (socket && isConnected && !isRequestingListRef.current) {
            console.log('🔄 Manual refresh conversation list');
            setRefreshing(true);
            isRequestingListRef.current = true;
            getConversationList();
        }
    };

    const filteredConversations = conversations.filter(conv =>
        conv.otherUser.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        conv.otherUser.phone?.includes(searchTerm)
    );

    const quickContacts = supportContacts
        .filter((contact) =>
            !searchTerm ||
            contact.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            contact.phone?.includes(searchTerm) ||
            contact.email?.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .filter((contact) => !conversations.some((conversation) => conversation.otherUser.id === contact.id));

    const startQuickConversation = (contact: User) => {
        onSelectConversation({
            id: `support-${contact.id}`,
            otherUser: contact,
            unreadCount: 0,
            isOnline: contact.isOnline,
            updatedAt: '',
        });
    };

    const formatLastMessageTime = (dateString: string) => {
        if (!dateString) return '';

        try {
            const messageDate = new Date(dateString);
            const now = new Date();
            const diffInMinutes = Math.floor((now.getTime() - messageDate.getTime()) / (1000 * 60));

            if (diffInMinutes < 1) return 'Vừa xong';
            if (diffInMinutes < 60) return `${diffInMinutes} phút`;

            const diffInHours = Math.floor(diffInMinutes / 60);
            if (diffInHours < 24) return `${diffInHours} giờ`;

            const diffInDays = Math.floor(diffInHours / 24);
            if (diffInDays < 7) return `${diffInDays} ngày`;

            return messageDate.toLocaleDateString('vi-VN');
        } catch (error) {
            return '';
        }
    };

    const truncateMessage = (content: string, maxLength: number = 50) => {
        if (!content) return '';
        return content.length > maxLength ? content.substring(0, maxLength) + '...' : content;
    };

    return (
        <Card className="h-full flex flex-col">
            <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <MessageCircle className="h-5 w-5" />
                        {t('admin.chat.conversations')}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        <Badge variant={isConnected ? 'default' : 'destructive'}>
                            {isConnected ? 'Online' : 'Offline'}
                        </Badge>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={refreshing}
                        >
                            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('admin.chat.searchConversations')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />
                        {conversations.length} cuộc trò chuyện
                    </span>
                    <span className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        {onlineUsers.length} online
                    </span>
                </div>
            </CardHeader>

            <CardContent className="flex-1 p-0 overflow-hidden">
                <div className="h-full max-h-[calc(100vh-200px)] overflow-y-auto scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
                    {loading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            <span className="ml-2">{t('admin.chat.loading')}</span>
                        </div>
                    ) : filteredConversations.length === 0 && quickContacts.length === 0 ? (
                        <div className="text-center py-12 px-4">
                            <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">
                                {searchTerm ? t('admin.chat.noSearchResults') : t('admin.chat.noConversations')}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-1 p-2">
                            {quickContacts.length > 0 && (
                                <div className="px-2 pb-2">
                                    <div className="text-xs font-medium text-muted-foreground mb-2">Liên hệ nhanh</div>
                                    <div className="flex gap-2 overflow-x-auto pb-1">
                                        {quickContacts.map((contact) => (
                                            <button
                                                key={contact.id}
                                                type="button"
                                                onClick={() => startQuickConversation(contact)}
                                                className="flex min-w-[150px] items-center gap-2 rounded-md border bg-background p-2 text-left hover:bg-muted/50"
                                            >
                                                <Avatar className="h-8 w-8">
                                                    <AvatarImage src={contact.avatar_url} />
                                                    <AvatarFallback>{contact.full_name?.charAt(0)?.toUpperCase() || 'H'}</AvatarFallback>
                                                </Avatar>
                                                <div className="min-w-0">
                                                    <div className="truncate text-xs font-medium">{contact.full_name || contact.email || contact.phone}</div>
                                                    <div className="truncate text-[11px] text-muted-foreground">{contact.role === 'provider' ? 'Nhà vườn' : contact.role === 'admin' ? 'Admin' : 'Hỗ trợ'}</div>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                            {filteredConversations.map((conversation) => (
                                <div
                                    key={conversation.id}
                                    onClick={() => onSelectConversation(conversation)}
                                    className={`flex items-center gap-3 p-4 cursor-pointer border-b hover:bg-muted/50 transition-colors rounded-lg mx-1 ${selectedConversationId === conversation.otherUser.id ? 'bg-muted' : ''
                                        }`}
                                >
                                    <div className="relative">
                                        <Avatar className="h-12 w-12">
                                            <AvatarImage src={conversation.otherUser.avatar_url} />
                                            <AvatarFallback>
                                                {conversation.otherUser.full_name.charAt(0).toUpperCase()}
                                            </AvatarFallback>
                                        </Avatar>
                                        {conversation.isOnline && (
                                            <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 border-2 border-white rounded-full"></div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <h3 className="font-semibold text-sm truncate">
                                                {conversation.otherUser.full_name}
                                            </h3>
                                            <div className="flex items-center gap-2">
                                                {conversation.unreadCount > 0 && (
                                                    <Badge variant="destructive" className="h-5 min-w-[20px] text-xs">
                                                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                                                    </Badge>
                                                )}
                                                <span className="text-xs text-muted-foreground">
                                                    {formatLastMessageTime(conversation.updatedAt || '')}
                                                </span>
                                            </div>
                                        </div>

                                        <p className="text-xs text-muted-foreground truncate">
                                            {conversation.otherUser.phone}
                                        </p>

                                        {conversation.lastMessage && (
                                            <p className="text-sm text-muted-foreground truncate mt-1">
                                                {truncateMessage(conversation.lastMessage.content)}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
