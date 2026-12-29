import React, { createContext, useContext, ReactNode } from 'react';
import ClientChatBox from '@/components/Chat/ClientChatBox';
import { useChatBox } from '@/hooks/useChatBox';
import { User } from '@/types/message';
import { useLocation } from 'react-router-dom';

interface ChatContextType {
    isOpen: boolean;
    openChat: () => void;
    closeChat: () => void;
    toggleChat: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

interface ChatProviderProps {
    children: ReactNode;
    adminUser?: User;
    enabled?: boolean;
}

export const ChatProvider: React.FC<ChatProviderProps> = ({
    children,
    adminUser,
    enabled = true
}) => {
    const location = useLocation();
    const { isOpen, openChat, closeChat, toggleChat } = useChatBox();
    const pathname = location.pathname || window.location.pathname;
    const shouldHideFloatingChat =
        pathname.startsWith('/campaigns/free-tree') ||
        pathname.startsWith('/login') ||
        pathname.startsWith('/register');

    const contextValue: ChatContextType = {
        isOpen,
        openChat,
        closeChat,
        toggleChat
    };

    return (
        <ChatContext.Provider value={contextValue}>
            {children}
            {enabled && !shouldHideFloatingChat && (
                <ClientChatBox
                    isOpen={isOpen}
                    onToggle={toggleChat}
                    adminUser={adminUser}
                />
            )}
        </ChatContext.Provider>
    );
};

export const useChat = (): ChatContextType => {
    const context = useContext(ChatContext);
    if (!context) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};
