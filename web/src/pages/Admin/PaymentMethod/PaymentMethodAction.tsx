import React, { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

type FormData = {
    name: string;
    code?: string;
    description?: string;
    active?: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing?: any | null;
    onSaved?: () => void;
};

export default function PaymentMethodAction({ open, onOpenChange, editing, onSaved }: Props) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const schema = z.object({
        name: z.string().min(1, t('admin.paymentMethods.validation.nameRequired')),
        code: z.string().optional(),
        description: z.string().optional(),
        active: z.boolean().optional(),
    });

    const form = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { name: '', code: '', description: '', active: true },
    });

    useEffect(() => {
        if (editing) {
            form.reset({
                name: editing.name ?? '',
                code: editing.code ?? '',
                description: editing.description ?? '',
                active: Boolean(editing.active ?? true),
            });
        } else {
            form.reset();
        }
    }, [editing]);

    const createMutation = useMutation({
        mutationFn: async (data: FormData) => await paymentsApi.createPaymentMethod(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.paymentMethods.created') });
            onOpenChange(false);
            form.reset();
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.paymentMethods.createFailed');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: FormData }) => await paymentsApi.updatePaymentMethod(id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.paymentMethods.updated') });
            onOpenChange(false);
            form.reset();
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.paymentMethods.updateFailed');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const onSubmit = (values: FormData) => {
        if (editing) {
            updateMutation.mutate({ id: editing.id, data: values } as any);
        } else {
            createMutation.mutate(values as any);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{editing ? t('admin.paymentMethods.action.updateTitle') : t('admin.paymentMethods.action.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.paymentMethods.fields.name')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="code" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.paymentMethods.fields.code')}</FormLabel>
                                <FormControl>
                                    <Input {...field} disabled={!!editing} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.paymentMethods.fields.description')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div className="flex justify-end space-x-4">
                            <Button type="button" variant="outline" onClick={() => { onOpenChange(false); form.reset(); }}>{t('common.cancel')}</Button>
                            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? t('common.update') : t('common.create')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
