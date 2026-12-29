import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { transactionsApi, usersApi, walletsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Edit, Trash2, ArrowUpDown, DollarSign, Calendar } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import TransactionAction, { TransactionActionRef } from './TransactionAction';
import { useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { formatPoint } from '@/utils/utils';
export default function TransactionsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const actionRef = useRef<TransactionActionRef | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      return await transactionsApi.updateTransaction(id, { status });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['transactions', 'my-transactions'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.transactions.updateSuccess') });
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.message || err?.message || t('admin.transactions.updateError');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });
  const { data: transactionsData, isLoading } = useQuery({
    queryKey: ['transactions', page, search, userFilter, typeFilter, statusFilter],
    queryFn: async () => {
      const params: any = { page, limit: 10 };
      if (search) params.search = search;
      if (userFilter && userFilter !== 'all') params.user_id = Number(userFilter);
      if (typeFilter && typeFilter !== 'all') params.type = typeFilter;
      if (statusFilter && statusFilter !== 'all') params.status = statusFilter;

      return await transactionsApi.getTransactions(params);
    },
  });

  const { data: usersData } = useQuery({
    queryKey: ['users-for-transactions'],
    queryFn: async () => {
      return await usersApi.getUsers({ limit: 100 });
    },
  });

  const { data: walletsData } = useQuery({
    queryKey: ['wallets-for-transactions'],
    queryFn: async () => {
      return await walletsApi.getWallets({ limit: 100 });
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const transactions = transactionsData?.data?.transactions || [];
  const users = usersData?.data?.users || [];
  const wallets = walletsData?.data?.wallets || [];
  const pagination = transactionsData?.data?.pagination;

  const getWalletInfo = (walletId: number) => {
    const wallet = wallets.find(w => w.id === walletId);
    if (!wallet) return { name: t('admin.transactions.unknownWallet'), userName: 'N/A' };

    const user = users.find(u => u.id === wallet.user_id);
    return {
      name: t('admin.transactions.walletName', { id: wallet.id }),
      userName: user ? user.name : 'N/A'
    };
  };

  const getTypeBadge = (type: string) => {
    const typeConfig = {
      topup: { label: t('admin.transactions.types.topup'), variant: 'default' as const, icon: ArrowUpDown },
      purchase: { label: t('admin.transactions.types.purchase'), variant: 'secondary' as const, icon: DollarSign },
      transfer_out: { label: t('admin.transactions.types.transfer_out'), variant: 'outline' as const, icon: ArrowUpDown },
      transfer_in: { label: t('admin.transactions.types.transfer_in'), variant: 'default' as const, icon: ArrowUpDown },
      refund: { label: t('admin.transactions.types.refund'), variant: 'outline' as const, icon: DollarSign },
      commission: { label: t('admin.transactions.types.commission'), variant: 'secondary' as const, icon: ArrowUpDown },
      fee: { label: t('admin.transactions.types.fee'), variant: 'destructive' as const, icon: DollarSign },
      deposit: { label: t('admin.transactions.types.deposit'), variant: 'default' as const, icon: ArrowUpDown },
      withdrawal: { label: t('admin.transactions.types.withdrawal'), variant: 'secondary' as const, icon: ArrowUpDown },
      transfer: { label: t('admin.transactions.types.transfer'), variant: 'outline' as const, icon: ArrowUpDown },
      payment: { label: t('admin.transactions.types.payment'), variant: 'destructive' as const, icon: DollarSign },
    };
    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.topup;
    return (
      <Badge variant={config.variant}>
        <config.icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: t('admin.transactions.status.pending'), variant: 'secondary' as const },
      approved: { label: t('admin.transactions.status.approved'), variant: 'default' as const },
      rejected: { label: t('admin.transactions.status.rejected'), variant: 'outline' as const },
      completed: { label: t('admin.transactions.status.completed'), variant: 'default' as const },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: currency === 'VND' ? 'VND' : 'USD',
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.transactions.title')}</h1>
          <p className="text-muted-foreground">{t('admin.transactions.description')}</p>
        </div>

        <TransactionAction ref={actionRef} users={users} wallets={wallets} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.transactions.filters.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.transactions.placeholders.search')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={userFilter} onValueChange={setUserFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.transactions.placeholders.filterUser')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.transactions.filters.allUsers')}</SelectItem>
                {Array.isArray(users) && users.length > 0 ? (
                  users.map(user => (
                    <SelectItem key={user.id} value={user.id.toString()}>
                      {user.full_name || user.name || user.email}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-users" disabled>{t('admin.transactions.filters.noUsers')}</SelectItem>
                )}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.transactions.placeholders.filterType')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.transactions.filters.allTypes')}</SelectItem>
                <SelectItem value="topup">{t('admin.transactions.types.topup')}</SelectItem>
                <SelectItem value="purchase">{t('admin.transactions.types.purchase')}</SelectItem>
                <SelectItem value="transfer_out">{t('admin.transactions.types.transfer_out')}</SelectItem>
                <SelectItem value="transfer_in">{t('admin.transactions.types.transfer_in')}</SelectItem>
                <SelectItem value="refund">{t('admin.transactions.types.refund')}</SelectItem>
                <SelectItem value="commission">{t('admin.transactions.types.commission')}</SelectItem>
                <SelectItem value="fee">{t('admin.transactions.types.fee')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.transactions.placeholders.filterStatus')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.transactions.filters.allStatus')}</SelectItem>
                <SelectItem value="pending">{t('admin.transactions.status.pending')}</SelectItem>
                <SelectItem value="approved">{t('admin.transactions.status.approved')}</SelectItem>
                <SelectItem value="rejected">{t('admin.transactions.status.rejected')}</SelectItem>
                <SelectItem value="completed">{t('admin.transactions.status.completed')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.transactions.listTitle')}</CardTitle>
          <CardDescription>
            {pagination && t('admin.transactions.showing', { count: transactions.length, total: pagination.totalItems })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.transactions.table.id')}</TableHead>
                  <TableHead>{t('admin.transactions.table.user')}</TableHead>
                  <TableHead>{t('admin.transactions.table.type')}</TableHead>
                  <TableHead>{t('admin.transactions.table.amount')}</TableHead>
                  <TableHead>{t('admin.transactions.table.balance_after')}</TableHead>
                  <TableHead>{t('admin.transactions.table.status')}</TableHead>
                  <TableHead>{t('admin.transactions.table.note')}</TableHead>
                  <TableHead>{t('admin.transactions.table.created_at')}</TableHead>
                  <TableHead>{t('admin.transactions.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-8">{t('admin.transactions.noTransactions')}</TableCell>
                  </TableRow>
                )}

                {transactions.map((transaction: any) => {
                  const walletInfo = getWalletInfo(transaction.wallet_id);
                  return (
                    <TableRow key={transaction.id}>
                      <TableCell>{transaction.id}</TableCell>
                      <TableCell>{transaction.full_name ?? transaction.user_id ?? (walletInfo.userName)}</TableCell>
                      <TableCell>{getTypeBadge(transaction.type)}</TableCell>
                      <TableCell>{formatPoint(transaction.amount)}</TableCell>
                      <TableCell>{formatPoint(transaction.balance_after ?? 0)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">

                          <Select
                            defaultValue={transaction.status}
                            onValueChange={(val) => {
                              if (transaction.status === 'completed') return;
                              updateStatusMutation.mutate({ id: transaction.id, status: val });
                            }}
                            disabled={transaction.status === 'completed'}
                          >
                            <SelectTrigger className="w-36">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">{t('admin.transactions.status.pending')}</SelectItem>
                              <SelectItem value="approved">{t('admin.transactions.status.approved')}</SelectItem>
                              <SelectItem value="rejected">{t('admin.transactions.status.rejected')}</SelectItem>
                              <SelectItem value="completed">{t('admin.transactions.status.completed')}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell>{transaction.note || '-'}</TableCell>
                      <TableCell>{new Date(transaction.created_at).toLocaleDateString('vi-VN')}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => actionRef.current?.openEdit(transaction)} title={t('common.update')}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(transaction.id)} title={t('common.confirmDelete')}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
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
              <h3 className="text-lg font-semibold">{t('admin.transactions.deleteConfirm.title')}</h3>
              <p className="text-sm text-muted-foreground mt-2">{t('admin.transactions.deleteConfirm.description')}</p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('common.cancel')}</Button>
                <Button
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      actionRef.current?.deleteTransaction(confirmDeleteId);
                      setConfirmDeleteId(null);
                    }
                  }}
                >
                  {t('common.confirm')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
