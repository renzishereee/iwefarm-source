import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/lib/api';
import { usersApi } from '@/lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

export default function PushNotificationPage() {
    const { toast } = useToast();
    const { t } = useTranslation();

    const [userId, setUserId] = useState('');
    const [selectedUser, setSelectedUser] = useState<any | null>(null);
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [actionUrl, setActionUrl] = useState('');

    const [userIdsCsv, setUserIdsCsv] = useState('');

    const [broadcastTitle, setBroadcastTitle] = useState('');
    const [broadcastBody, setBroadcastBody] = useState('');
    const [broadcastActionUrl, setBroadcastActionUrl] = useState('');

    const sendToUserMutation = useMutation({
        mutationFn: async (payload: any) => await notificationsApi.sendToUser(payload),
        onSuccess: (response) => {
            if (response?.data?.result?.success === false) {
                const fcmError = response.data.result;
                let errorMsg = t('pushNotification.toast.failedToSend');

                if (fcmError.errorType === 'invalid_token') {
                    errorMsg = t('pushNotification.toast.fcmTokenInvalid', {
                        token: fcmError.fcmToken?.slice(0, 20)
                    });
                } else if (fcmError.error) {
                    errorMsg = t('pushNotification.toast.fcmError', { error: fcmError.error });
                }

                toast({
                    title: t('pushNotification.toast.warning'),
                    description: errorMsg,
                    variant: 'destructive'
                });
            } else {
                toast({
                    title: t('pushNotification.toast.sendSuccess'),
                    description: t('pushNotification.toast.sendToUserSuccess')
                });
            }
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('pushNotification.toast.failedToSend');
            toast({
                title: t('pushNotification.toast.error'),
                description: errMsg,
                variant: 'destructive'
            });
        }
    });

    const sendToUsersMutation = useMutation({
        mutationFn: async (payload: any) => await notificationsApi.sendToUsers(payload),
        onSuccess: (response) => {
            if (response?.data?.results) {
                const failedTokens = response.data.results.filter(r => r.success === false);
                if (failedTokens.length > 0) {
                    const failedCount = failedTokens.length;
                    const totalCount = response.data.results.length;
                    toast({
                        title: t('pushNotification.toast.someNotificationsFailed'),
                        description: t('pushNotification.toast.fcmTokensFailedCount', {
                            failedCount,
                            totalCount
                        }),
                        variant: 'destructive'
                    });
                } else {
                    toast({
                        title: t('pushNotification.toast.sendSuccess'),
                        description: t('pushNotification.toast.sendToUsersSuccess')
                    });
                }
            } else {
                toast({
                    title: t('pushNotification.toast.sendSuccess'),
                    description: t('pushNotification.toast.sendToUsersPartialSuccess')
                });
            }
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('pushNotification.toast.failedToSend');
            toast({
                title: t('pushNotification.toast.error'),
                description: errMsg,
                variant: 'destructive'
            });
        }
    });

    const broadcastMutation = useMutation({
        mutationFn: async (payload: any) => await notificationsApi.broadcast(payload),
        onSuccess: (response) => {
            if (response?.data?.results) {
                const failedTokens = response.data.results.filter(r => r.success === false);
                if (failedTokens.length > 0) {
                    const failedCount = failedTokens.length;
                    const totalCount = response.data.results.length;
                    toast({
                        title: t('pushNotification.toast.broadcastPartialSuccess'),
                        description: t('pushNotification.toast.fcmTokensFailedCount', {
                            failedCount,
                            totalCount
                        }),
                        variant: 'destructive'
                    });
                } else {
                    toast({
                        title: t('pushNotification.toast.broadcastSuccess'),
                        description: t('pushNotification.toast.broadcastCompleteSuccess')
                    });
                }
            } else {
                toast({
                    title: t('pushNotification.toast.broadcastSuccess'),
                    description: t('pushNotification.toast.broadcastCompleteSuccess')
                });
            }
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('pushNotification.toast.failedToSend');
            toast({
                title: t('pushNotification.toast.error'),
                description: errMsg,
                variant: 'destructive'
            });
        }
    });

    const statsQuery = useQuery({ queryKey: ['notifications-stats'], queryFn: () => notificationsApi.stats(), enabled: true });

    const { data: usersData, isLoading: usersLoading } = useQuery({
        queryKey: ['push-users'],
        queryFn: async () => await usersApi.getUsers({ page: 1, limit: 100 }),
        staleTime: 1000 * 60,
    });
    const usersList: any[] = usersData?.data?.users || usersData?.data || usersData || [];

    const handleSendToUser = () => {
        const id = selectedUser ? selectedUser.id : Number(userId);
        if (!id || !title || !body) return toast({
            title: 'Validation',
            description: t('pushNotification.validation.selectUserTitleBody')
        });
        sendToUserMutation.mutate({ user_id: id, title, body, ...(actionUrl.trim() ? { action_url: actionUrl.trim() } : {}) });
    };

    const handleSendToUsers = () => {
        const ids = userIdsCsv.split(',').map(s => Number(s.trim())).filter(Boolean);
        if (!ids.length || !title || !body) return toast({
            title: 'Validation',
            description: t('pushNotification.validation.fillUserIdsTitleBody')
        });
        sendToUsersMutation.mutate({ user_ids: ids, title, body });
    };

    const handleBroadcast = () => {
        if (!broadcastTitle || !broadcastBody) return toast({
            title: 'Validation',
            description: t('pushNotification.validation.fillTitleBody')
        });
        broadcastMutation.mutate({
            title: broadcastTitle,
            body: broadcastBody,
            ...(broadcastActionUrl.trim() ? { action_url: broadcastActionUrl.trim() } : {}),
        });
    };

    return (
        <div className="space-y-6 max-w-3xl">
            <h2 className="text-2xl font-bold">{t('pushNotification.title')}</h2>

            <section className="p-4 border rounded space-y-3">
                <h3 className="font-semibold">{t('pushNotification.sendToUser.title')}</h3>
                <div className="grid grid-cols-1 gap-2 relative">
                    <div>
                        <Select value={userId} onValueChange={(val) => {
                            setUserId(val);
                            const idNum = Number(val);
                            const found = usersList.find(u => u.id === idNum);
                            setSelectedUser(found || null);
                        }}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder={usersLoading ? t('pushNotification.sendToUser.loading') : t('pushNotification.sendToUser.selectUser')} />
                            </SelectTrigger>
                            <SelectContent>
                                {usersLoading ? (
                                    <SelectItem value="__loading" disabled>{t('pushNotification.sendToUser.loading')}</SelectItem>
                                ) : usersList.length ? (
                                    usersList.map(u => (
                                        <SelectItem key={u.id} value={String(u.id)}>{u.full_name || u.name || u.email} (ID: {u.id})</SelectItem>
                                    ))
                                ) : (
                                    <SelectItem value="__no_users" disabled>{t('pushNotification.sendToUser.noUsers')}</SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                    <Input
                        placeholder={t('pushNotification.sendToUser.orEnterIdPlaceholder')}
                        value={userId}
                        onChange={e => { setUserId(e.target.value); setSelectedUser(null); }}
                    />
                    <Input
                        placeholder={t('pushNotification.sendToUser.titlePlaceholder')}
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                    />
                    <Textarea
                        placeholder={t('pushNotification.sendToUser.contentPlaceholder')}
                        value={body}
                        onChange={e => setBody(e.target.value)}
                    />
                    <Input
                        placeholder="Link mở khi người dùng bấm thông báo (ví dụ: https://iwefarm.com.vn/app-download)"
                        value={actionUrl}
                        onChange={e => setActionUrl(e.target.value)}
                    />
                    <div>
                        <Button
                            onClick={handleSendToUser}
                            disabled={sendToUserMutation.status === 'pending'}
                        >
                            {sendToUserMutation.status === 'pending' ? t('pushNotification.sendToUser.sending') : t('pushNotification.sendToUser.sendButton')}
                        </Button>
                    </div>
                </div>
            </section>

            <section className="p-4 border rounded space-y-3">
                <h3 className="font-semibold">{t('pushNotification.broadcast.title')}</h3>
                <div className="grid grid-cols-1 gap-2">
                    <Input
                        placeholder={t('pushNotification.broadcast.titlePlaceholder')}
                        value={broadcastTitle}
                        onChange={e => setBroadcastTitle(e.target.value)}
                    />
                    <Textarea
                        placeholder={t('pushNotification.broadcast.contentPlaceholder')}
                        value={broadcastBody}
                        onChange={e => setBroadcastBody(e.target.value)}
                    />
                    <Input
                        placeholder="Link mở khi người dùng bấm thông báo (ví dụ: https://iwefarm.com.vn/app-download)"
                        value={broadcastActionUrl}
                        onChange={e => setBroadcastActionUrl(e.target.value)}
                    />
                    <div>
                        <Button
                            onClick={handleBroadcast}
                            disabled={broadcastMutation.status === 'pending'}
                        >
                            {broadcastMutation.status === 'pending' ? t('pushNotification.broadcast.sending') : t('pushNotification.broadcast.sendButton')}
                        </Button>
                    </div>
                </div>
            </section>
        </div>
    );
}
