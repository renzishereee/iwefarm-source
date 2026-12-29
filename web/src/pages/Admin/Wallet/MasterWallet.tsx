import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { walletsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Wallet, ArrowUp, ArrowDown, TrendingUp, Eye, Plus, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { Textarea } from '@/components/ui/textarea';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { useRefreshOnMount } from '@/hooks/useRefreshOnMount';
import { formatPoint } from '@/utils/utils';

const formatDateWithoutTimezone = (dateString: string): string => {
    const date = new Date(dateString);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hours = String(date.getUTCHours()).padStart(2, '0');
    const minutes = String(date.getUTCMinutes()).padStart(2, '0');
    const seconds = String(date.getUTCSeconds()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};

enum TransactionType {
    COMMISSION_DISTRIBUTE = 'commission_distribute',
    MANUAL_DEPOSIT = 'manual_deposit',
    MANUAL_WITHDRAW = 'manual_withdraw',
    REFUND = 'refund',
    ADJUSTMENT = 'adjustment',
}

const transactionSchema = z.object({
    amount: z.string().min(1, 'Số tiền không được để trống').transform(val => {
        const parsed = parseInt(val.replace(/\./g, ''), 10);
        if (isNaN(parsed) || parsed <= 0) throw new Error('Số tiền phải lớn hơn 0');
        return parsed;
    }),
    note: z.string().min(1, 'Ghi chú không được để trống'),
});

type TransactionFormData = z.infer<typeof transactionSchema>;

interface MasterWalletData {
    id: number;
    balance: number;
    type: 'master';
    created_at: string;
    updated_at: string;
}

interface TransactionLog {
    id: number;
    wallet_id: number;
    transaction_type: string;
    amount: number;
    balance_before: number;
    balance_after: number;
    reason: string;
    related_user_id?: number;
    related_order_id?: number;
    related_commission_log_ids?: number[];
    created_by?: number;
    notes?: string;
    created_at: string;
    relatedUser?: {
        id: number;
        full_name: string;
        email: string;
        phone?: string;
    };
    createdByUser?: {
        id: number;
        username: string;
        email: string;
    };
}

interface SummaryStats {
    currentBalance: number;
    totalDeposit: number;
    totalWithdraw: number;
    statsByType: Array<{
        transaction_type: string;
        total_amount: number;
        count: number;
    }>;
}

export default function MasterWalletPage() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    useRefreshOnMount(['master-wallet', 'master-wallet-summary', 'master-wallet-logs']);

    const [activeTab, setActiveTab] = useState('overview');
    const [transactionType, setTransactionType] = useState<'deposit' | 'withdraw'>('deposit');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [detailPage, setDetailPage] = useState(1);
    const [filterType, setFilterType] = useState('all');
    const [searchTerm, setSearchTerm] = useState('');
    const [isExporting, setIsExporting] = useState(false);

    const form = useForm<TransactionFormData>({
        resolver: zodResolver(transactionSchema),
        defaultValues: {
            amount: '',
            note: '',
        },
    });

    const formatNumberDisplay = (value: string | number): string => {
        const numStr = String(value).replace(/\D/g, '');
        return new Intl.NumberFormat('vi-VN').format(Number(numStr));
    };

    const parseFormattedNumber = (formattedValue: string): number => {
        return Number(formattedValue.replace(/\./g, ''));
    };

    const { data: masterWalletData, isLoading: isMasterWalletLoading, refetch: refetchMasterWallet } = useQuery<any>({
        queryKey: ['master-wallet'],
        queryFn: async () => {
            return await walletsApi.getMasterWallet();
        },
    });

    const { data: summaryData, isLoading: isSummaryLoading } = useQuery<any>({
        queryKey: ['master-wallet-summary'],
        queryFn: async () => {
            return await walletsApi.getMasterWalletSummary();
        },
        enabled: !!masterWalletData,
    });

    const { data: logsData, isLoading: isLogsLoading } = useQuery<any>({
        queryKey: ['master-wallet-logs', detailPage, filterType],
        queryFn: async () => {
            const params = {
                page: detailPage,
                limit: 20,
                ...(filterType !== 'all' && { transaction_type: filterType }),
            };
            return await walletsApi.getMasterWalletLogs(params);
        },
    });

    const depositMutation = useMutation({
        mutationFn: async (data: TransactionFormData) => {
            return await walletsApi.depositToMasterWallet(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['master-wallet'] });
            queryClient.invalidateQueries({ queryKey: ['master-wallet-summary'] });
            queryClient.invalidateQueries({ queryKey: ['master-wallet-logs'] });
            setIsDialogOpen(false);
            form.reset();
            toast({
                title: 'Thành công',
                description: 'Nạp tiền vào ví tổng thành công',
            });
        },
        onError: (error: any) => {
            toast({
                title: 'Lỗi',
                description: error?.response?.data?.message || 'Có lỗi xảy ra',
                variant: 'destructive',
            });
        },
    });

    const withdrawMutation = useMutation({
        mutationFn: async (data: TransactionFormData) => {
            return await walletsApi.withdrawFromMasterWallet(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['master-wallet'] });
            queryClient.invalidateQueries({ queryKey: ['master-wallet-summary'] });
            queryClient.invalidateQueries({ queryKey: ['master-wallet-logs'] });
            setIsDialogOpen(false);
            form.reset();
            toast({
                title: 'Thành công',
                description: 'Rút tiền từ ví tổng thành công',
            });
        },
        onError: (error: any) => {
            toast({
                title: 'Lỗi',
                description: error?.response?.data?.message || 'Có lỗi xảy ra',
                variant: 'destructive',
            });
        },
    });

    const onSubmit = (data: TransactionFormData) => {
        if (transactionType === 'deposit') {
            depositMutation.mutate(data);
        } else {
            withdrawMutation.mutate(data);
        }
    };

    const handleExportLogs = async () => {
        try {
            setIsExporting(true);
            await walletsApi.exportMasterWalletLogsToExcel();
            toast({
                title: 'Thành công',
                description: 'Xuất dữ liệu giao dịch thành công',
            });
        } catch (error: any) {
            const errMsg = error?.response?.data?.message || error?.message || 'Xuất dữ liệu thất bại';
            toast({
                title: 'Lỗi',
                description: errMsg,
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
        }
    };

    const masterWallet = masterWalletData?.data as MasterWalletData | undefined;
    const summary = summaryData?.data as SummaryStats | undefined;
    const logs = logsData?.data?.logs as TransactionLog[] | undefined;
    const pagination = logsData?.data?.pagination;

    const filteredLogs = useMemo(() => {
        if (!logs) return [];
        if (!searchTerm) return logs;
        return logs.filter(log =>
            log.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.relatedUser?.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            log.relatedUser?.email.toLowerCase().includes(searchTerm.toLowerCase()),
        );
    }, [logs, searchTerm]);

    const pieChartData = useMemo(() => {
        if (!summary?.statsByType) return [];
        return summary.statsByType.map(stat => ({
            name: stat.transaction_type === TransactionType.COMMISSION_DISTRIBUTE
                ? 'Khuyến Mãi '
                : stat.transaction_type === TransactionType.MANUAL_DEPOSIT
                    ? 'Nạp Tiền'
                    : stat.transaction_type === TransactionType.MANUAL_WITHDRAW
                        ? 'Rút Tiền'
                        : stat.transaction_type,
            value: stat.total_amount,
            count: stat.count,
        }));
    }, [summary]);

    const COLORS = ['#3b82f6', '#10b981', '#ef4444', '#f59e0b', '#8b5cf6'];

    const timelineData = useMemo(() => {
        if (!logs) return [];
        return logs.map(log => ({
            date: new Date(log.created_at).toLocaleDateString('vi-VN'),
            amount: log.amount,
            balance: log.balance_after,
        }));
    }, [logs]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(amount);
    };

    const getTransactionTypeBadge = (type: string) => {
        const typeConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
            [TransactionType.COMMISSION_DISTRIBUTE]: { label: 'Khuyến Mãi', variant: 'default' },
            [TransactionType.MANUAL_DEPOSIT]: { label: 'Nạp Điểm', variant: 'secondary' },
            [TransactionType.MANUAL_WITHDRAW]: { label: 'Rút Điểm', variant: 'destructive' },
            [TransactionType.REFUND]: { label: 'Hoàn Điểm', variant: 'outline' },
            [TransactionType.ADJUSTMENT]: { label: 'Điều Chỉnh', variant: 'outline' },
        };
        const config = typeConfig[type] || { label: type, variant: 'outline' as const };
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Quản Lý Ví Tổng</h1>
                    <p className="text-muted-foreground">
                        Hệ thống quản lý ví tổng tập trung để quản lý giao dịch chia hoa hồng
                    </p>
                </div>
                <div className="flex gap-2">
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button
                                className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                                onClick={() => setTransactionType('deposit')}
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Nạp Tiền
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>
                                    {transactionType === 'deposit' ? 'Nạp Tiền' : 'Rút Tiền'} Ví Tổng
                                </DialogTitle>
                            </DialogHeader>
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="amount"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Số Tiền</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="text"
                                                        placeholder="0"
                                                        inputMode="numeric"
                                                        value={field.value ? formatNumberDisplay(field.value) : ''}
                                                        onChange={(e) => {
                                                            const parsed = parseFormattedNumber(e.target.value || '0');
                                                            field.onChange(parsed.toString());
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="note"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Ghi Chú</FormLabel>
                                                <FormControl>
                                                    <Textarea
                                                        placeholder="Nhập lý do giao dịch..."
                                                        {...field}
                                                        rows={4}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <div className="flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                setIsDialogOpen(false);
                                                form.reset();
                                            }}
                                        >
                                            Hủy
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={depositMutation.isPending || withdrawMutation.isPending}
                                        >
                                            {transactionType === 'deposit' ? 'Nạp Tiền' : 'Rút Tiền'}
                                        </Button>
                                    </div>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>

                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="overview">Tổng Quan</TabsTrigger>
                    <TabsTrigger value="transactions">Giao Dịch</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6">
                    <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 dark:border-blue-800">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="p-3 bg-blue-500 rounded-lg">
                                        <Wallet className="h-6 w-6 text-white" />
                                    </div>
                                    <div>
                                        <CardTitle>Số Dư Ví Tổng</CardTitle>
                                        <CardDescription>Số Điểm hiện có sẵn</CardDescription>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline justify-between">
                                <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                                    {isMasterWalletLoading ? (
                                        <div className="animate-pulse bg-blue-300 h-10 w-32 rounded" />
                                    ) : (
                                        formatPoint(masterWallet?.balance || 0)
                                    )}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                    Cập nhật lúc {masterWallet?.updated_at && formatDateWithoutTimezone(masterWallet.updated_at)}
                                </div>
                            </div>
                        </CardContent>

                    </Card>

                    {!isSummaryLoading && summary && (
                        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-sm font-medium">Tổng Chia Hoa Hồng</CardTitle>
                                    <TrendingUp className="h-4 w-4 text-purple-600" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                                    {formatPoint(summary.statsByType.find(s => s.transaction_type === TransactionType.COMMISSION_DISTRIBUTE)?.total_amount || 0)}
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">Lần chia: {summary.statsByType.find(s => s.transaction_type === TransactionType.COMMISSION_DISTRIBUTE)?.count || 0}</p>
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <CardTitle>Giao Dịch Gần Đây</CardTitle>
                            <CardDescription>10 giao dịch mới nhất</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLogsLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                                </div>
                            ) : !logs || logs.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    Không có giao dịch nào
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {logs.slice(0, 10).map((log) => (
                                        <div key={log.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50">
                                            <div className="flex items-center gap-4 flex-1">
                                                <div className={`p-2 rounded-lg ${log.transaction_type === TransactionType.COMMISSION_DISTRIBUTE
                                                    ? 'bg-blue-100 dark:bg-blue-900'
                                                    : log.transaction_type === TransactionType.MANUAL_DEPOSIT
                                                        ? 'bg-green-100 dark:bg-green-900'
                                                        : 'bg-red-100 dark:bg-red-900'
                                                    }`}>
                                                    {log.transaction_type === TransactionType.COMMISSION_DISTRIBUTE ? (
                                                        <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                    ) : log.transaction_type === TransactionType.MANUAL_DEPOSIT ? (
                                                        <ArrowUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                                                    ) : (
                                                        <ArrowDown className="h-4 w-4 text-red-600 dark:text-red-400" />
                                                    )}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="font-medium text-sm">{log.reason}</p>
                                                    <p className="text-xs text-muted-foreground">{formatDateWithoutTimezone(log.created_at)}</p>
                                                    {log.relatedUser && <p className="text-xs text-muted-foreground">User: {log.relatedUser.full_name}</p>}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`font-semibold text-sm ${log.transaction_type === TransactionType.MANUAL_DEPOSIT
                                                    ? 'text-green-600'
                                                    : 'text-red-600'
                                                    }`}>
                                                    {log.transaction_type === TransactionType.MANUAL_DEPOSIT ? '+' : '-'}{formatPoint(log.amount)}
                                                </p>
                                                <p className="text-xs text-muted-foreground">Dư: {formatPoint(log.balance_after)}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="transactions" className="space-y-6">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Lịch Sử Giao Dịch Chi Tiết</CardTitle>
                                    <CardDescription>Tất cả các giao dịch của ví tổng</CardDescription>
                                </div>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleExportLogs}
                                    disabled={isExporting || !logs || logs.length === 0}
                                    className="gap-2"
                                >
                                    <Download className="h-4 w-4" />
                                    {isExporting ? 'Đang xuất...' : 'Xuất Excel'}
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="relative flex-1">
                                    <Input
                                        placeholder="Tìm kiếm theo lý do, user..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                                <Select value={filterType} onValueChange={setFilterType}>
                                    <SelectTrigger className="w-full md:w-[200px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất Cả Loại</SelectItem>
                                        <SelectItem value={TransactionType.COMMISSION_DISTRIBUTE}>Khuyến mãi</SelectItem>
                                        <SelectItem value={TransactionType.MANUAL_DEPOSIT}>Nạp Điểm</SelectItem>
                                        <SelectItem value={TransactionType.MANUAL_WITHDRAW}>Rút Điểm</SelectItem>
                                        <SelectItem value={TransactionType.REFUND}>Hoàn Điểm</SelectItem>
                                        <SelectItem value={TransactionType.ADJUSTMENT}>Điều Chỉnh</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {isLogsLoading ? (
                                <div className="flex justify-center py-8">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                                </div>
                            ) : !filteredLogs || filteredLogs.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    Không có giao dịch nào
                                </div>
                            ) : (
                                <>
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Thời Gian</TableHead>
                                                    <TableHead>Loại Giao Dịch</TableHead>
                                                    <TableHead>Lý Do</TableHead>
                                                    <TableHead>Từ</TableHead>
                                                    <TableHead className="text-right">Số Điểm</TableHead>
                                                    <TableHead className="text-right">Dư Trước</TableHead>
                                                    <TableHead className="text-right">Dư Sau</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {filteredLogs.map((log) => (
                                                    <TableRow key={log.id}>
                                                        <TableCell className="text-sm">
                                                            {formatDateWithoutTimezone(log.created_at)}
                                                        </TableCell>
                                                        <TableCell>
                                                            {getTransactionTypeBadge(log.transaction_type)}
                                                        </TableCell>
                                                        <TableCell className="max-w-xs">
                                                            <div className="text-sm truncate" title={log.reason}>
                                                                {log.reason}
                                                            </div>
                                                            {log.notes && (
                                                                <div className="text-xs text-muted-foreground mt-1">{log.notes}</div>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-sm">
                                                            {log.relatedUser ? (
                                                                <div>
                                                                    <div className="font-medium">{log.relatedUser.full_name}</div>
                                                                    <div className="text-xs text-muted-foreground">{log.relatedUser.email}</div>
                                                                </div>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold">
                                                            <span className={
                                                                log.transaction_type === TransactionType.MANUAL_DEPOSIT
                                                                    ? 'text-green-600'
                                                                    : 'text-red-600'
                                                            }>
                                                                {log.transaction_type === TransactionType.MANUAL_DEPOSIT ? '+' : '-'}{formatPoint(log.amount)}
                                                            </span>
                                                        </TableCell>
                                                        <TableCell className="text-right text-sm">
                                                            {formatPoint(log.balance_before)}
                                                        </TableCell>
                                                        <TableCell className="text-right text-sm font-medium">
                                                            {formatPoint(log.balance_after)}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>

                                    {pagination && pagination.totalPages > 1 && (
                                        <div className="flex justify-center items-center gap-4 mt-4">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setDetailPage(Math.max(1, detailPage - 1))}
                                                disabled={detailPage === 1}
                                            >
                                                Trang Trước
                                            </Button>
                                            <span className="text-sm">
                                                Trang {detailPage} / {pagination.totalPages}
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setDetailPage(Math.min(pagination.totalPages, detailPage + 1))}
                                                disabled={detailPage === pagination.totalPages}
                                            >
                                                Trang Sau
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>


            </Tabs>
        </div>
    );
}
