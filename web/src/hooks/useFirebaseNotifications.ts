import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { initFirebaseMessagingFromEnv, requestPermissionAndGetToken, onMessageListener } from '@/lib/firebase-messaging';
import { notificationsApi } from '@/lib/api';
import { showFirebaseToast } from '@/components/notifications/FirebaseToast';

interface UseFirebaseNotificationsReturn {
    fcm_token: string | null;
    isInitialized: boolean;
    error: string | null;
}

export const useFirebaseNotifications = (): UseFirebaseNotificationsReturn => {
    const [fcm_token, setFcmToken] = useState<string | null>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { user, isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    useEffect(() => {
        if (!isAuthenticated || !user) {
            setFcmToken(null);
            setIsInitialized(false);
            setError(null);
            return;
        }

        const initFirebase = async () => {
            try {
                setError(null);

                initFirebaseMessagingFromEnv();

                const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
                if (!vapidKey) {
                    throw new Error('VITE_FIREBASE_VAPID_KEY not found in environment');
                }

                const token = await requestPermissionAndGetToken(vapidKey, {
                    registerSW: true,
                    swPath: '/firebase-messaging-sw.js'
                });

                setFcmToken(token);
                setIsInitialized(true);

                try {
                    if (user?.id) {
                        await notificationsApi.updateFcmToken({
                            userId: user.id,
                            fcm_token: token
                        });
                        console.log('FCM Token successfully sent to backend');
                    }
                } catch (apiError) {
                    console.error('Failed to update FCM token on server:', apiError);
                }

                console.log('Firebase FCM token initialized:', token);
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Firebase initialization failed';
                setError(errorMessage);
                console.error('Firebase initialization error:', err);
            }
        };

        initFirebase();
    }, [isAuthenticated, user]);

    useEffect(() => {
        if (!isInitialized) return;

        let unsubscribe: (() => void) | null = null;

        try {
            unsubscribe = onMessageListener((payload) => {
                console.log('Received foreground Firebase message:', payload);

                showFirebaseToast({
                    title: payload.notification?.title || 'Thông báo mới',
                    body: payload.notification?.body || '',
                    type: payload.data?.type || 'other',
                    duration: 6000,
                });

                queryClient.invalidateQueries({ queryKey: ['user-notifications'] });
            });
        } catch (err) {
            console.error('Error setting up Firebase message listener:', err);
        }

        return () => {
            if (unsubscribe && typeof unsubscribe === 'function') {
                unsubscribe();
            }
        };
    }, [isInitialized, queryClient]);

    return {
        fcm_token,
        isInitialized,
        error
    };
};