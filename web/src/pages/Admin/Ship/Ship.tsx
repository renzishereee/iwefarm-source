import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shippingFeesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ShipAction from './ShipAction';
import { Plus, Search, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

export default function ShipPage() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: feesData, isLoading } = useQuery({
        queryKey: ['shipping-fees-admin', page, search],
        queryFn: async () => {
            const params = { page, limit: 20, ...(search && { search }) };
            return await shippingFeesApi.getShippingFeesAdmin(params);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => shippingFeesApi.deleteShippingFeeAdmin(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['shipping-fees-admin'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.shipping.deleted') });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.shipping.error');
            toast({ title: t('admin.shipping.error'), description: msg, variant: 'destructive' });
        }
    });

    const fees = feesData?.data?.shippingFees || [];
    const pagination = feesData?.data?.pagination;

    const handleEdit = (fee: any) => { setEditing(fee); setIsCreateOpen(true); };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('admin.shipping.title')}</h1>
                    <p className="text-muted-foreground">{t('admin.shipping.description')}</p>
                </div>

                <Button className="bg-gradient-primary" onClick={() => { setEditing(null); setIsCreateOpen(true); }}>
                    <Plus className="mr-2 h-4 w-4" /> {t('common.create')}
                </Button>

                <ShipAction open={isCreateOpen} onOpenChange={(o) => { setIsCreateOpen(o); if (!o) setEditing(null); }} editing={editing} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.shipping.listTitle')}</CardTitle>
                    <CardDescription>{pagination && t('admin.shipping.showing', { count: fees.length, total: pagination.totalItems })}</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('admin.shipping.table.name')}</TableHead>
                                    <TableHead>{t('admin.shipping.table.duration')}</TableHead>
                                    <TableHead>{t('admin.shipping.table.price')}</TableHead>
                                    <TableHead>{t('admin.shipping.table.status')}</TableHead>
                                    <TableHead>{t('admin.shipping.table.actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {fees.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">{t('admin.shipping.noItems')}</TableCell>
                                    </TableRow>
                                )}

                                {fees.map((f: any) => (
                                    <TableRow key={f.id}>
                                        <TableCell>
                                            <div className="font-medium">{f.name}</div>
                                            <div className="text-sm text-muted-foreground">{f.description ?? ''}</div>
                                        </TableCell>

                                        <TableCell className="text-sm text-muted-foreground">{f.duration ?? '-'}</TableCell>

                                        <TableCell className="text-sm font-semibold text-green-600">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(f.price || f.fee || 0))}</TableCell>

                                        <TableCell>
                                            <div className="flex items-center">
                                                <Switch checked={Boolean(f.is_active)} onCheckedChange={async (v) => {
                                                    const newVal = Boolean(v);
                                                    try {
                                                        const res: any = await shippingFeesApi.updateShippingFeeAdmin(f.id, { is_active: newVal });
                                                        queryClient.invalidateQueries({ queryKey: ['shipping-fees-admin'] });
                                                        const msg = res?.data?.message || res?.message;
                                                        toast({ title: msg || t('admin.shipping.updated') });
                                                    } catch (e: any) {
                                                        const errMsg = e?.response?.data?.message || e?.message || t('admin.shipping.error');
                                                        toast({ title: errMsg, variant: 'destructive' });
                                                    }
                                                }} />

                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className="flex items-center space-x-2">
                                                <Button variant="ghost" size="sm" onClick={() => handleEdit(f)}><Edit className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(f.id)}><Trash2 className="h-4 w-4" /></Button>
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
                            <h3 className="text-lg font-semibold">{t('admin.shipping.confirmDelete.title')}</h3>
                            <p className="text-sm text-muted-foreground mt-2">{t('admin.shipping.confirmDelete.message')}</p>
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
