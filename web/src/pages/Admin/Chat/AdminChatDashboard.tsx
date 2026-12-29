import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageCircle, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import AdminChatList from './AdminChatList';
import ConversationView from './Conversation';
import { Conversation, User } from '@/types/message';

export default function AdminChatDashboard() {
    const { t } = useTranslation();
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [onlineUsers] = useState<User[]>([]);

    const handleSelectConversation = (conversation: Conversation) => {
        setSelectedConversation(conversation);
    };

    const handleBackToList = () => {
        setSelectedConversation(null);
    };

    return (
        <div className="flex h-full gap-6">
            <div className={`w-full md:w-96 flex-shrink-0 ${selectedConversation ? 'hidden md:block' : 'block'
                }`}>
                <AdminChatList
                    onSelectConversation={handleSelectConversation}
                    selectedConversationId={selectedConversation?.otherUser.id}
                />
            </div>

            <div className={`flex-1  border-3 border-black border-muted ${selectedConversation ? 'block' : 'hidden md:block'
                }`}>
                {selectedConversation ? (
                    <ConversationView
                        conversation={selectedConversation}
                        onlineUsers={onlineUsers}
                        onBack={handleBackToList}
                    />
                ) : (
                    <Card className="h-full flex items-center justify-center border-dashed border-2 border-muted">
                        <div className="text-center text-muted-foreground">
                            <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <h3 className="text-lg font-semibold mb-2">
                                {t('admin.chat.selectConversation')}
                            </h3>
                            <p>{t('admin.chat.selectConversationDescription')}</p>
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}