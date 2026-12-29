import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bannersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Edit, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import BannerAction from './BannerAction';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

export default function BannerPage() {
    const { t } = useTranslation();
    const [page, setPage] = useState(1);
    const [isOpen, setIsOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const { data, isLoading } = useQuery({ queryKey: ['banners', page], queryFn: async () => bannersApi.getBanners({ page, limit: 10 }) });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => bannersApi.deleteBanner(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['banners'] });
            const msg = res?.data?.message || res?.message || t('admin.banners.deleteSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.banners.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const raw = data?.data;
    const banners = Array.isArray(raw) ? raw : (raw?.banners || []);
    const pagination = raw?.pagination;

    return (
        <div className="space-y-6">
            <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold">{t('admin.banners.title')}</h1>
                    <p className="text-sm md:text-base text-muted-foreground">{t('admin.banners.description')}</p>
                </div>
                <div>
                    <BannerAction
                        open={isOpen}
                        onOpenChange={(open) => {
                            setIsOpen(open);
                            if (!open) {
                                setEditing(null);
                            }
                        }}
                        editingBanner={editing}
                        clearEditing={() => setEditing(null)}
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.banners.listTitle')}</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div> : (
                        <>
                            <div className="hidden md:block rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[30%]">{t('admin.banners.table.title')}</TableHead>
                                            <TableHead className="w-[20%]">{t('admin.banners.table.link')}</TableHead>
                                            <TableHead className="w-[30%]">{t('admin.banners.table.image')}</TableHead>
                                            <TableHead className="w-[10%]">{t('admin.banners.table.status')}</TableHead>
                                            <TableHead className="w-[10%]">{t('admin.banners.table.actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {banners.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                                                    {t('admin.banners.empty')}
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {banners.map((b: any) => (
                                            <TableRow key={b.id}>
                                                <TableCell>
                                                    <div className="font-medium" title={b.title}>{b.title.length > 30 ? `${b.title.slice(0, 30)}...` : b.title}</div>
                                                </TableCell>
                                                <TableCell className="break-words">{b.link || '-'}</TableCell>
                                                <TableCell>
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 overflow-hidden rounded bg-muted h-20 w-20 sm:h-28 sm:w-28">
                                                            <img src={b.image || b.image_url} alt={b.title} className="h-full w-full object-cover" />
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center">
                                                        <Switch
                                                            checked={Boolean(b.is_active)}
                                                            onCheckedChange={(v) => {
                                                                const newVal = Boolean(v);
                                                                bannersApi.updateBanner(b.id, { is_active: newVal }).then((res: any) => {
                                                                    queryClient.invalidateQueries({ queryKey: ['banners'] });
                                                                    const msg = res?.data?.message || res?.message || t(`admin.banners.${newVal ? 'activateSuccess' : 'deactivateSuccess'}`);
                                                                    toast({ title: msg });
                                                                }).catch((err: any) => {
                                                                    const msg = err?.response?.data?.message || err?.message || t('admin.banners.updateError');
                                                                    toast({ title: t('common.error'), description: msg, variant: 'destructive' });
                                                                });
                                                            }}
                                                        />
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center space-x-2">
                                                        <Button variant="ghost" size="sm" onClick={() => { setEditing(b); setIsOpen(true); }} title={t('admin.banners.edit')}><Edit className="h-4 w-4" /></Button>
                                                        <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(b.id)} disabled={deleteMutation.isPending} title={t('admin.banners.delete')}><Trash2 className="h-4 w-4" /></Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="md:hidden space-y-4">
                                {banners.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        {t('admin.banners.empty')}
                                    </div>
                                ) : (
                                    banners.map((b: any) => (
                                        <Card key={b.id} className="shadow-sm">
                                            <CardContent className="p-4">
                                                <div className="flex items-start gap-4">
                                                    <div className="flex-shrink-0 overflow-hidden rounded bg-muted h-16 w-16">
                                                        <img src={b.image || b.image_url} alt={b.title} className="h-full w-full object-cover" />
                                                    </div>
                                                    <div className="flex-1 min-w-0 space-y-2">
                                                        <h3 className="font-semibold text-sm leading-tight" title={b.title}>
                                                            {b.title}
                                                        </h3>
                                                        {b.link && (
                                                            <p className="text-xs text-muted-foreground break-all">
                                                                {b.link}
                                                            </p>
                                                        )}
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex items-center gap-2">
                                                                <Switch
                                                                    checked={Boolean(b.is_active)}
                                                                    onCheckedChange={(v) => {
                                                                        const newVal = Boolean(v);
                                                                        bannersApi.updateBanner(b.id, { is_active: newVal }).then((res: any) => {
                                                                            queryClient.invalidateQueries({ queryKey: ['banners'] });
                                                                            const msg = res?.data?.message || res?.message || t(`admin.banners.${newVal ? 'activateSuccess' : 'deactivateSuccess'}`);
                                                                            toast({ title: msg });
                                                                        }).catch((err: any) => {
                                                                            const msg = err?.response?.data?.message || err?.message || t('admin.banners.updateError');
                                                                            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
                                                                        });
                                                                    }}
                                                                />
                                                                <span className="text-xs text-muted-foreground">
                                                                    {b.is_active ? t('admin.banners.active') : t('admin.banners.inactive')}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center space-x-2">
                                                                <Button variant="ghost" size="sm" onClick={() => { setEditing(b); setIsOpen(true); }} title={t('admin.banners.edit')}>
                                                                    <Edit className="h-4 w-4" />
                                                                </Button>
                                                                <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(b.id)} disabled={deleteMutation.isPending} title={t('admin.banners.delete')}>
                                                                    <Trash2 className="h-4 w-4" />
                                                                </Button>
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

                    <Dialog open={confirmDeleteId !== null} onOpenChange={(open) => { if (!open) setConfirmDeleteId(null); }}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{t('admin.banners.confirmDeleteTitle')}</DialogTitle>
                            </DialogHeader>

                            <div className="py-4">{t('admin.banners.confirmDeleteMessage')}</div>

                            <div className="flex justify-end space-x-2 mt-4">
                                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('common.cancel')}</Button>
                                <Button variant="destructive" onClick={() => { if (confirmDeleteId) { deleteMutation.mutate(confirmDeleteId); setConfirmDeleteId(null); } }}>{t('admin.banners.confirmDelete')}</Button>
                            </div>
                        </DialogContent>
                    </Dialog>

                    {pagination && pagination.totalPages > 1 && (
                        <div className="flex justify-center py-4 border-t">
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
        </div>
    );
}
