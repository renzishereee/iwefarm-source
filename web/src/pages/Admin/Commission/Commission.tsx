import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { commissionApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Edit, Trash2, Plus, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import CommissionAction from './CommissionAction';
import { useRefreshOnMount } from '@/hooks/useRefreshOnMount';

type CommissionLevel = {
    id: number;
    level: number;
    name: string;
    description: string;
    amount: string;
    direct_percent: string;
    f1_percent: string;
    f2_percent: string;
    f3_percent: string;
    f4_percent: string;
    vip_percent: string;
    vip_share_percent: string;
    created_at: string;
    updated_at: string;
};

export default function CommissionPage() {
    const { t } = useTranslation();
    const [isOpen, setIsOpen] = useState(false);
    const [editing, setEditing] = useState<CommissionLevel | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [search, setSearch] = useState('');
    const queryClient = useQueryClient();
    const { toast } = useToast();

    useRefreshOnMount(['commission-levels']);

    const { data, isLoading } = useQuery({
        queryKey: ['commission-levels', page, limit, search],
        queryFn: async () => commissionApi.getCommissionLevels({ page, limit, search })
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => commissionApi.deleteCommissionLevel(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['commission-levels'] });
            const msg = res?.message || t('admin.commission.deleteSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.commission.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const commissionLevels: CommissionLevel[] = data?.data || [];
    const pagination = data?.pagination; return (
        <div className="space-y-6">
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">{t('admin.commission.title')}</h1>
                    <p className="admin-page-description">{t('admin.commission.description')}</p>
                </div>
                <div>
                    <CommissionAction
                        open={isOpen}
                        onOpenChange={(open) => {
                            setIsOpen(open);
                            if (!open) {
                                setEditing(null);
                            }
                        }}
                        editingCommission={editing}
                        clearEditing={() => setEditing(null)}
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.commission.filters.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('admin.commission.filters.searchPlaceholder')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.commission.listTitle')}</CardTitle>
                    <CardDescription>
                        {pagination && t('admin.commission.showingResults', {
                            count: commissionLevels.length,
                            total: pagination.totalItems
                        })}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : (
                        <>
                            <div className="admin-desktop-table">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t('admin.commission.table.level')}</TableHead>
                                            <TableHead>{t('admin.commission.table.name')}</TableHead>
                                            <TableHead>{t('admin.commission.table.directPercent')}</TableHead>
                                            <TableHead>{t('admin.commission.table.f1Percent')}</TableHead>
                                            <TableHead>{t('admin.commission.table.f2Percent')}</TableHead>
                                            <TableHead>{t('admin.commission.table.actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {commissionLevels.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={10} className="text-center text-sm text-muted-foreground py-8">
                                                    {t('admin.commission.empty')}
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            commissionLevels.map((commission) => {
                                                return (
                                                    <TableRow key={commission.id}>
                                                        <TableCell>
                                                            <Badge variant="secondary">{t('admin.commission.levelLabel')} {commission.level}</Badge>
                                                        </TableCell>
                                                        <TableCell className="font-medium">{commission.name}</TableCell>
                                                        <TableCell>{parseFloat(commission.direct_percent).toFixed(2)}%</TableCell>
                                                        <TableCell>{parseFloat(commission.f1_percent).toFixed(2)}%</TableCell>
                                                        <TableCell>{parseFloat(commission.f2_percent).toFixed(2)}%</TableCell>
                                                        <TableCell>
                                                            <div className="flex items-center space-x-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setEditing(commission);
                                                                        setIsOpen(true);
                                                                    }}
                                                                    title={t('admin.commission.edit')}
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })
                                        )}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="admin-mobile-card">
                                {commissionLevels.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        {t('admin.commission.empty')}
                                    </div>
                                ) : (
                                    commissionLevels.map((commission) => (
                                        <Card key={commission.id} className="shadow-sm">
                                            <CardContent className="p-4">
                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <Badge variant="secondary" className="mb-2">
                                                                {t('admin.commission.levelLabel')} {commission.level}
                                                            </Badge>
                                                            <h3 className="font-semibold text-sm">{commission.name}</h3>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setEditing(commission);
                                                                    setIsOpen(true);
                                                                }}
                                                                title={t('admin.commission.edit')}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">{t('admin.commission.table.directPercent')}:</span>
                                                                <span className="font-medium">{parseFloat(commission.direct_percent).toFixed(2)}%</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">F1:</span>
                                                                <span className="font-medium">{parseFloat(commission.f1_percent).toFixed(2)}%</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">F2:</span>
                                                                <span className="font-medium">{parseFloat(commission.f2_percent).toFixed(2)}%</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">F3:</span>
                                                                <span className="font-medium">{parseFloat(commission.f3_percent).toFixed(2)}%</span>
                                                            </div>
                                                        </div>
                                                        <div className="space-y-1">
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">F4:</span>
                                                                <span className="font-medium">{parseFloat(commission.f4_percent).toFixed(2)}%</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">{t('admin.commission.table.vipPercent')}:</span>
                                                                <span className="font-medium">{parseFloat(commission.vip_percent).toFixed(2)}%</span>
                                                            </div>
                                                            <div className="flex justify-between">
                                                                <span className="text-muted-foreground">{t('admin.commission.table.vipSharePercent')}:</span>
                                                                <span className="font-medium">{parseFloat(commission.vip_share_percent).toFixed(2)}%</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))
                                )}
                            </div>
                        </>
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

            <Dialog open={confirmDeleteId !== null} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('admin.commission.confirmDeleteTitle')}</DialogTitle>
                    </DialogHeader>

                    <div className="py-4">{t('admin.commission.confirmDeleteMessage')}</div>

                    <div className="flex justify-end space-x-2 mt-4">
                        <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
                            {t('common.cancel')}
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (confirmDeleteId) {
                                    deleteMutation.mutate(confirmDeleteId);
                                    setConfirmDeleteId(null);
                                }
                            }}
                        >
                            {t('admin.commission.confirmDelete')}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
