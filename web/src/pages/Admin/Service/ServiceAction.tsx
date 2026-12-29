import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { productServiceApi } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

export default function ServiceAction({ service, onClose }: { service: any; onClose: () => void }) {
    const { t } = useTranslation();
    const { toast } = useToast();

    const { data: historyData, isLoading } = useQuery({
        queryKey: ['service-history', service.id],
        queryFn: async () => {
            const res = await productServiceApi.getHistory(service.id);
            return res?.data || [];
        },
        enabled: !!service?.id
    });

    const history = historyData || [];

    const formatDate = (d: string) => format(new Date(d), 'dd/MM/yyyy HH:mm', { locale: vi });

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold">{t('admin.service.detailTitle', 'Service detail')} #{service.id}</h3>
                    <div className="text-sm text-muted-foreground">{t('admin.service.table.product', 'Product')}: {service.product?.name}</div>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" onClick={onClose}>{t('common.close')}</Button>
                </div>
            </div>

            <Card>
                <Card className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <div className="text-xs text-muted-foreground">{t('admin.service.table.type')}</div>
                            <div className="font-semibold">{String(t(`admin.service.serviceType.${service.service_type}`, service.service_type))}</div>
                        </div>

                        <div>
                            <div className="text-xs text-muted-foreground">{t('admin.service.table.status')}</div>
                            <div className="font-semibold">{String(t(`admin.service.status.${service.status}`, service.status))}</div>
                        </div>

                        <div>
                            <div className="text-xs text-muted-foreground">{t('admin.service.table.endDate')}</div>
                            <div className="font-semibold">{service.end_date ? formatDate(service.end_date) : '-'}</div>
                        </div>
                    </div>
                </Card>
            </Card>

            <div>
                <h4 className="font-semibold">{t('admin.service.historyTitle')}</h4>
                {isLoading ? (
                    <div className="py-4 text-center">{t('common.loading')}</div>
                ) : history.length === 0 ? (
                    <div className="py-4 text-muted-foreground">{t('admin.service.noHistory', 'Chưa có lịch sử')}</div>
                ) : (
                    <div className="overflow-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('admin.service.history.time', 'Thời gian')}</TableHead>
                                    <TableHead>{t('admin.service.history.action', 'Hành động')}</TableHead>
                                    <TableHead>{t('admin.service.history.note', 'Ghi chú')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.map((h: any) => (
                                    <TableRow key={h.id}>
                                        <TableCell>{formatDate(h.created_at)}</TableCell>
                                        <TableCell>{h.action}</TableCell>
                                        <TableCell>{h.note || '-'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </div>
        </div>
    );
}
