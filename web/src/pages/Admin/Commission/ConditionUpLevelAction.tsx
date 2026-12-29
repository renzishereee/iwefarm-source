import React, { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { rankConditionsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type ConditionFormData = {
    rank: number;
    required_personal_sales: number;
    required_team_sales: number | null;
    required_f1_count: number;
    required_f1_level: number;
};

interface ConditionUpLevelActionProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingCondition?: any;
    onSaved?: () => void;
}

const formatNumberDisplay = (value: number): string => {
    return value.toLocaleString('vi-VN');
};

const parseFormattedNumber = (value: string): number => {
    return Number(value.replace(/\./g, ''));
};

export default function ConditionUpLevelAction({
    open,
    onOpenChange,
    editingCondition,
    onSaved
}: ConditionUpLevelActionProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const conditionSchema = z.object({
        rank: z.number().min(1, t('admin.rankConditions.validation.rank')),
        required_personal_sales: z.number().min(0, t('admin.rankConditions.validation.personalSales')),
        required_team_sales: z.number().min(0, t('admin.rankConditions.validation.teamSales')).nullable(),
        required_f1_count: z.number().min(0, t('admin.rankConditions.validation.f1Count')),
        required_f1_level: z.number().min(0, t('admin.rankConditions.validation.f1Level')),
    });

    const form = useForm<ConditionFormData>({
        resolver: zodResolver(conditionSchema),
        defaultValues: {
            rank: 1,
            required_personal_sales: 0,
            required_team_sales: null,
            required_f1_count: 0,
            required_f1_level: 0,
        },
    });

    useEffect(() => {
        if (editingCondition) {
            form.reset({
                rank: editingCondition.rank,
                required_personal_sales: editingCondition.required_personal_sales,
                required_team_sales: editingCondition.required_team_sales,
                required_f1_count: editingCondition.required_f1_count,
                required_f1_level: editingCondition.required_f1_level,
            });
        } else {
            form.reset({
                rank: 1,
                required_personal_sales: 0,
                required_team_sales: null,
                required_f1_count: 0,
                required_f1_level: 0,
            });
        }
    }, [editingCondition, form]);

    const createMutation = useMutation({
        mutationFn: async (data: ConditionFormData) =>
            await rankConditionsApi.createRankCondition(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['rank-conditions'] });
            const msg = res?.message || t('admin.rankConditions.createSuccess');
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.rankConditions.createError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async (data: ConditionFormData) =>
            await rankConditionsApi.updateRankCondition(editingCondition.id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['rank-conditions'] });
            const msg = res?.message || t('admin.rankConditions.updateSuccess');
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.rankConditions.updateError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const onSubmit = (data: ConditionFormData) => {
        const submitData = {
            ...data,
            required_team_sales: data.required_team_sales || null
        };

        if (editingCondition) {
            updateMutation.mutate(submitData);
        } else {
            createMutation.mutate(submitData);
        }
    };

    const isPending = createMutation.isPending || updateMutation.isPending;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {editingCondition ? t('admin.rankConditions.updateTitle') : t('admin.rankConditions.createTitle')}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <fieldset disabled={isPending} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="rank"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.rankConditions.fields.rank')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="1"
                                                placeholder={t('admin.rankConditions.fields.rank')}
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                disabled={isPending || !!editingCondition}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="required_personal_sales"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.rankConditions.fields.personalSales')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder={t('admin.rankConditions.fields.personalSales')}
                                                value={formatNumberDisplay(field.value)}
                                                onChange={(e) => {
                                                    const parsed = parseFormattedNumber(e.target.value);
                                                    field.onChange(parsed);
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="required_f1_count"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.rankConditions.fields.f1Count')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder={t('admin.rankConditions.fields.f1Count')}
                                                value={formatNumberDisplay(field.value)}
                                                onChange={(e) => {
                                                    const parsed = parseFormattedNumber(e.target.value);
                                                    field.onChange(parsed);
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="required_f1_level"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.rankConditions.fields.f1Level')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="text"
                                                inputMode="numeric"
                                                placeholder={t('admin.rankConditions.fields.f1Level')}
                                                value={formatNumberDisplay(field.value)}
                                                onChange={(e) => {
                                                    const parsed = parseFormattedNumber(e.target.value);
                                                    field.onChange(parsed);
                                                }}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </fieldset>

                        <div className="flex justify-end space-x-2 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                                disabled={isPending}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button type="submit" disabled={isPending}>
                                {isPending ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                        {editingCondition ? 'Đang cập nhật...' : 'Đang tạo...'}
                                    </>
                                ) : (
                                    editingCondition ? t('common.update') : t('common.create')
                                )}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}