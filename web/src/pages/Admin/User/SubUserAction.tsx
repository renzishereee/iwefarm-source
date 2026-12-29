import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

type SubUserForm = {
    full_name: string;
    email: string;
    pin?: string;
    password?: string;
};

export type SubUserActionRef = {
    openCreate: (parentId?: number | null) => void;
    openEdit: (subUser: any) => void;
    deleteSubUser: (id: number) => void;
};

type Props = { trigger?: React.ReactNode; onSaved?: () => void };

const SubUserAction = forwardRef<SubUserActionRef, Props>(({ trigger, onSaved }, ref) => {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();

    const [isOpen, setIsOpen] = useState(false);
    const [editingSubUser, setEditingSubUser] = useState<any | null>(null);
    const [parentId, setParentId] = useState<number | null>(null);

    const subUserSchema = z.object({
        full_name: z.string().min(1, t('admin.users.subUsers.validation.fullName')).max(100, t('admin.users.subUsers.validation.fullNameMax')),
        email: z.string().email(t('admin.users.subUsers.validation.email')),
        pin: z.string().min(4, t('admin.users.subUsers.validation.pinLength')).optional(),
        password: z.string().min(6, t('admin.users.subUsers.validation.passwordMin')).optional(),
    });

    const form = useForm<SubUserForm>({ resolver: zodResolver(subUserSchema), defaultValues: { full_name: '', email: '', pin: '', password: '' } });

    const { data: parentsData, isLoading: parentsLoading } = useQuery({ queryKey: ['users', 'parents'], queryFn: async () => await usersApi.getUsers({ page: 1, limit: 200 }) });
    const parentOptions = (parentsData as any)?.data?.users || [];

    const createMutation = useMutation({
        mutationFn: async (data: SubUserForm) => {
            if (!parentId) return Promise.reject(new Error('Missing parentId'));
            return await usersApi.createSubUser(parentId, { ...data, parent_id: parentId });
        },
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sub-users'] }); setIsOpen(false); form.reset(); toast({ title: t('admin.users.subUsers.createSuccess') }); onSaved?.(); },
        onError: (err: any) => toast({ title: t('common.error'), description: err?.message || t('admin.users.subUsers.createError'), variant: 'destructive' }),
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<SubUserForm> & { parent_id?: number } }) => await usersApi.updateSubUser(id, data),
        onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sub-users'] }); setIsOpen(false); setEditingSubUser(null); form.reset(); toast({ title: t('admin.users.subUsers.updateSuccess') }); onSaved?.(); },
        onError: (err: any) => toast({ title: t('common.error'), description: err?.message || t('admin.users.subUsers.updateError'), variant: 'destructive' }),
    });

    const deleteMutation = useMutation({ mutationFn: async (id: number) => await usersApi.deleteSubUser(id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['sub-users'] }); toast({ title: t('admin.users.subUsers.deleteSuccess') }); onSaved?.(); }, onError: (err: any) => toast({ title: t('common.error'), description: err?.message || t('admin.users.subUsers.deleteError'), variant: 'destructive' }) });

    useImperativeHandle(ref, () => ({
        openCreate: (pId?: number | null) => { setEditingSubUser(null); setParentId(pId ?? null); form.reset(); setIsOpen(true); },
        openEdit: (s: any) => { setEditingSubUser(s); setParentId((s as any)?.parent_id ?? null); form.reset({ full_name: s.full_name, email: s.email, pin: '', password: '' }); setIsOpen(true); },
        deleteSubUser: (id: number) => {
            if (typeof window !== 'undefined' && window.confirm(t('admin.users.subUsers.confirmDeleteMessage'))) {
                deleteMutation.mutate(id);
            }
        }
    }));

    const onSubmit = (data: SubUserForm) => {
        const payload: any = { ...data, parent_id: parentId ?? undefined };

        if (editingSubUser) {
            if (!payload.password) {
                delete payload.password;
            }
            updateMutation.mutate({ id: editingSubUser.id, data: payload });
        } else {
            createMutation.mutate(payload as SubUserForm);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : <DialogTrigger asChild><Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" /> {t('admin.users.subUsers.create')}</Button></DialogTrigger>}
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{editingSubUser ? t('admin.users.subUsers.editTitle') : t('admin.users.subUsers.createTitle')}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="mb-3">
                            <FormItem>
                                <FormLabel>{t('admin.users.subUsers.parentAccount')}</FormLabel>
                                <FormControl>
                                    <Select value={parentId ? String(parentId) : ''} onValueChange={(v) => setParentId(v ? Number(v) : null)}>
                                        <SelectTrigger><SelectValue placeholder={parentsLoading ? t('admin.users.subUsers.loading') : t('admin.users.subUsers.selectParent')} /></SelectTrigger>
                                        <SelectContent>
                                            {parentOptions.map((u: any) => (
                                                <SelectItem key={u.id} value={String(u.id)}>{u.full_name} — {u.email}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="full_name" render={({ field }) => (<FormItem><FormLabel>{t('admin.users.subUsers.fullName')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabel>{t('admin.users.subUsers.email')}</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>)} />
                            <FormField control={form.control} name="password" render={({ field }) => (<FormItem><FormLabel>{editingSubUser ? t('admin.users.subUsers.newPassword') : t('admin.users.subUsers.password')}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="pin" render={({ field }) => (<FormItem><FormLabel>{editingSubUser ? t('admin.users.subUsers.newPin') : t('admin.users.subUsers.pin')}</FormLabel><FormControl><Input type="password" {...field} /></FormControl><FormMessage /></FormItem>)} />
                        </div>
                        <div className="flex justify-end space-x-4">
                            <Button type="button" variant="outline" onClick={() => { setIsOpen(false); setEditingSubUser(null); form.reset(); }}>{t('admin.users.subUsers.cancel')}</Button>
                            {editingSubUser && (
                                <Button type="button" variant="destructive" onClick={() => {
                                    if (typeof window !== 'undefined' && window.confirm(t('admin.users.subUsers.confirmDelete'))) {
                                        deleteMutation.mutate(editingSubUser.id);
                                        setIsOpen(false);
                                        setEditingSubUser(null);
                                        form.reset();
                                    }
                                }}>{t('admin.users.subUsers.delete')}</Button>
                            )}
                            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || (!editingSubUser && (!parentId || !(form.getValues().pin && form.getValues().pin.length == 4)))}>{editingSubUser ? t('admin.users.subUsers.update') : t('admin.users.subUsers.createNew')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
});

export default SubUserAction;
