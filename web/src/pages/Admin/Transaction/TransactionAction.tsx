import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type TransactionFormData = {
    wallet_id: number;
    type: 'topup' | 'purchase' | 'transfer_out' | 'transfer_in' | 'refund' | 'commission' | 'fee' | 'deposit' | 'withdrawal' | 'transfer' | 'payment';
    amount: number;
    currency: string;
    status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'approved' | 'rejected';
    description?: string;
    reference_id?: string;
};

type Props = {
    users?: any[];
    wallets?: any[];
    editingTransaction?: any | null;
    onEditStart?: (tx: any) => void;
    onEditEnd?: () => void;
};

export type TransactionActionRef = {
    openCreate: () => void;
    openEdit: (transaction: any) => void;
    deleteTransaction: (id: number) => void;
};

const TransactionAction = forwardRef<TransactionActionRef, Props>((props, ref) => {
    const { wallets = [], users = [], onEditEnd } = props;
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [isOpen, setIsOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<any | null>(null);

    const transactionSchema = z.object({
        wallet_id: z.number().min(1, t('admin.transactions.validation.walletRequired')),
        type: z.enum(['topup', 'purchase', 'transfer_out', 'transfer_in', 'refund', 'commission', 'fee', 'deposit', 'withdrawal', 'transfer', 'payment']),
        amount: z.number().min(0.01, t('admin.transactions.validation.amountMin')),
        currency: z.string().min(1, t('admin.transactions.validation.currencyRequired')),
        status: z.enum(['pending', 'completed', 'failed', 'cancelled']),
        description: z.string().optional(),
        reference_id: z.string().optional(),
    });

    const form = useForm<TransactionFormData>({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            wallet_id: 0,
            type: 'deposit',
            amount: 0,
            currency: 'VND',
            status: 'pending',
            description: '',
            reference_id: '',
        },
    });

    const createTransactionMutation = useMutation({
        mutationFn: async (transactionData: TransactionFormData) => {
            return await transactionsApi.createTransaction(transactionData);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['wallets'] });
            setIsOpen(false);
            form.reset();
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.transactions.created') });
        },
        onError: (error: any) => {
            const errMsg = error?.response?.data?.message || error?.message || 'Unknown';
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const updateTransactionMutation = useMutation({
        mutationFn: async ({ id, transactionData }: { id: number; transactionData: Partial<TransactionFormData> }) => {
            return await transactionsApi.updateTransaction(id, transactionData);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['wallets'] });
            setEditingTransaction(null);
            form.reset();
            setIsOpen(false);
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.transactions.updated') });
            onEditEnd?.();
        },
        onError: (error: any) => {
            const errMsg = error?.response?.data?.message || error?.message || t('admin.transactions.updateError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const deleteTransactionMutation = useMutation({
        mutationFn: async (id: number) => transactionsApi.deleteTransaction(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['wallets'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.transactions.deleted') });
        },
        onError: (error: any) => {
            const errMsg = error?.response?.data?.message || error?.message || t('admin.transactions.deleteError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    useImperativeHandle(ref, () => ({
        openCreate: () => {
            setEditingTransaction(null);
            form.reset();
            setIsOpen(true);
        },
        openEdit: (transaction: any) => {
            setEditingTransaction(transaction);
            form.reset({
                wallet_id: transaction.wallet_id,
                type: transaction.type,
                amount: transaction.amount,
                currency: transaction.currency,
                status: transaction.status,
                description: transaction.description || '',
                reference_id: transaction.reference_id || '',
            });
            setIsOpen(true);
        },
        deleteTransaction: (id: number) => {
            deleteTransactionMutation.mutate(id);
        },
    }));

    const onSubmit = (data: TransactionFormData) => {
        if (editingTransaction) {
            updateTransactionMutation.mutate({ id: editingTransaction.id, transactionData: data });
        } else {
            createTransactionMutation.mutate(data);
        }
    };

    const formatCurrency = (amount: number, currency: string) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: currency === 'VND' ? 'VND' : 'USD',
        }).format(amount);
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button className="bg-gradient-primary">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('admin.transactions.action.createTitle')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{editingTransaction ? t('admin.transactions.action.updateTitle') : t('admin.transactions.action.createTitleLong')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="wallet_id"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.transactions.fields.wallet')}</FormLabel>
                                        <Select onValueChange={(value) => field.onChange(Number(value))} defaultValue={field.value?.toString()}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('admin.transactions.placeholders.chooseWallet')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {wallets.map(wallet => {
                                                    const user = users.find(u => u.id === wallet.user_id);
                                                    return (
                                                        <SelectItem key={wallet.id} value={wallet.id.toString()}>
                                                            {t('admin.transactions.walletDisplay', {
                                                                id: wallet.id,
                                                                user: user?.name || 'N/A',
                                                                balance: formatCurrency(wallet.balance, wallet.currency)
                                                            })}
                                                        </SelectItem>
                                                    );
                                                })}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.transactions.fields.type')}</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('admin.transactions.placeholders.chooseType')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="topup">{t('admin.transactions.types.topup')}</SelectItem>
                                                <SelectItem value="purchase">{t('admin.transactions.types.purchase')}</SelectItem>
                                                <SelectItem value="transfer_out">{t('admin.transactions.types.transfer_out')}</SelectItem>
                                                <SelectItem value="transfer_in">{t('admin.transactions.types.transfer_in')}</SelectItem>
                                                <SelectItem value="refund">{t('admin.transactions.types.refund')}</SelectItem>
                                                <SelectItem value="commission">{t('admin.transactions.types.commission')}</SelectItem>
                                                <SelectItem value="fee">{t('admin.transactions.types.fee')}</SelectItem>
                                                <SelectItem value="deposit">{t('admin.transactions.types.deposit')}</SelectItem>
                                                <SelectItem value="withdrawal">{t('admin.transactions.types.withdrawal')}</SelectItem>
                                                <SelectItem value="transfer">{t('admin.transactions.types.transfer')}</SelectItem>
                                                <SelectItem value="payment">{t('admin.transactions.types.payment')}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.transactions.fields.amount')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                {...field}
                                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="currency"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.transactions.fields.currency')}</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('admin.transactions.placeholders.chooseCurrency')} />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="VND">VND</SelectItem>
                                                <SelectItem value="USD">USD</SelectItem>
                                                <SelectItem value="EUR">EUR</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="status"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.transactions.fields.status')}</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder={t('admin.transactions.placeholders.chooseStatus')} />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="pending">{t('admin.transactions.status.pending')}</SelectItem>
                                            <SelectItem value="completed">{t('admin.transactions.status.completed')}</SelectItem>
                                            <SelectItem value="failed">{t('admin.transactions.status.failed')}</SelectItem>
                                            <SelectItem value="cancelled">{t('admin.transactions.status.cancelled')}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.transactions.fields.description')}</FormLabel>
                                    <FormControl>
                                        <Textarea {...field} rows={2} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="reference_id"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.transactions.fields.reference_id')}</FormLabel>
                                    <FormControl>
                                        <Input {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end space-x-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setIsOpen(false);
                                    setEditingTransaction(null);
                                    form.reset();
                                }}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button type="submit" disabled={createTransactionMutation.isPending || updateTransactionMutation.isPending}>
                                {editingTransaction ? t('common.update') : t('common.create')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
});

export default TransactionAction;
