import React, { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Plus, Edit, Trash2 } from 'lucide-react';
import SubUserAction, { SubUserActionRef } from './SubUserAction';
import { useTranslation } from 'react-i18next';

type Props = { parentId?: number | null };

export default function UserChildrenPage({ parentId }: Props) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const actionRef = useRef<SubUserActionRef | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const [selectedParent, setSelectedParent] = useState<number | null>(parentId ?? null);
    const currentParentId = selectedParent;

    const { data: parentsData, isLoading: parentsLoading } = useQuery({ queryKey: ['users', 'parents'], queryFn: async () => await usersApi.getUsers({ page: 1, limit: 200 }) });

    const { data, isLoading } = useQuery({
        queryKey: ['sub-users'],
        queryFn: async () => await usersApi.getAllSubUsers({ page: 1, limit: 200 })
    });
    const resp = data as any;
    const allSubUsers = (resp?.data?.users) ?? (resp?.data?.sub_users) ?? resp?.sub_users ?? [];
    const subUsers = currentParentId ? allSubUsers.filter((s: any) => s.parent_id === currentParentId) : allSubUsers;

    const deleteMutation = useMutation({ mutationFn: async (id: number) => await usersApi.deleteSubUser(id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sub-users'] }); } });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">{t('admin.users.subUsers.title')}</h1>
                    <p className="text-muted-foreground">{t('admin.users.subUsers.description')}</p>
                </div>
                <div>
                    <SubUserAction ref={actionRef} trigger={<span style={{ display: 'none' }} />} onSaved={() => queryClient.invalidateQueries({ queryKey: ['sub-users', currentParentId] })} />

                    <div className="flex items-center space-x-4">
                        <div>
                            <Button className="bg-gradient-primary" onClick={() => { actionRef.current?.openCreate(currentParentId ?? undefined); }}>
                                <Plus className="mr-2 h-4 w-4" /> {t('admin.users.subUsers.create')}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.users.subUsers.listTitle')}</CardTitle>
                    <CardDescription>{t('admin.users.subUsers.listDescription')}</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? <div>{t('common.loading')}</div> : (
                        subUsers.length === 0 ? (
                            <div className="p-6 text-center text-sm text-muted-foreground">{t('admin.users.subUsers.noSubUsers')}</div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('admin.users.subUsers.user')}</TableHead>
                                        <TableHead>{t('admin.users.subUsers.email')}</TableHead>
                                        <TableHead>{t('admin.users.subUsers.role')}</TableHead>
                                        <TableHead>{t('admin.users.subUsers.actions')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {subUsers.map((s: any) => (
                                        <TableRow key={s.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="shrink-0">
                                                        <AvatarImage src={s.avatar_url} />
                                                        <AvatarFallback className="bg-gradient-primary text-primary-foreground">{s.full_name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                                                    </Avatar>
                                                    <div className="font-medium">{s.full_name}</div>
                                                </div>
                                            </TableCell>
                                            <TableCell>{s.email}</TableCell>
                                            <TableCell>{s.role}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center space-x-2">
                                                    <Button variant="ghost" size="sm" onClick={() => actionRef.current?.openEdit(s)} title={t('admin.users.subUsers.edit')}><Edit className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(s.id)} title={t('admin.users.subUsers.delete')}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )
                    )}

                    {confirmDeleteId !== null && (
                        <div>
                            <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
                            <div className="fixed inset-0 flex items-center justify-center z-50">
                                <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                                    <h3 className="text-lg font-semibold">{t('admin.users.subUsers.confirmDelete')}</h3>
                                    <p className="text-sm text-muted-foreground mt-2">{t('admin.users.subUsers.confirmDeleteMessage')}</p>
                                    <div className="flex justify-end space-x-2 mt-4">
                                        <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('admin.users.subUsers.cancel')}</Button>
                                        <Button onClick={() => { if (confirmDeleteId !== null) { deleteMutation.mutate(confirmDeleteId); setConfirmDeleteId(null); } }}>{t('common.confirm')}</Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
