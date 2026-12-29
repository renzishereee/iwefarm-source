import React, { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productFeeApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';
import { ProductFeeOption } from '@/types/api';

const formatNumberDisplay = (value: number): string => value.toLocaleString('vi-VN');
const parseFormattedNumber = (value: string): number => Number(value.replace(/\./g, ''));

type FormData = {
    age: number;
    fee_type: 'care' | 'insurance';
    years: number;
    price: number;
    price_percent?: number;
    discount_percent: number;
    is_active: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editing?: ProductFeeOption | null;
    onSaved?: () => void;
};

export default function ProductFeeAction({ open, onOpenChange, editing, onSaved }: Props) {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const schema = z.object({
        age: z.number({
            required_error: t('admin.productFees.validation.ageRequired'),
            invalid_type_error: t('admin.productFees.validation.ageRequired'),
        }).min(1, t('admin.productFees.validation.ageMin')),
        fee_type: z.enum(['care', 'insurance'], {
            required_error: t('admin.productFees.validation.feeTypeRequired'),
        }),
        years: z.number({
            required_error: t('admin.productFees.validation.yearsRequired'),
            invalid_type_error: t('admin.productFees.validation.yearsRequired'),
        }).min(1, t('admin.productFees.validation.yearsMin')),
        price: z.number({
            required_error: t('admin.productFees.validation.priceRequired'),
            invalid_type_error: t('admin.productFees.validation.priceRequired'),
        }).min(0, t('admin.productFees.validation.priceMin')),
        price_percent: z.number().min(0.01).max(100).optional(),
        discount_percent: z.number().min(0).max(100).default(0),
        is_active: z.boolean().default(true),
    });

    const form = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: {
            age: 1,
            fee_type: 'care',
            years: 1,
            price: 0,
            price_percent: 25,
            discount_percent: 0,
            is_active: true,
        },
    });

    useEffect(() => {
        if (editing) {
            form.reset({
                age: editing.age ?? 1,
                fee_type: editing.fee_type ?? 'care',
                years: editing.years ?? 1,
                price: editing.price ?? 0,
                price_percent:
                    editing.price_percent != null
                        ? Number(editing.price_percent)
                        : editing.calculation_percent != null
                            ? Number(editing.calculation_percent)
                            : 25,
                discount_percent: parseFloat(editing.discount_percent) || 0,
                is_active: editing.is_active ?? true,
            });
        } else {
            form.reset({
                age: 1,
                fee_type: 'care',
                years: 1,
                price: 0,
                price_percent: 25,
                discount_percent: 0,
                is_active: true,
            });
        }
    }, [editing, form]);

    const createMutation = useMutation({
        mutationFn: async (data: FormData) => await productFeeApi.create(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['product-fees'] });
            queryClient.refetchQueries({ queryKey: ['product-fees'] });

            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.productFees.createSuccess') });
            onOpenChange(false);
            form.reset();
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || 'Không thể tạo phí';
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: FormData }) => await productFeeApi.update(id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['product-fees'] });
            queryClient.refetchQueries({ queryKey: ['product-fees'] });

            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.productFees.updateSuccess') });
            onOpenChange(false);
            form.reset();
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || 'Không thể cập nhật phí';
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const onSubmit = (values: FormData) => {
        const payload: FormData = {
            ...values,
            price: values.fee_type === 'insurance' ? 0 : values.price,
            price_percent:
                values.fee_type === 'insurance'
                    ? Number(values.price_percent ?? 0)
                    : undefined,
        };

        if (editing) {
            updateMutation.mutate({ id: editing.id, data: payload });
        } else {
            createMutation.mutate(payload);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN').format(price);
    };

    const watchPrice = form.watch('price');
    const watchFeeType = form.watch('fee_type');
    const watchPricePercent = form.watch('price_percent');
    const watchDiscount = form.watch('discount_percent');
    const finalPrice = (watchPrice || 0) * (1 - (watchDiscount || 0) / 100);
    const isInsuranceFee = watchFeeType === 'insurance';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
                <DialogHeader>
                    <DialogTitle>
                        {editing ? t('admin.productFees.updateTitle') : t('admin.productFees.createTitle')}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="age"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.productFees.form.age')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="1"
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                placeholder="1"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="fee_type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.productFees.form.feeType')}</FormLabel>
                                        <FormControl>
                                            <select
                                                {...field}
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <option value="care">{t('admin.productFees.form.careFee')}</option>
                                                <option value="insurance">{t('admin.productFees.form.insuranceFee')}</option>
                                            </select>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="years"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.productFees.form.years')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="1"
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                placeholder="1"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            {isInsuranceFee ? (
                                <FormField
                                    control={form.control}
                                    name="price_percent"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Tỷ lệ đảm bảo (%)</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    {...field}
                                                    value={field.value ?? 0}
                                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                                    placeholder="25"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                            <p className="text-xs text-muted-foreground">
                                                Phí thực thu sẽ được tính theo % trên giá trị cây tại thời điểm thanh toán/gia hạn.
                                            </p>
                                        </FormItem>
                                    )}
                                />
                            ) : (
                                <FormField
                                    control={form.control}
                                    name="price"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.productFees.form.price')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={formatNumberDisplay(field.value)}
                                                    onChange={(e) => {
                                                        const parsed = parseFormattedNumber(e.target.value);
                                                        field.onChange(parsed);
                                                    }}
                                                    placeholder="0"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                            {watchPrice > 0 && (
                                                <p className="text-xs text-muted-foreground">
                                                    {formatPrice(watchPrice)} VND
                                                </p>
                                            )}
                                        </FormItem>
                                    )}
                                />
                            )}

                            <FormField
                                control={form.control}
                                name="discount_percent"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.productFees.form.discountPercent')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                min="0"
                                                max="100"
                                                {...field}
                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                placeholder="0"
                                            />
                                        </FormControl>
                                        <FormMessage />
                                        {watchDiscount > 0 && (
                                            <p className="text-xs text-blue-600">
                                                Giảm {watchDiscount}%
                                            </p>
                                        )}
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="is_active"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                    <FormControl>
                                        <input
                                            type="checkbox"
                                            checked={field.value}
                                            onChange={field.onChange}
                                            className="h-4 w-4 rounded border border-primary text-primary focus:ring-primary"
                                        />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                        <FormLabel>{t('admin.productFees.form.isActive')}</FormLabel>
                                    </div>
                                </FormItem>
                            )}
                        />

                        {!isInsuranceFee && finalPrice > 0 && (
                            <div className="p-3 bg-muted rounded-lg">
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">{t('admin.productFees.form.finalPrice')}</span>
                                    <span className="font-bold text-lg text-green-600">
                                        {formatPrice(finalPrice)} VND
                                    </span>
                                </div>
                                {watchDiscount > 0 && (
                                    <div className="text-xs text-muted-foreground mt-1">
                                        Giá gốc: {formatPrice(watchPrice)} VND
                                    </div>
                                )}
                            </div>
                        )}

                        {isInsuranceFee && Number(watchPricePercent || 0) > 0 && (
                            <div className="p-3 bg-muted rounded-lg">
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">Tỷ lệ áp dụng</span>
                                    <span className="font-bold text-lg text-green-600">
                                        {Number(watchPricePercent).toLocaleString('vi-VN')}%
                                    </span>
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                    Hệ thống tự tính phí từ giá trị cây hiện tại khi khách thanh toán hoặc gia hạn.
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end space-x-2 pt-4 border-t">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => onOpenChange(false)}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={createMutation.isPending || updateMutation.isPending}
                                className="bg-gradient-primary"
                            >
                                {editing ? t('common.update') : t('common.create')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
