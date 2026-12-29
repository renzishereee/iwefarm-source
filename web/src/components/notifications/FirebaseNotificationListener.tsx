import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { onMessageListener } from '@/lib/firebase-messaging';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import showFirebaseToast from './FirebaseToast';

export default function FirebaseNotificationListener() {
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!isAuthenticated) return;

        let unsubscribe: (() => void) | null = null;

        try {
            unsubscribe = onMessageListener((payload) => {
                console.log('[Foreground] Firebase message received:', payload);

                const title = payload.notification?.title || 'Thông báo mới';
                const body = payload.notification?.body || '';
                const notificationType = payload.data?.type || 'other';

                showFirebaseToast({
                    title,
                    body,
                    type: notificationType,
                    duration: 6000,
                });

                queryClient.invalidateQueries({ queryKey: ['user-notifications'] });

                console.log('[Foreground] Notification displayed and cache invalidated');
            });
        } catch (error) {
            console.error('[Foreground] Error setting up Firebase listener:', error);
        }

        return () => {
            if (unsubscribe && typeof unsubscribe === 'function') {
                unsubscribe();
            }
        };
    }, [isAuthenticated, queryClient]);

    return null;
}
