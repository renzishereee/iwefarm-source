import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { shippingFeesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';

const formatNumberDisplay = (value: number): string => value.toLocaleString('vi-VN');
const parseFormattedNumber = (value: string): number => Number(value.replace(/\./g, ''));

type ShipFormData = {
    name: string;
    code?: string;
    duration: string;
    price: number;
    is_active?: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing?: any | null;
    onSaved?: () => void;
};

export default function ShipAction({ open, onOpenChange, editing, onSaved }: Props) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const shipSchema = z.object({
        name: z.string().min(1, t('admin.shipping.validation.nameRequired')),
        duration: z.string().min(1, t('admin.shipping.validation.durationRequired')),
        price: z.number({ invalid_type_error: t('admin.shipping.validation.priceNumber') }).min(0, t('admin.shipping.validation.priceMin')),
        is_active: z.boolean().optional(),
    });

    const form = useForm<ShipFormData>({
        resolver: zodResolver(shipSchema),
        defaultValues: { name: '', code: '', duration: '', price: 0, is_active: true },
    });

    useEffect(() => {
        if (editing) {
            form.reset({
                name: editing.name || '',
                duration: editing.duration ?? '',
                price: typeof editing.price === 'number' ? editing.price : Number(editing.price || 0),
                is_active: editing.is_active ?? true,
            });
        } else {
            form.reset();
        }
    }, [editing]);

    const createMutation = useMutation({
        mutationFn: async (data: ShipFormData) => shippingFeesApi.createShippingFeeAdmin(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['shipping-fees-admin'] });
            onOpenChange(false);
            form.reset();
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.shipping.created') });
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const data = err?.response?.data ?? err?.data ?? err;
            if (data && typeof data === 'object') {
                if (data.errors && typeof data.errors === 'object') {
                    Object.entries(data.errors).forEach(([key, val]) => {
                        try { form.setError(key as any, { type: 'server', message: Array.isArray(val) ? String(val[0]) : String(val) }); } catch (e) {  }
                    });
                    toast({ title: t('admin.shipping.createFailed'), description: data.message || t('admin.shipping.checkForm'), variant: 'destructive' });
                    return;
                }

                if (data.message && typeof data.message === 'string') {
                    const msg = data.message as string;
                    if (/tên/i.test(msg)) form.setError('name' as any, { type: 'server', message: t('admin.shipping.validation.nameRequired') });
                    if (/thời gian|duration/i.test(msg)) form.setError('duration' as any, { type: 'server', message: t('admin.shipping.validation.durationRequired') });
                    if (/giá|phí|price|fee/i.test(msg)) form.setError('fee' as any, { type: 'server', message: t('admin.shipping.validation.priceNumber') });
                    toast({ title: t('admin.shipping.createFailed'), description: msg, variant: 'destructive' });
                    return;
                }
            }

            const errMsg = data?.message || err?.message || t('admin.shipping.error');
            toast({ title: t('admin.shipping.createFailed'), description: errMsg, variant: 'destructive' });
        }
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<ShipFormData> }) => shippingFeesApi.updateShippingFeeAdmin(id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['shipping-fees-admin'] });
            onOpenChange(false);
            form.reset();
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.shipping.updated') });
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const data = err?.response?.data ?? err?.data ?? err;
            if (data && typeof data === 'object') {
                if (data.errors && typeof data.errors === 'object') {
                    Object.entries(data.errors).forEach(([key, val]) => {
                        try { form.setError(key as any, { type: 'server', message: Array.isArray(val) ? String(val[0]) : String(val) }); } catch (e) {  }
                    });
                    toast({ title: t('admin.shipping.updateFailed'), description: data.message || t('admin.shipping.checkForm'), variant: 'destructive' });
                    return;
                }

                if (data.message && typeof data.message === 'string') {
                    const msg = data.message as string;
                    if (/tên/i.test(msg)) form.setError('name' as any, { type: 'server', message: t('admin.shipping.validation.nameRequired') });
                    if (/thời gian|duration/i.test(msg)) form.setError('duration' as any, { type: 'server', message: t('admin.shipping.validation.durationRequired') });
                    if (/giá|phí|price|fee/i.test(msg)) form.setError('fee' as any, { type: 'server', message: t('admin.shipping.validation.priceNumber') });
                    toast({ title: t('admin.shipping.updateFailed'), description: msg, variant: 'destructive' });
                    return;
                }
            }

            const errMsg = data?.message || err?.message || t('admin.shipping.error');
            toast({ title: t('admin.shipping.updateFailed'), description: errMsg, variant: 'destructive' });
        }
    });

    const onSubmit = (values: ShipFormData) => {
        if (editing) {
            updateMutation.mutate({ id: editing.id, data: values });
        } else {
            createMutation.mutate(values);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{editing ? t('admin.shipping.action.updateTitle') : t('admin.shipping.action.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.shipping.fields.name')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="duration" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.shipping.fields.duration')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="price" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.shipping.fields.price')}</FormLabel>
                                <FormControl>
                                    <Input
                                        type="text"
                                        inputMode="numeric"
                                        value={formatNumberDisplay(field.value)}
                                        onChange={(e) => {
                                            const parsed = parseFormattedNumber(e.target.value);
                                            field.onChange(parsed);
                                        }}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="is_active" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.shipping.fields.activeLabel')}</FormLabel>
                                <FormControl>
                                    <div className="flex items-center">
                                        <Switch checked={Boolean(field.value)} onCheckedChange={(v) => field.onChange(Boolean(v))} />
                                        <span className="ml-3 text-sm text-muted-foreground">{field.value ? t('admin.shipping.activeShort') : t('admin.shipping.inactiveShort')}</span>
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div className="flex justify-end space-x-2">
                            <Button variant="outline" type="button" onClick={() => { onOpenChange(false); form.reset(); }}>{t('common.cancel')}</Button>
                            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? t('common.update') : t('common.create')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
