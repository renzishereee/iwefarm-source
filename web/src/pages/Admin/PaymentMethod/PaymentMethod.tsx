import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import PaymentMethodAction from './PaymentMethodAction';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

export default function PaymentMethodsPage() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: pmData, isLoading } = useQuery({
        queryKey: ['payment-methods', page, search],
        queryFn: async () => {
            const params: any = { page, limit: 10 };
            if (search) params.search = search;
            return await paymentsApi.getPaymentMethods(params);
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => await paymentsApi.deletePaymentMethod(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.paymentMethods.deleted') });
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.paymentMethods.deleteError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const toggleStatusMutation = useMutation({
        mutationFn: async ({ id, active }: { id: number; active: boolean }) => {
            return await paymentsApi.updatePaymentMethod(id, { active });
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['payment-methods'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.paymentMethods.statusUpdated') });
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.paymentMethods.statusUpdateError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const methods = pmData?.data?.payment_methods || pmData?.data?.items || pmData?.data || [];
    const pagination = pmData?.data?.pagination;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin.paymentMethods.title')}</h1>
                    <p className="text-muted-foreground">{t('admin.paymentMethods.description')}</p>
                </div>

                <div className="flex items-center space-x-2">
                    <Button className="bg-gradient-primary" onClick={() => { setEditing(null); setIsCreateOpen(true); }}>
                        <Plus className="mr-2 h-4 w-4" /> Thêm
                    </Button>
                    <PaymentMethodAction open={isCreateOpen} onOpenChange={(o) => { setIsCreateOpen(o); if (!o) setEditing(null); }} editing={editing} onSaved={() => setEditing(null)} />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.paymentMethods.listTitle')}</CardTitle>
                    <CardDescription>{pagination && t('admin.paymentMethods.showing', { count: methods.length, total: pagination.totalItems })}</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('admin.paymentMethods.table.name')}</TableHead>
                                    <TableHead>{t('admin.paymentMethods.table.status')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {methods.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">{t('admin.paymentMethods.noMethods')}</TableCell>
                                    </TableRow>
                                )}

                                {methods.map((m: any) => (
                                    <TableRow key={m.id}>
                                        <TableCell>
                                            <div className="font-medium">{m.name}</div>
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={m.active}
                                                onCheckedChange={(checked) => {
                                                    toggleStatusMutation.mutate({ id: m.id, active: checked });
                                                }}
                                                disabled={toggleStatusMutation.isPending}
                                            />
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
                            <h3 className="text-lg font-semibold">{t('common.confirmDelete')}</h3>
                            <p className="text-sm text-muted-foreground mt-2">{t('admin.paymentMethods.confirmDeleteText')}</p>
                            <div className="flex justify-end space-x-2 mt-4">
                                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('common.cancel')}</Button>
                                <Button onClick={() => { if (confirmDeleteId !== null) deleteMutation.mutate(confirmDeleteId, { onSuccess: () => setConfirmDeleteId(null) }); }}>{t('common.confirm')}</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
