import SmartPagination from "@/components/ui/smart-pagination";
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { walletsApi, usersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Search, Edit, Trash2, Wallet, DollarSign, Eye, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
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

const transactionTypeMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  topup: { label: 'Nạp tiền', variant: 'secondary' },
  purchase: { label: 'Mua hàng', variant: 'default' },
  transfer_out: { label: 'Chuyển đi', variant: 'destructive' },
  transfer_in: { label: 'Nhận tiền', variant: 'secondary' },
  refund: { label: 'Hoàn tiền', variant: 'outline' },
  commission: { label: 'Khuyến mãi', variant: 'default' },
  fee: { label: 'Phí', variant: 'destructive' },
};

const transactionStatusMap: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: 'Chờ xử lý', variant: 'outline' },
  approved: { label: 'Được duyệt', variant: 'secondary' },
  rejected: { label: 'Bị từ chối', variant: 'destructive' },
  completed: { label: 'Hoàn thành', variant: 'default' },
};

const getTransactionTypeBadge = (type: string) => {
  const config = transactionTypeMap[type] || { label: type, variant: 'outline' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

const getTransactionStatusBadge = (status: string) => {
  const config = transactionStatusMap[status] || { label: status, variant: 'outline' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

type WalletFormData = {
  user_id: number;
  balance: number;
  currency: string;
  status: 'active' | 'inactive' | 'frozen';
};

export default function WalletsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  useRefreshOnMount(['wallets', 'system-wallet-summary']);

  const { data: summaryData, isLoading: isSummaryLoading } = useQuery({
    queryKey: ['system-wallet-summary'],
    queryFn: async () => {
      return await walletsApi.getSystemWalletSummary();
    },
  });

  const walletSchema = z.object({
    user_id: z.number().min(1, t('admin.wallets.validation.userRequired')),
    balance: z.number().min(0, t('admin.wallets.validation.balanceMin')),
    currency: z.string().min(1, t('admin.wallets.validation.currencyRequired')),
    status: z.enum(['active', 'inactive', 'frozen']),
  });

  const form = useForm<WalletFormData>({
    resolver: zodResolver(walletSchema),
    defaultValues: {
      user_id: 0,
      balance: 0,
      currency: 'VND',
      status: 'active',
    },
  });

  const { data: walletsData, isLoading } = useQuery({
    queryKey: ['wallets', page, search, userFilter, statusFilter],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...(userFilter && userFilter !== "all" && { user_id: Number(userFilter) }),
        ...(statusFilter && statusFilter !== "all" && { status: statusFilter }),
      };
      return await walletsApi.getWallets(params);
    },
  });

  const { data: usersData, isLoading: isLoadingUsers } = useQuery({
    queryKey: ['users-for-wallets'],
    queryFn: async () => {
      return await usersApi.getUsers({ limit: 100 });
    },
  });

  const createWalletMutation = useMutation({
    mutationFn: async (walletData: WalletFormData) => {
      return await walletsApi.createWallet(walletData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      setIsCreateOpen(false);
      form.reset();
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.wallets.created') });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.wallets.error');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const updateWalletMutation = useMutation({
    mutationFn: async ({ id, walletData }: { id: number; walletData: Partial<WalletFormData> }) => {
      return await walletsApi.updateWallet(id, walletData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      setEditingWallet(null);
      form.reset();
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.wallets.updated') });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.wallets.updateFailed');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const deleteWalletMutation = useMutation({
    mutationFn: async (id: number) => {
      return await walletsApi.deleteWallet(id);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.wallets.deleted') });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.wallets.deleteFailed');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const onSubmit = (data: WalletFormData) => {
    if (editingWallet) {
      updateWalletMutation.mutate({ id: editingWallet.id, walletData: data });
    } else {
      createWalletMutation.mutate(data);
    }
  };

  const handleEdit = (wallet: any) => {
    setEditingWallet(wallet);
    form.reset({
      user_id: wallet.user_id,
      balance: wallet.balance,
      currency: wallet.currency,
      status: wallet.status,
    });
    setIsCreateOpen(true);
  };

  const wallets = walletsData?.data?.wallets || [];
  const users = usersData?.data?.users || [];
  const pagination = walletsData?.data?.pagination;

  const getUserName = (userId: number) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : t('common.unknown');
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: t('common.active'), variant: 'default' as const },
      inactive: { label: t('common.inactive'), variant: 'secondary' as const },
      frozen: { label: t('admin.wallets.status.frozen'), variant: 'destructive' as const },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.wallets.ui.pageTitle')}</h1>
          <p className="text-muted-foreground">
            {t('admin.wallets.ui.pageDesc')}
          </p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingWallet ? t('admin.wallets.ui.editDialogTitle') : t('admin.wallets.ui.addDialogTitle')}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="user_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('admin.wallets.ui.table.user')}</FormLabel>
                      <Select onValueChange={(value) => field.onChange(Number(value))} defaultValue={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={t('admin.wallets.ui.selectUserPlaceholder')} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users.map(user => (
                            <SelectItem key={user.id} value={user.id.toString()}>
                              {user.name} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="balance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('admin.wallets.ui.table.balance')}</FormLabel>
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
                        <FormLabel>{t('admin.wallets.ui.selectCurrencyPlaceholder')}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={t('admin.wallets.ui.selectCurrencyPlaceholder')} />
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
                      <FormLabel>{t('admin.wallets.ui.selectStatusPlaceholder')}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn trạng thái" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="active">Hoạt động</SelectItem>
                          <SelectItem value="inactive">Không hoạt động</SelectItem>
                          <SelectItem value="frozen">Đóng băng</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsCreateOpen(false);
                      setEditingWallet(null);
                      form.reset();
                    }}
                  >
                    {t('admin.wallets.ui.cancel')}
                  </Button>
                  <Button
                    type="submit"
                    disabled={createWalletMutation.isPending || updateWalletMutation.isPending}
                  >
                    {editingWallet ? t('admin.wallets.ui.submitUpdate') : t('admin.wallets.ui.submitCreate')}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {!isSummaryLoading && summaryData?.data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Tổng ví người dùng</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {formatPoint(summaryData.data.summary?.totalUserBalance || 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {summaryData.data.summary?.userWalletCount || 0} ví
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Ví tổng</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {formatPoint(summaryData.data.summary?.masterBalance || 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                ID: {summaryData.data.summary?.masterWalletId || '-'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Tổng tiền hệ thống</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {formatPoint(summaryData.data.summary?.systemTotalBalance || 0)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Tất cả ví + ví tổng
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.wallets.ui.searchPlaceholder')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.wallets.ui.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.wallets.ui.filterUserPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả người dùng</SelectItem>
                {isLoadingUsers ? (
                  <SelectItem value="loading" disabled>Đang tải...</SelectItem>
                ) : users.length === 0 ? (
                  <SelectItem value="no-users" disabled>Không có người dùng nào</SelectItem>
                ) : (
                  users.map(user => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.full_name} ({user.email})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.wallets.ui.filterStatusPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                <SelectItem value="active">Hoạt động</SelectItem>
                <SelectItem value="inactive">Không hoạt động</SelectItem>
                <SelectItem value="frozen">Đóng băng</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.wallets.ui.pageTitle')}</CardTitle>
          <CardDescription>
            {pagination && t('admin.wallets.ui.table.user') && `Hiển thị ${wallets.length} trong ${pagination.totalItems} ví`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : wallets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t('admin.wallets.ui.noData')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.wallets.ui.table.user')}</TableHead>
                  <TableHead>{t('admin.wallets.ui.table.balance')}</TableHead>
                  <TableHead>{t('admin.wallets.ui.table.status')}</TableHead>
                  <TableHead>{t('admin.wallets.ui.table.updatedAt')}</TableHead>
                  <TableHead>{t('admin.wallets.ui.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {wallets.map((wallet: any) => (
                  <TableRow key={wallet.id}>
                    <TableCell>
                      <div className="font-medium">{wallet.full_name ?? getUserName(wallet.user_id)}</div>
                      <div className="text-sm text-muted-foreground">{wallet.user_email ?? ''}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-semibold text-green-600">{formatPoint(wallet.balance)}</div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(wallet.status)}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">{wallet.updated_at ? new Date(wallet.updated_at).toLocaleDateString('vi-VN') : '-'}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <WalletHistoryDialogTrigger walletId={wallet.id} walletLabel={wallet.full_name ?? getUserName(wallet.user_id)} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                size="sm"
              />
            </div>
          )}
        </CardContent>
      </Card>
      {confirmDeleteId !== null && (
        <div>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">{t('admin.wallets.ui.confirmDeleteTitle')}</h3>
              <p className="text-sm text-muted-foreground mt-2">{t('admin.wallets.ui.confirmDeleteMessage')}</p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('admin.wallets.ui.cancel')}</Button>
                <Button
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      deleteWalletMutation.mutate(confirmDeleteId, { onSuccess: () => setConfirmDeleteId(null) });
                    }
                  }}
                  disabled={deleteWalletMutation.isPending}
                >
                  {t('admin.wallets.ui.confirmDeleteTitle')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WalletHistoryDialogTrigger({ walletId, walletLabel }: { walletId: number; walletLabel?: string }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['walletHistory', walletId, page],
    queryFn: async () => {
      return await walletsApi.getWalletHistory({ wallet_id: walletId, page, limit: 20 });
    },
    enabled: open,
  });

  const transactions = data?.data?.transactions || [];
  const pagination = data?.data?.pagination;

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      await walletsApi.exportWalletHistoryToExcel(walletId);
      toast({ title: t('admin.wallets.ui.exportSuccess') || 'Export successful' });
    } catch (error: any) {
      const errMsg = error?.response?.data?.message || error?.message || t('admin.wallets.ui.exportError') || 'Export failed';
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    if (open) refetch();
  }, [page, open]);

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setPage(1); }}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" aria-label={t('admin.wallets.ui.viewHistory') || 'View history'}>
            <Eye className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader className="flex items-center justify-between">
            <DialogTitle>{t('admin.wallets.ui.historyTitle', { wallet: walletLabel || walletId }) || `Transaction history - ${walletLabel || walletId}`}</DialogTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportExcel}
              disabled={isExporting || transactions.length === 0}
              className="ml-auto"
            >
              <Download className="h-4 w-4 mr-2" />
              {isExporting ? 'Đang xuất...' : 'Xuất Excel'}
            </Button>
          </DialogHeader>

          <div className="mt-4">
            {isLoading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
            ) : transactions.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">{t('admin.wallets.ui.noTransactions') || 'No transactions found'}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('admin.wallets.ui.table.date') || 'Date'}</TableHead>
                    <TableHead>{t('admin.wallets.ui.table.amount') || 'Amount'}</TableHead>
                    <TableHead>{t('admin.wallets.ui.table.type') || 'Type'}</TableHead>
                    <TableHead>{t('admin.wallets.ui.table.status') || 'Status'}</TableHead>
                    <TableHead>{t('admin.wallets.ui.table.description') || 'Description'}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx: any) => (
                    <TableRow key={tx.id}>
                      <TableCell>{tx.created_at ? formatDateWithoutTimezone(tx.created_at) : '-'}</TableCell>
                      <TableCell>{tx.amount !== undefined ? formatPoint(tx.amount) : '-'}</TableCell>
                      <TableCell>{tx.type ? getTransactionTypeBadge(tx.type) : '-'}</TableCell>
                      <TableCell>{tx.status ? getTransactionStatusBadge(tx.status) : '-'}</TableCell>
                      <TableCell>{tx.description ?? tx.note ?? '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {pagination && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">{`Page ${pagination.currentPage} / ${pagination.totalPages} · ${pagination.totalItems} items`}</div>
                <SmartPagination
                  currentPage={page}
                  totalPages={pagination.totalPages}
                  onPageChange={setPage}
                  size="sm"
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
