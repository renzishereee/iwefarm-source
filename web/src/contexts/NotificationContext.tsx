import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

interface NotificationContextType {
    connected: boolean;
    unreadCount: number;
}

const NotificationContext = createContext<NotificationContextType>({
    connected: false,
    unreadCount: 0,
});

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [connected, setConnected] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const queryClient = useQueryClient();
    const { user, isAuthenticated } = useAuth();

    useEffect(() => {
        if (!isAuthenticated || !user) {
            if (socket) {
                socket.close();
                setSocket(null);
                setConnected(false);
            }
            return;
        }

        const wsUrl = `${import.meta.env.VITE_WS_URL || 'ws://localhost:3000'}/notifications`;
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
            console.log('Notification WebSocket connected');
            setConnected(true);
            const token = localStorage.getItem('auth_token');
            if (token) {
                ws.send(JSON.stringify({
                    type: 'auth',
                    token
                }));
            }
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                switch (data.type) {
                    case 'notification':
                        const notification = data.notification;

                        toast({
                            title: notification.title,
                            description: notification.body,
                            duration: 5000,
                        });

                        setUnreadCount(prev => prev + 1);

                        queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
                        break;

                    case 'unread_count':
                        setUnreadCount(data.count || 0);
                        break;

                    case 'auth_success':
                        console.log('Notification WebSocket authenticated');
                        break;

                    default:
                        console.log('Unknown notification message type:', data.type);
                }
            } catch (error) {
                console.error('Error parsing notification message:', error);
            }
        };

        ws.onclose = () => {
            console.log('Notification WebSocket disconnected');
            setConnected(false);
        };

        ws.onerror = (error) => {
            console.error('Notification WebSocket error:', error);
            setConnected(false);
        };

        setSocket(ws);

        return () => {
            ws.close();
            setSocket(null);
            setConnected(false);
        };
    }, [isAuthenticated, user, queryClient]);

    return (
        <NotificationContext.Provider value={{ connected, unreadCount }}>
            {children}
        </NotificationContext.Provider>
    );
};