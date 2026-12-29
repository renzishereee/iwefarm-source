import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productServiceApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Calendar, Clock, CheckCircle, Eye } from 'lucide-react';
import ServiceAction from './ServiceAction';

export default function ServicePage() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [limit] = useState(20);
    const [selectedService, setSelectedService] = useState<any>(null);
    const [isActionOpen, setIsActionOpen] = useState(false);

    useEffect(() => {
        setCurrentPage(1);
    }, [search]);

    const { data, isLoading, error } = useQuery<{ services: any[]; pagination: any }, Error>({
        queryKey: ['admin-services', currentPage, limit, search],
        queryFn: async () => {
            const params: any = { page: currentPage, limit };
            if (search) params.search = search;
            const res = await productServiceApi.getAll(params);
            if (res?.data?.services) return res.data;
            return { services: [], pagination: { currentPage: 1, totalPages: 0, totalItems: 0, itemsPerPage: limit } };
        },
        staleTime: 30000,
    });

    const services = (data as any)?.services || [];
    const pagination = (data as any)?.pagination;

    const checkExpiringMutation = useMutation({
        mutationFn: async () => await productServiceApi.checkExpiring(),
        onSuccess: (res: any) => {
            toast({ title: res?.message || 'Checked expiring services' });
            queryClient.invalidateQueries({ queryKey: ['admin-services'] });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Error';
            toast({ title: msg, variant: 'destructive' });
        }
    });

    const openService = (service: any) => {
        setSelectedService(service);
        setIsActionOpen(true);
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">{t('admin.service.title', 'Product Services')}</h1>
                    <p className="text-sm text-muted-foreground">{t('admin.service.description', 'Manage product services')}</p>
                </div>

                <div className="flex items-center gap-2">
                    <Button onClick={() => checkExpiringMutation.mutate()} className="bg-gradient-primary">
                        <CheckCircle className="mr-2 h-4 w-4" />{t('admin.service.checkExpiring', 'Check expiring')}
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Search className="h-4 w-4 text-muted-foreground" />
                        <Input placeholder={t('admin.service.searchPlaceholder', 'Search services...')} value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>
                </CardHeader>

                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                        </div>
                    ) : services.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8">{t('admin.service.noServices', 'No services')}</div>
                    ) : (
                        <div className="overflow-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>{t('admin.service.table.id', 'ID')}</TableHead>
                                        <TableHead>{t('admin.service.table.product', 'Product')}</TableHead>
                                        <TableHead>{t('admin.service.table.user', 'User')}</TableHead>
                                        <TableHead>{t('admin.service.table.type', 'Type')}</TableHead>
                                        <TableHead>{t('admin.service.table.status', 'Status')}</TableHead>
                                        <TableHead>{t('admin.service.table.startDate')}</TableHead>
                                        <TableHead>{t('admin.service.table.endDate')}</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {services.map((s: any) => (
                                        <TableRow key={s.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => openService(s)}>
                                            <TableCell>{s.id}</TableCell>
                                            <TableCell>{s.Product?.name || '-'}</TableCell>
                                            <TableCell>{s.User?.full_name || s.user?.email || '-'}</TableCell>
                                            <TableCell>
                                                {String(t(`admin.service.serviceType.${s.service_type}`, s.service_type))}
                                            </TableCell>
                                            <TableCell>
                                                {String(t(`admin.service.status.${s.status}`, s.status))}
                                            </TableCell>
                                            <TableCell>{s.start_date ? new Date(s.start_date).toLocaleDateString('vi-VN') : '-'}</TableCell>
                                            <TableCell>{s.end_date ? new Date(s.end_date).toLocaleDateString('vi-VN') : '-'}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}

                    {pagination && pagination.totalPages > 1 && (
                        <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={currentPage}
                totalPages={pagination.totalPages}
                onPageChange={setCurrentPage}
                size="sm"
              />
            </div>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isActionOpen} onOpenChange={setIsActionOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle>{t('admin.service.detailTitle', 'Service detail')}</DialogTitle>
                    </DialogHeader>
                    <div className="max-h-[70vh] overflow-auto px-2 md:px-4">
                        {selectedService && <ServiceAction service={selectedService} onClose={() => setIsActionOpen(false)} />}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
