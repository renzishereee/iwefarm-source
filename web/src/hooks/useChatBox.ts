import { useState, useCallback } from 'react';

interface UseChatBoxProps {
    defaultOpen?: boolean;
}

export const useChatBox = ({ defaultOpen = false }: UseChatBoxProps = {}) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    const openChat = useCallback(() => {
        setIsOpen(true);
    }, []);

    const closeChat = useCallback(() => {
        setIsOpen(false);
    }, []);

    const toggleChat = useCallback(() => {
        setIsOpen(prev => !prev);
    }, []);

    return {
        isOpen,
        openChat,
        closeChat,
        toggleChat
    };
};