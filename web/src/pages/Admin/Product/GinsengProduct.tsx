import React, { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import GinsengProductAction, { GinsengProductActionRef } from './GinsengProductAction';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Switch } from '@/components/ui/switch';
import { formatPrice } from '@/utils/utils';

const renderHtmlDescription = (html: string) => {
    if (!html) return '-';
    const plainText = html.replace(/<[^>]*>/g, '').trim();
    return plainText.length > 50 ? plainText.substring(0, 50) + '...' : plainText;
};

export default function GinsengProductPage() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const actionRef = useRef<GinsengProductActionRef | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const { data, isLoading } = useQuery({ queryKey: ['ginseng-products'], queryFn: async () => await productsApi.getProcessedGinsengProducts({ page: 1, limit: 50 }) });
    const raw = (data as any) || {};
    const items = raw?.data?.products ?? raw?.products ?? [];
    const pagination = raw?.data?.pagination ?? raw?.pagination ?? null;

    const deleteMutation = useMutation({ mutationFn: async (id: number) => await productsApi.deleteProcessedGinsengProduct(id), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['ginseng-products'] }); } });

    const toggleFeaturedMutation = useMutation({
        mutationFn: async ({ id, value }: { id: number; value: boolean }) => {
            const fd = new FormData();
            fd.append('is_featured', value ? 'true' : 'false');
            return await productsApi.updateProcessedGinsengProductForm(id, fd);
        },
        onMutate: async ({ id, value }: { id: number; value: boolean }) => {
            await queryClient.cancelQueries({ queryKey: ['ginseng-products'] });
            const previous = queryClient.getQueryData(['ginseng-products']);
            queryClient.setQueryData(['ginseng-products'], (old: any) => {
                if (!old) return old;
                try {
                    const copy = JSON.parse(JSON.stringify(old));
                    const items = copy?.data?.products ?? copy?.products;
                    if (Array.isArray(items)) {
                        const idx = items.findIndex((x: any) => x.id === id);
                        if (idx >= 0) items[idx].is_featured = value;
                    }
                    return copy;
                } catch (e) {
                    return old;
                }
            });
            return { previous };
        },
        onError: (err, vars, context: any) => {
            if (context?.previous) queryClient.setQueryData(['ginseng-products'], context.previous);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['ginseng-products'] });
        },
    });

    const toggleActiveMutation = useMutation({
        mutationFn: async ({ id, value }: { id: number; value: boolean }) => {
            const fd = new FormData();
            fd.append('is_active', value ? 'true' : 'false');
            return await productsApi.updateProcessedGinsengProductForm(id, fd);
        },
        onMutate: async ({ id, value }: { id: number; value: boolean }) => {
            await queryClient.cancelQueries({ queryKey: ['ginseng-products'] });
            const previous = queryClient.getQueryData(['ginseng-products']);
            queryClient.setQueryData(['ginseng-products'], (old: any) => {
                if (!old) return old;
                try {
                    const copy = JSON.parse(JSON.stringify(old));
                    const items = copy?.data?.products ?? copy?.products;
                    if (Array.isArray(items)) {
                        const idx = items.findIndex((x: any) => x.id === id);
                        if (idx >= 0) items[idx].is_active = value;
                    }
                    return copy;
                } catch (e) {
                    return old;
                }
            });
            return { previous };
        },
        onError: (err, vars, context: any) => {
            if (context?.previous) queryClient.setQueryData(['ginseng-products'], context.previous);
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['ginseng-products'] });
        },
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">{t('admin.products.ginseng.title')}</h1>
                    <p className="text-muted-foreground">{t('admin.products.ginseng.description')}</p>
                </div>
                <div>
                    <GinsengProductAction ref={actionRef} trigger={<Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" /> {t('admin.products.ginseng.add')}</Button>} onSaved={() => queryClient.invalidateQueries({ queryKey: ['ginseng-products'] })} />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.products.ginseng.listTitle', 'Product List')}</CardTitle>
                    <CardDescription>{t('admin.products.ginseng.listDescription', 'Manage processed products')}</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? <div>{t('admin.products.loading', 'Loading...')}</div> : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('admin.products.table.name')}</TableHead>
                                    <TableHead>{t('admin.products.table.slug')}</TableHead>
                                    <TableHead>{t('admin.products.table.description')}</TableHead>
                                    <TableHead>{t('admin.products.table.image')}</TableHead>
                                    <TableHead>{t('admin.products.table.price')}</TableHead>
                                    <TableHead>{t('admin.products.table.stock')}</TableHead>
                                    <TableHead>{t('admin.products.table.import_price')}</TableHead>
                                    <TableHead>{t('admin.products.table.commissionPercent')}</TableHead>
                                    <TableHead>Tag</TableHead>
                                    <TableHead>Màu sắc</TableHead>
                                    <TableHead>Giá bán ban đầu</TableHead>
                                    <TableHead>Chiết khấu (%)</TableHead>
                                    <TableHead>{t('admin.products.table.featured')}</TableHead>
                                    <TableHead>{t('admin.products.table.status')}</TableHead>
                                    <TableHead>{t('admin.products.table.createdAt')}</TableHead>
                                    <TableHead>{t('admin.products.table.actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map((p: any) => {
                                    const img = Array.isArray(p.images) && p.images.length > 0 ? (p.images[0].url ?? p.images[0]) : null;
                                    return (
                                        <TableRow key={p.id}>
                                            <TableCell className="min-w-[180px]">{p.name}</TableCell>
                                            <TableCell className="min-w-[150px]">{p.slug ?? '-'}</TableCell>
                                            <TableCell className="max-w-xs truncate" title={p.description ? p.description.replace(/<[^>]*>/g, '').trim() : '-'}>
                                                {renderHtmlDescription(p.description)}
                                            </TableCell>
                                            <TableCell>
                                                {img ? (
                                                    <img src={img} alt={p.name ?? 'thumbnail'} className="h-12 w-12 object-cover rounded" />
                                                ) : (
                                                    <div className="h-12 w-12 flex items-center justify-center bg-muted rounded text-sm">{t('admin.products.noImage', 'No Image')}</div>
                                                )}
                                            </TableCell>
                                            <TableCell>{formatPrice(p.price) ?? '-'}</TableCell>
                                            <TableCell>{p.stock ?? '-'}</TableCell>
                                            <TableCell>{p.import_price !== undefined && p.import_price !== null ? formatPrice(p.import_price) : '-'}</TableCell>
                                            <TableCell>{p.commission_percent !== undefined && p.commission_percent !== null ? `${p.commission_percent}%` : '-'}</TableCell>
                                            <TableCell>
                                                {p.tag ? (
                                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-sm font-medium">
                                                        {p.tag}
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {p.color ? (
                                                    <div className="flex items-center gap-2">
                                                        <div
                                                            className="w-6 h-6 rounded border border-gray-300"
                                                            style={{ backgroundColor: p.color }}
                                                            title={p.color}
                                                        />
                                                        <span className="font-mono text-xs">{p.color}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>{p.init_selling_price !== undefined && p.init_selling_price !== null ? formatPrice(p.init_selling_price) : '-'}</TableCell>
                                            <TableCell>{p.percent_discount !== undefined && p.percent_discount !== null ? `${p.percent_discount}%` : '-'}</TableCell>
                                            <TableCell>
                                                <Switch checked={Boolean(p.is_featured)} onCheckedChange={(v) => toggleFeaturedMutation.mutate({ id: p.id, value: !!v })} />
                                            </TableCell>
                                            <TableCell>
                                                <Switch checked={Boolean(p.is_active)} onCheckedChange={(v) => toggleActiveMutation.mutate({ id: p.id, value: !!v })} />
                                            </TableCell>
                                            <TableCell>{p.created_at ? new Date(p.created_at).toLocaleString() : '-'}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center space-x-2">
                                                    <Button variant="ghost" size="sm" onClick={() => actionRef.current?.openEdit(p)} title={t('common.edit')}><Edit className="h-4 w-4" /></Button>
                                                    <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(p.id)} title={t('common.delete')}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                    {pagination && (
                        <div className="mt-4 text-sm text-muted-foreground">{t('admin.products.total')}: {pagination.totalItems ?? '-'}</div>
                    )}


                    {confirmDeleteId !== null && (
                        <div>
                            <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
                            <div className="fixed inset-0 flex items-center justify-center z-50">
                                <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                                    <h3 className="text-lg font-semibold">{t('common.confirmDelete')}</h3>
                                    <p className="text-sm text-muted-foreground mt-2">{t('admin.products.confirmDeleteText')}</p>
                                    <div className="flex justify-end space-x-2 mt-4">
                                        <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('common.cancel')}</Button>
                                        <Button onClick={() => { if (confirmDeleteId !== null) { deleteMutation.mutate(confirmDeleteId); setConfirmDeleteId(null); } }}>{t('common.confirm')}</Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
