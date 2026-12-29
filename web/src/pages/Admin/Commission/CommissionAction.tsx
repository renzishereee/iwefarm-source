import React, { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { commissionApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type CommissionLevel = {
    id: number;
    level: number;
    name: string;
    description: string;
    amount: string;
    direct_percent: string;
    f1_percent: string;
    f2_percent: string;
};

type FormDataType = {
    level: number;
    name: string;
    description?: string;
    amount: number;
    direct_percent: number;
    f1_percent: number;
    f2_percent: number;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingCommission: CommissionLevel | null;
    clearEditing: () => void;
};

const formatNumberDisplay = (value: number): string => {
    return value.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

const parseFormattedNumber = (value: string): number => {
    return Number(value.replace(/\./g, '').replace(',', '.'));
};

export default function CommissionAction({ open, onOpenChange, editingCommission, clearEditing }: Props) {
    const { toast } = useToast();
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const schema = z.object({
        level: z.number().min(1, t('admin.commission.validation.level')),
        name: z.string().min(1, t('admin.commission.validation.name')),
        description: z.string().optional(),
        amount: z.number().min(0, t('admin.commission.validation.amount')),
        direct_percent: z.number().min(0).max(100, t('admin.commission.validation.percent')),
        f1_percent: z.number().min(0).max(100, t('admin.commission.validation.percent')),
        f2_percent: z.number().min(0).max(100, t('admin.commission.validation.percent')),
    });

    const form = useForm<FormDataType>({
        resolver: zodResolver(schema),
        defaultValues: {
            level: 1,
            name: '',
            description: '',
            amount: 0,
            direct_percent: 0,
            f1_percent: 0,
            f2_percent: 0,
        },
    });

    useEffect(() => {
        if (editingCommission) {
            form.reset({
                level: editingCommission.level,
                name: editingCommission.name,
                description: editingCommission.description || '',
                amount: parseFloat(editingCommission.amount),
                direct_percent: parseFloat(editingCommission.direct_percent),
                f1_percent: parseFloat(editingCommission.f1_percent),
                f2_percent: parseFloat(editingCommission.f2_percent),
            });
        } else {
            form.reset({
                level: 1,
                name: '',
                description: '',
                amount: 0,
                direct_percent: 0,
                f1_percent: 0,
                f2_percent: 0,
            });
        }
    }, [editingCommission, form]);

    const createMutation = useMutation({
        mutationFn: async (data: FormDataType) => commissionApi.createCommissionLevel(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['commission-levels'] });
            onOpenChange(false);
            form.reset();
            const msg = res?.message || t('admin.commission.createSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.commission.createError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: FormDataType }) => commissionApi.updateCommissionLevel(id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['commission-levels'] });
            onOpenChange(false);
            form.reset();
            clearEditing();
            const msg = res?.message || t('admin.commission.updateSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.commission.updateError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const onSubmit = (values: FormDataType) => {
        if (editingCommission) {
            updateMutation.mutate({ id: editingCommission.id, data: values });
        } else {
            createMutation.mutate(values);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button
                    className="bg-gradient-primary"
                    onClick={() => {
                        clearEditing();
                    }}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    {t('admin.commission.add')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {editingCommission ? t('admin.commission.editTitle') : t('admin.commission.addTitle')}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="level"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.commission.fields.level')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                disabled={!!editingCommission}
                                            />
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
                                        <FormLabel>{t('admin.commission.fields.name')}</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.commission.fields.description')}</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} rows={3} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.commission.fields.amount')}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="text"
                                            inputMode="decimal"
                                            placeholder="Nhập số tiền"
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

                        <div className="space-y-4">
                            <h3 className="text-lg font-semibold">{t('admin.commission.percentagesTitle')}</h3>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="direct_percent"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.commission.fields.directPercent')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.001"
                                                    min="0"
                                                    max="100"
                                                    {...field}
                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <FormField
                                    control={form.control}
                                    name="f1_percent"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.commission.fields.f1Percent')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.001"
                                                    min="0"
                                                    max="100"
                                                    {...field}
                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="f2_percent"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.commission.fields.f2Percent')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.001"
                                                    min="0"
                                                    max="100"
                                                    {...field}
                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                            </div>

                        </div>

                        <div className="flex justify-end space-x-4 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    onOpenChange(false);
                                    clearEditing();
                                    form.reset();
                                }}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={createMutation.isPending || updateMutation.isPending}
                            >
                                {editingCommission ? t('common.update') : t('common.create')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
