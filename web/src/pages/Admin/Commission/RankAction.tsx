import React, { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ranksApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type RankFormData = {
    code: string;
    name: string;
    level: number;
    required_revenue: number;
    color: string;
};

interface RankActionProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingRank?: any;
    onSaved?: () => void;
}

const formatNumberDisplay = (value: number): string => {
    return value.toLocaleString('vi-VN');
};

const parseFormattedNumber = (value: string): number => {
    return Number(value.replace(/\./g, ''));
};

export default function RankAction({
    open,
    onOpenChange,
    editingRank,
    onSaved
}: RankActionProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const rankSchema = z.object({
        code: z.string().min(1, t('admin.ranks.validation.code')),
        name: z.string().min(1, t('admin.ranks.validation.name')),
        level: z.number().min(1, t('admin.ranks.validation.level')),
        color: z.string().min(1, t('admin.ranks.validation.color')),
    });

    const form = useForm<RankFormData>({
        resolver: zodResolver(rankSchema),
        defaultValues: {
            code: '',
            name: '',
            level: 1,
            color: '#000000',
        },
    });

    useEffect(() => {
        if (editingRank) {
            form.reset({
                code: editingRank.code,
                name: editingRank.name,
                level: editingRank.level,
                color: editingRank.color,
            });
        } else {
            form.reset({
                code: '',
                name: '',
                level: 1,
                color: '#000000',
            });
        }
    }, [editingRank, form]);

    const createMutation = useMutation({
        mutationFn: async (rankData: RankFormData) => await ranksApi.createRank(rankData),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ranks'] });
            const msg = res?.message || t('admin.ranks.createSuccess');
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.ranks.createError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, rankData }: { id: number; rankData: Partial<RankFormData> }) =>
            await ranksApi.updateRank(id, rankData),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ranks'] });
            const msg = res?.message || t('admin.ranks.updateSuccess');
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.ranks.updateError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const onSubmit = (data: RankFormData) => {
        if (editingRank) {
            updateMutation.mutate({ id: editingRank.id, rankData: data });
        } else {
            createMutation.mutate(data);
        }
    };

    const isPending = createMutation.isPending || updateMutation.isPending;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {editingRank ? t('admin.ranks.action.updateTitle') : t('admin.ranks.action.createTitle')}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <fieldset disabled={isPending} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="code"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.ranks.fields.code')}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="BRONZE, SILVER, etc." />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.ranks.fields.name')}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder={t('admin.ranks.fields.namePlaceholder')} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="level"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.ranks.fields.level')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                                                    disabled={isPending || !!editingRank}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="color"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.ranks.fields.color')}</FormLabel>
                                            <FormControl>
                                                <div className="flex gap-2">
                                                    <Input
                                                        type="color"
                                                        {...field}
                                                        className="w-16 h-10 p-1 cursor-pointer"
                                                    />
                                                    <Input
                                                        type="text"
                                                        {...field}
                                                        placeholder="#FFD700"
                                                        className="flex-1"
                                                    />
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                        </fieldset>

                        <div className="flex justify-end space-x-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={isPending}
                            >
                                {editingRank ? t('common.update') : t('common.create')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
