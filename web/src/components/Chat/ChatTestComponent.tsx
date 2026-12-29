import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { useChat } from '@/contexts/ChatContext';

export const ChatTestComponent = () => {
    const { isOpen, openChat, closeChat, toggleChat } = useChat();

    return (
        <div className="fixed top-4 left-4 z-50 bg-white p-4 rounded-lg shadow-lg border">
            <h3 className="font-bold mb-2">Chat Test Controls</h3>
            <div className="flex gap-2 flex-col">
                <Button onClick={openChat} size="sm" variant="outline">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Mở Chat
                </Button>
                <Button onClick={closeChat} size="sm" variant="outline">
                    Đóng Chat
                </Button>
                <Button onClick={toggleChat} size="sm" variant="outline">
                    Toggle Chat
                </Button>
                <div className="text-xs text-muted-foreground mt-2">
                    Status: {isOpen ? 'Mở' : 'Đóng'}
                </div>
            </div>
        </div>
    );
};

export default ChatTestComponent;