export interface Message {
    id: number;
    from_user_id: number;
    to_user_id: number;
    content: string;
    attachments?: Attachment[];
    is_read: boolean;
    created_at: string;
    updated_at: string;
    read_at?: string;
    sender?: User;
    receiver?: User;
    fromUser?: User;
    toUser?: User;
}

export interface Attachment {
    type: 'image' | 'file' | 'document';
    url: string;
    name: string;
    size: number;
}

export interface Conversation {
    id: number | string;
    otherUser: User;
    lastMessage?: Message;
    unreadCount: number;
    created_at?: string;
    updated_at?: string;
    updatedAt?: string;
    isOnline?: boolean;
}

export interface User {
    id: number;
    full_name: string;
    email?: string;
    avatar?: string;
    avatar_url?: string;
    phone?: string;
    isOnline?: boolean;
    last_seen?: string;
    role?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
}

export interface ConversationsData {
    conversations: Conversation[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface MessagesData {
    messages: Message[];
    otherUser: User;
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface OnlineUsersData {
    onlineUsers: User[];
    count: number;
}

export interface SearchMessagesData {
    messages: Message[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}