import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { productsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, ArrowRight, Calendar, Package, Eye } from 'lucide-react';
import { TransferHistoryResponse, TransferHistoryItem } from '@/types/api';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { useDebounce } from '@/hooks/use-debounce';

export default function TransferPlantHistoryPage() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [selectedTransfer, setSelectedTransfer] = useState<TransferHistoryItem | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const debouncedSearch = useDebounce(search, 500);

    useEffect(() => {
        setPage(1);
    }, [debouncedSearch]);

    const { data: transferHistoryData, isLoading } = useQuery({
        queryKey: ['transfer-plant-history', page, debouncedSearch],
        queryFn: async (): Promise<TransferHistoryResponse> => {
            const params: any = { page, limit: 20 };
            if (debouncedSearch) params.search = debouncedSearch;
            const response = await productsApi.getProductTransferHistoryAdmin(params);
            return response.data;
        },
    });

    const transferHistory = transferHistoryData?.history || [];
    const pagination = transferHistoryData?.pagination;

    const getProductTypeLabel = (type: string) => {
        const typeMap: Record<string, string> = {
            garden_plant: t('admin.transferPlantHistory.productTypes.garden_plant'),
            buy_home_plant: t('admin.transferPlantHistory.productTypes.buy_home_plant'),
            processed_ginseng: t('admin.transferPlantHistory.productTypes.processed_ginseng'),
        };
        return typeMap[type] || type;
    };

    const formatDate = (dateString: string) => {
        return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: vi });
    };

    const getFirstImage = (images: string[] | null | undefined) => {
        if (!images || !Array.isArray(images) || images.length === 0) return null;
        return images[0];
    };

    return (
        <div className="space-y-6">
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle className="text-lg md:text-xl">{t('admin.transferPlantHistory.detailTitle')}</DialogTitle>
                    </DialogHeader>
                    <div className="px-2 md:px-4 max-h-[70vh] overflow-auto space-y-4">
                        {selectedTransfer ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.transferPlantHistory.table.product')}</h3>
                                        <div className="flex items-center gap-3 p-3 border rounded-lg">
                                            <div className="relative h-12 w-12 md:h-16 md:w-16 rounded-md overflow-hidden bg-muted flex-shrink-0">
                                                {getFirstImage(selectedTransfer.Product.images) ? (
                                                    <img
                                                        src={getFirstImage(selectedTransfer.Product.images)!}
                                                        alt={selectedTransfer.Product.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex items-center justify-center h-full w-full">
                                                        <Package className="h-6 w-6 md:h-8 md:w-8 text-muted-foreground" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium text-sm md:text-base line-clamp-2" title={selectedTransfer.Product.name}>
                                                    {selectedTransfer.Product.name}
                                                </div>
                                                <Badge variant="secondary" className="text-xs mt-1">
                                                    {getProductTypeLabel(selectedTransfer.Product.type)}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.transferPlantHistory.table.transferredAt')}</h3>
                                        <div className="flex items-center gap-2 p-3 border rounded-lg">
                                            <Calendar className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground flex-shrink-0" />
                                            <span className="text-sm md:text-base">{formatDate(selectedTransfer.transferred_at)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.transferPlantHistory.table.fromUser')}</h3>
                                        <div className="flex items-center gap-3 p-3 border rounded-lg">
                                            <Avatar className="h-10 w-10 md:h-12 md:w-12 flex-shrink-0">
                                                <AvatarImage src="" alt={selectedTransfer.fromUser.full_name} />
                                                <AvatarFallback className="text-sm md:text-base">
                                                    {selectedTransfer.fromUser.full_name.charAt(0).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium text-sm md:text-base truncate" title={selectedTransfer.fromUser.full_name}>
                                                    {selectedTransfer.fromUser.full_name}
                                                </div>
                                                <div className="text-xs md:text-sm text-muted-foreground truncate" title={selectedTransfer.fromUser.email || '-'}>
                                                    {selectedTransfer.fromUser.email || '-'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.transferPlantHistory.table.toUser')}</h3>
                                        <div className="flex items-center gap-3 p-3 border rounded-lg">
                                            <Avatar className="h-10 w-10 md:h-12 md:w-12 flex-shrink-0">
                                                <AvatarImage src="" alt={selectedTransfer.toUser.full_name} />
                                                <AvatarFallback className="text-sm md:text-base">
                                                    {selectedTransfer.toUser.full_name.charAt(0).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium text-sm md:text-base truncate" title={selectedTransfer.toUser.full_name}>
                                                    {selectedTransfer.toUser.full_name}
                                                </div>
                                                <div className="text-xs md:text-sm text-muted-foreground truncate" title={selectedTransfer.toUser.email || '-'}>
                                                    {selectedTransfer.toUser.email || '-'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div>{t('admin.transferPlantHistory.noSelected')}</div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                        {t('admin.transferPlantHistory.title')}
                    </h1>
                    <p className="text-sm md:text-base text-muted-foreground">
                        {t('admin.transferPlantHistory.description')}
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.transferPlantHistory.filters.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('admin.transferPlantHistory.filters.searchPlaceholder')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex flex-col space-y-2 md:space-y-0 md:flex-row md:items-center md:justify-between">
                        <CardTitle className="text-lg md:text-xl">{t('admin.transferPlantHistory.listTitle')}</CardTitle>
                        {pagination && (
                            <CardDescription className="text-sm">
                                {t('admin.transferPlantHistory.showingResults', {
                                    count: transferHistory.length,
                                    total: pagination.totalItems,
                                })}
                            </CardDescription>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : transferHistory.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('admin.transferPlantHistory.noHistory')}
                        </div>
                    ) : (
                        <>
                            <div className="hidden md:block rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t('admin.transferPlantHistory.table.product')}</TableHead>
                                            <TableHead>{t('admin.transferPlantHistory.table.fromUser')}</TableHead>
                                            <TableHead></TableHead>
                                            <TableHead>{t('admin.transferPlantHistory.table.toUser')}</TableHead>
                                            <TableHead>{t('admin.transferPlantHistory.table.transferredAt')}</TableHead>
                                            <TableHead>{t('admin.transferPlantHistory.table.actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {transferHistory.map((item: TransferHistoryItem) => (
                                            <TableRow key={item.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                                                            {getFirstImage(item.Product.images) ? (
                                                                <img
                                                                    src={getFirstImage(item.Product.images)!}
                                                                    alt={item.Product.name}
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <div className="flex items-center justify-center h-full w-full">
                                                                    <Package className="h-6 w-6 text-muted-foreground" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            <div className="font-medium" title={item.Product.name}>
                                                                {item.Product.name.length > 30
                                                                    ? item.Product.name.slice(0, 30) + '...'
                                                                    : item.Product.name}
                                                            </div>
                                                            <Badge variant="secondary" className="text-xs">
                                                                {getProductTypeLabel(item.Product.type)}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-8 w-8">
                                                            <AvatarImage src="" alt={item.fromUser.full_name} />
                                                            <AvatarFallback className="text-xs">
                                                                {item.fromUser.full_name.charAt(0).toUpperCase()}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <div className="font-medium text-sm">
                                                                {item.fromUser.full_name.length > 15
                                                                    ? item.fromUser.full_name.slice(0, 15) + '...'
                                                                    : item.fromUser.full_name}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground">
                                                                {item.fromUser.email
                                                                    ? item.fromUser.email.length > 20
                                                                        ? item.fromUser.email.slice(0, 20) + '...'
                                                                        : item.fromUser.email
                                                                    : '-'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-8 w-8">
                                                            <AvatarImage src="" alt={item.toUser.full_name} />
                                                            <AvatarFallback className="text-xs">
                                                                {item.toUser.full_name.charAt(0).toUpperCase()}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <div className="font-medium text-sm">
                                                                {item.toUser.full_name.length > 15
                                                                    ? item.toUser.full_name.slice(0, 15) + '...'
                                                                    : item.toUser.full_name}
                                                            </div>
                                                            <div className="text-xs text-muted-foreground">
                                                                {item.toUser.email
                                                                    ? item.toUser.email.length > 20
                                                                        ? item.toUser.email.slice(0, 20) + '...'
                                                                        : item.toUser.email
                                                                    : '-'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm">{formatDate(item.transferred_at)}</span>
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedTransfer(item);
                                                            setIsDetailsOpen(true);
                                                        }}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="md:hidden space-y-4">
                                {transferHistory.map((item: TransferHistoryItem) => (
                                    <Card key={item.id} className="shadow-sm">
                                        <CardContent className="p-4">
                                            <div className="flex items-start gap-3 mb-4">
                                                <div className="relative h-16 w-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                                                    {getFirstImage(item.Product.images) ? (
                                                        <img
                                                            src={getFirstImage(item.Product.images)!}
                                                            alt={item.Product.name}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex items-center justify-center h-full w-full">
                                                            <Package className="h-8 w-8 text-muted-foreground" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-sm leading-tight mb-1" title={item.Product.name}>
                                                        {item.Product.name}
                                                    </h3>
                                                    <Badge variant="secondary" className="text-xs mb-2">
                                                        {getProductTypeLabel(item.Product.type)}
                                                    </Badge>
                                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        <Calendar className="h-3 w-3" />
                                                        <span>{formatDate(item.transferred_at)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <Avatar className="h-8 w-8 flex-shrink-0">
                                                        <AvatarImage src="" alt={item.fromUser.full_name} />
                                                        <AvatarFallback className="text-xs">
                                                            {item.fromUser.full_name.charAt(0).toUpperCase()}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="font-medium text-xs truncate" title={item.fromUser.full_name}>
                                                            {item.fromUser.full_name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground truncate" title={item.fromUser.email}>
                                                            {item.fromUser.email}
                                                        </div>
                                                    </div>
                                                </div>

                                                <ArrowRight className="h-4 w-4 text-muted-foreground mx-2 flex-shrink-0" />

                                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                                    <Avatar className="h-8 w-8 flex-shrink-0">
                                                        <AvatarImage src="" alt={item.toUser.full_name} />
                                                        <AvatarFallback className="text-xs">
                                                            {item.toUser.full_name.charAt(0).toUpperCase()}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="font-medium text-xs truncate" title={item.toUser.full_name}>
                                                            {item.toUser.full_name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground truncate" title={item.toUser.email || '-'}>
                                                            {item.toUser.email || '-'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex justify-end pt-2 border-t">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        setSelectedTransfer(item);
                                                        setIsDetailsOpen(true);
                                                    }}
                                                    className="text-xs"
                                                >
                                                    <Eye className="h-3 w-3 mr-1" />
                                                    {t('admin.transferPlantHistory.viewDetails')}
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {pagination && pagination.totalPages > 1 && (
                                <div className="flex flex-col space-y-3 md:space-y-0 md:flex-row md:items-center md:justify-between py-4 border-t">
                                    <div className="text-sm text-muted-foreground text-center md:text-left">
                                        {t('common.pagination.pageOf', {
                                            current: pagination.currentPage,
                                            total: pagination.totalPages
                                        })}
                                    </div>
                                    <div className="flex justify-center mt-4">
                                      <SmartPagination
                                        currentPage={page}
                                        totalPages={pagination.totalPages}
                                        onPageChange={setPage}
                                        size="sm"
                                      />
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
