import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productFeeApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, Plus, Edit, Trash2, Eye, Calendar, DollarSign, ChevronLeft, ChevronRight } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { ProductFeeOption, ProductFeeOptionsResponse, ApiResponse } from '@/types/api';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { useDebounce } from '@/hooks/use-debounce';
import { useToast } from '@/hooks/use-toast';
import ProductFeeAction from './ProductFeeAction';

export default function ProductFeePage() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [search, setSearch] = useState('');
    const [selectedFee, setSelectedFee] = useState<ProductFeeOption | null>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isActionOpen, setIsActionOpen] = useState(false);
    const [editingFee, setEditingFee] = useState<ProductFeeOption | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

    const [ageFilter, setAgeFilter] = useState<string>('');
    const [feeTypeFilter, setFeeTypeFilter] = useState<'care' | 'insurance' | ''>('');
    const [activeType, setActiveType] = useState<'care' | 'insurance'>('care');
    const [isActiveFilter, setIsActiveFilter] = useState<boolean | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    const debouncedSearch = useDebounce(search, 500);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, ageFilter, feeTypeFilter, isActiveFilter]);

    useEffect(() => {
        setFeeTypeFilter(activeType);
        setCurrentPage(1);
    }, [activeType]);

    const { data: productFeesData, isLoading, error } = useQuery({
        queryKey: ['product-fees', debouncedSearch, feeTypeFilter, isActiveFilter, currentPage],
        queryFn: async (): Promise<any> => {
            try {
                const params: any = {
                    page: currentPage,
                    limit: 20
                };
                if (debouncedSearch) params.search = debouncedSearch;
                if (feeTypeFilter) params.fee_type = feeTypeFilter;
                if (isActiveFilter !== null) params.is_active = isActiveFilter;

                const response = await productFeeApi.getAll(params);

                if (response?.data?.fee_options_by_age) {
                    return {
                        fee_options_by_age: response.data.fee_options_by_age,
                        pagination: response.data.pagination || {
                            currentPage: 1,
                            totalPages: 1,
                            totalItems: 13,
                            itemsPerPage: 20
                        }
                    };
                } else if (response?.data && Array.isArray(response.data)) {
                    return {
                        fee_options: response.data,
                        pagination: response.pagination || {
                            currentPage: 1,
                            totalPages: 1,
                            totalItems: response.data.length,
                            itemsPerPage: response.data.length
                        }
                    };
                } else if (response?.data?.fee_options) {
                    return response.data;
                } else {
                    console.warn('Unexpected API response structure:', response);
                    return {
                        fee_options: [],
                        pagination: {
                            currentPage: 1,
                            totalPages: 0,
                            totalItems: 0,
                            itemsPerPage: 20
                        }
                    };
                }
            } catch (error) {
                console.error('Error fetching product fees:', error);
                return {
                    fee_options: [],
                    pagination: {
                        currentPage: 1,
                        totalPages: 0,
                        totalItems: 0,
                        itemsPerPage: 20
                    }
                };
            }
        },
        retry: 1,
        retryDelay: 1000,
        staleTime: 30000,
    });

    const productFees = productFeesData?.fee_options || [];
    const pagination = productFeesData?.pagination;

    const groupedFeesByAge: Record<string, ProductFeeOption[]> = React.useMemo(() => {
        if (productFeesData?.fee_options_by_age) {
            return productFeesData.fee_options_by_age as Record<string, ProductFeeOption[]>;
        }
        const map: Record<string, ProductFeeOption[]> = {};
        for (const fee of productFees) {
            const key = String(fee.age);
            if (!map[key]) map[key] = [];
            map[key].push(fee);
        }
        return map;
    }, [productFeesData, productFees]);

    const ages = Object.keys(groupedFeesByAge).sort((a, b) => Number(a) - Number(b));
    const [activeAge, setActiveAge] = useState<string | null>(() => {
        const agesWithCare = ages.filter(age => (groupedFeesByAge[age] || []).some(f => f.fee_type === 'care'));
        return agesWithCare.length ? agesWithCare[0] : (ages.length ? ages[0] : null);
    });

    useEffect(() => {
        if (!activeAge && ages.length) setActiveAge(ages[0]);
        if (activeAge && !ages.includes(activeAge)) setActiveAge(ages.length ? ages[0] : null);
    }, [ages, activeAge]);

    const agesForType = React.useMemo(() => {
        return ages.filter(age => (groupedFeesByAge[age] || []).some(f => f.fee_type === activeType));
    }, [ages, groupedFeesByAge, activeType]);

    useEffect(() => {
        if (agesForType.length) {
            if (!activeAge || !agesForType.includes(activeAge)) setActiveAge(agesForType[0]);
        } else {
            setActiveAge(null);
        }
    }, [activeType, agesForType]);

    const feesToShow: ProductFeeOption[] = React.useMemo(() => {
        if (!activeAge) return [];
        return (groupedFeesByAge[activeAge] || []).filter(f => f.fee_type === activeType);
    }, [groupedFeesByAge, activeAge, activeType]);

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => await productFeeApi.delete(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['product-fees'] });
            queryClient.refetchQueries({ queryKey: ['product-fees'] });

            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.productFees.deleteSuccess') });
            setConfirmDeleteId(null);
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t('admin.productFees.deleteError');
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const toggleStatusMutation = useMutation({
        mutationFn: async ({ id, value }: { id: number; value: boolean }) => {
            return await productFeeApi.update(id, { is_active: value });
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['product-fees'] });
            const msg = res?.data?.message || res?.message || 'Đã cập nhật trạng thái thành công';
            toast({ title: msg });
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái';
            toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
        },
    });

    const handleActionSuccess = () => {
        queryClient.invalidateQueries({ queryKey: ['product-fees'] });
        setCurrentPage(1);
    };

    const formatDate = (dateString: string) => {
        return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: vi });
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN').format(price);
    };

    const getInsurancePercent = (fee: ProductFeeOption | null | undefined) => {
        if (!fee) return null;
        const raw = fee.price_percent ?? fee.configured_price_percent ?? fee.calculation_percent;
        if (raw === null || raw === undefined || raw === '') return null;
        const parsed = Number(raw);
        return Number.isFinite(parsed) ? parsed : null;
    };

    const renderFeeValue = (fee: ProductFeeOption) => {
        if (fee.fee_type === 'insurance') {
            const percent = getInsurancePercent(fee);
            if (percent !== null) return `${percent.toLocaleString('vi-VN')}%`;
        }
        return `${formatPrice(fee.price)} VND`;
    };

    const getAgeText = (age: number) => {
        return `${age} năm`;
    };

    const handleEdit = (fee: ProductFeeOption) => {
        setEditingFee(fee);
        setIsActionOpen(true);
    };

    const handleCreate = () => {
        setEditingFee(null);
        setIsActionOpen(true);
    };

    return (
        <div className="space-y-6">
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                        <DialogTitle className="text-lg md:text-xl">{t('admin.productFees.detailTitle')}</DialogTitle>
                    </DialogHeader>
                    <div className="px-2 md:px-4 max-h-[70vh] overflow-auto space-y-4">
                        {selectedFee ? (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.age')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <div className="text-xl font-bold text-primary">
                                                {getAgeText(selectedFee.age)}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.feeType')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <Badge variant={selectedFee.fee_type === 'care' ? 'default' : 'secondary'}>
                                                {selectedFee.fee_type === 'care' ? 'Phí chăm sóc' : 'Phí đảm bảo'}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.years')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <div className="text-xl font-bold">
                                                {selectedFee.years} năm
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.price')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <DollarSign className="h-5 w-5 text-green-600" />
                                                <span className="text-lg font-semibold text-green-600">
                                                    {renderFeeValue(selectedFee)}
                                                </span>
                                            </div>
                                            {selectedFee.fee_type === 'insurance' && (
                                                <div className="mt-2 text-xs text-muted-foreground">
                                                    Tính theo giá trị cây tại thời điểm thanh toán/gia hạn.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.discount')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <div className="text-lg font-semibold text-blue-600">
                                                {selectedFee.discount_percent}%
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.status')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <Badge variant={selectedFee.is_active ? 'default' : 'destructive'}>
                                                {selectedFee.is_active ? 'Hoạt động' : 'Không hoạt động'}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-base md:text-lg font-semibold mb-2">{t('admin.productFees.table.createdAt')}</h3>
                                        <div className="p-3 border rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                                <span className="text-sm md:text-base">
                                                    {formatDate(selectedFee.created_at)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div>{t('admin.productFees.noSelected')}</div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
                        {t('admin.productFees.title')}
                    </h1>
                    <p className="text-sm md:text-base text-muted-foreground">
                        {t('admin.productFees.description')}
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Button onClick={handleCreate} className="bg-gradient-primary">
                        <Plus className="mr-2 h-4 w-4" />
                        {t('admin.productFees.add')}
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.productFees.filters.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('admin.productFees.filters.searchPlaceholder')}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={isActiveFilter === null ? '' : isActiveFilter.toString()}
                            onChange={(e) => setIsActiveFilter(e.target.value === '' ? null : e.target.value === 'true')}
                        >
                            <option value="">{t('admin.productFees.filters.allStatuses')}</option>
                            <option value="true">{t('admin.productFees.filters.active')}</option>
                            <option value="false">{t('admin.productFees.filters.inactive')}</option>
                        </select>
                    </div>
                </CardContent>
            </Card>

            <div className="mt-4 flex justify-center">
                <Tabs value={activeType} onValueChange={(v: 'care' | 'insurance') => setActiveType(v)}>
                    <TabsList className="w-full max-w-sm mx-auto">
                        <div className="grid grid-cols-2 w-full">
                            <TabsTrigger value="care">{t('admin.productFees.filters.careFee')}</TabsTrigger>
                            <TabsTrigger value="insurance">{t('admin.productFees.filters.insuranceFee')}</TabsTrigger>
                        </div>
                    </TabsList>
                </Tabs>
            </div>

            {agesForType.length > 0 && (
                <div className="mt-4 flex justify-center">
                    <Tabs value={activeAge || ''} onValueChange={(v: string) => setActiveAge(v)}>
                        <TabsList className="flex flex-wrap justify-center gap-2">
                            {agesForType.map(age => (
                                <TabsTrigger key={age} value={age} className="flex-shrink-0">{`${age} năm`}</TabsTrigger>
                            ))}
                        </TabsList>
                    </Tabs>
                </div>
            )}

            <Card>
                <CardHeader>
                    <div className="flex flex-col space-y-2 md:space-y-0 md:flex-row md:items-center md:justify-between">
                        <CardTitle className="text-lg md:text-xl">{t('admin.productFees.listTitle')}</CardTitle>
                        <CardDescription className="text-sm">
                            {t('admin.productFees.showingResults', {
                                count: feesToShow.length,
                                total: pagination?.totalItems || feesToShow.length,
                            })}
                        </CardDescription>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : error ? (
                        <div className="text-center py-8 text-red-600">
                            <p>Không thể tải danh sách phí sản phẩm</p>
                            <p className="text-sm text-muted-foreground mt-2">
                                {error instanceof Error ? error.message : 'Đã có lỗi xảy ra'}
                            </p>
                        </div>
                    ) : feesToShow.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            {t('admin.productFees.noFees')}
                        </div>
                    ) : (
                        <>
                            <div className="hidden md:block rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t('admin.productFees.table.age')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.feeType')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.years')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.price')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.discount')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.status')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.createdAt')}</TableHead>
                                            <TableHead>{t('admin.productFees.table.actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {feesToShow.map((fee: ProductFeeOption) => (
                                            <TableRow key={fee.id}>
                                                <TableCell>
                                                    <div className="font-medium">
                                                        {getAgeText(fee.age)}
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <Badge variant={fee.fee_type === 'care' ? 'default' : 'secondary'}>
                                                        {fee.fee_type === 'care' ? 'Chăm sóc' : 'Đảm bảo'}
                                                    </Badge>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="text-sm font-semibold">
                                                        {fee.years} năm
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="text-sm font-semibold text-green-600">
                                                        {renderFeeValue(fee)}
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="text-sm">
                                                        {Number(fee.discount_percent) > 0 ? (
                                                            <span className="text-blue-600 font-medium">
                                                                -{fee.discount_percent}%
                                                            </span>
                                                        ) : (
                                                            <span className="text-muted-foreground">-</span>
                                                        )}
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex items-center space-x-2">
                                                        <Switch
                                                            checked={Boolean(fee.is_active)}
                                                            onCheckedChange={(val) => toggleStatusMutation.mutate({ id: fee.id, value: !!val })}
                                                            disabled={toggleStatusMutation.isPending}
                                                        />
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="text-sm text-muted-foreground">
                                                        {formatDate(fee.created_at)}
                                                    </div>
                                                </TableCell>

                                                <TableCell>
                                                    <div className="flex items-center space-x-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedFee(fee);
                                                                setIsDetailsOpen(true);
                                                            }}
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleEdit(fee)}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setConfirmDeleteId(fee.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="md:hidden space-y-4">
                                {feesToShow.map((fee: ProductFeeOption) => (
                                    <Card key={fee.id} className="shadow-sm">
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between mb-3">
                                                <div>
                                                    <h3 className="font-semibold text-base">
                                                        {getAgeText(fee.age)} - {fee.fee_type === 'care' ? 'Chăm sóc' : 'Đảm bảo'}
                                                    </h3>
                                                    <div className="text-xs text-muted-foreground mt-1">
                                                        {fee.years} năm • {formatDate(fee.created_at)}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-xs text-muted-foreground mb-1">Giá</div>
                                                    <div className="text-lg font-bold text-primary">
                                                        {fee.fee_type === 'insurance'
                                                            ? `${getInsurancePercent(fee)?.toLocaleString('vi-VN') ?? 0}%`
                                                            : formatPrice(fee.price)}
                                                    </div>
                                                    {Number(fee.discount_percent) > 0 && (
                                                        <div className="text-xs text-blue-600">
                                                            -{fee.discount_percent}% giảm
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center space-x-2">
                                                    <Switch
                                                        checked={Boolean(fee.is_active)}
                                                        onCheckedChange={(val) => toggleStatusMutation.mutate({ id: fee.id, value: !!val })}
                                                        disabled={toggleStatusMutation.isPending}
                                                    />
                                                    <Badge variant={fee.is_active ? 'default' : 'destructive'}>
                                                        {fee.is_active ? 'Hoạt động' : 'Không hoạt động'}
                                                    </Badge>
                                                </div>
                                            </div>

                                            <div className="flex justify-end items-center pt-3 border-t">
                                                <div className="flex items-center space-x-1">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setSelectedFee(fee);
                                                            setIsDetailsOpen(true);
                                                        }}
                                                        className="text-xs"
                                                    >
                                                        <Eye className="h-3 w-3 mr-1" />
                                                        Xem
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEdit(fee)}
                                                        className="text-xs"
                                                    >
                                                        <Edit className="h-3 w-3 mr-1" />
                                                        Sửa
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => setConfirmDeleteId(fee.id)}
                                                        className="text-xs text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </>
                    )}

                    {pagination && pagination.totalPages > 1 && (
                        <div className="flex items-center justify-between px-2 py-4 border-t">
                            <div className="flex-1 text-sm text-muted-foreground">
                                Hiển thị {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} đến {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} của {pagination.totalItems} kết quả
                            </div>
                            <div className="flex items-center space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                                    disabled={pagination.currentPage <= 1}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    Trước
                                </Button>

                                <div className="flex items-center space-x-1">
                                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                                        const pageNum = Math.max(1, Math.min(pagination.totalPages - 4, pagination.currentPage - 2)) + i;
                                        if (pageNum > pagination.totalPages) return null;
                                        return (
                                            <Button
                                                key={pageNum}
                                                variant={pageNum === pagination.currentPage ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setCurrentPage(pageNum)}
                                                className="w-8 h-8 p-0"
                                            >
                                                {pageNum}
                                            </Button>
                                        );
                                    })}
                                </div>

                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setCurrentPage(prev => Math.min(pagination.totalPages, prev + 1))}
                                    disabled={pagination.currentPage >= pagination.totalPages}
                                >
                                    Tiếp
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <ProductFeeAction
                open={isActionOpen}
                onOpenChange={setIsActionOpen}
                editing={editingFee}
                onSaved={() => {
                    handleActionSuccess();
                    setEditingFee(null);
                }}
            />

            {confirmDeleteId !== null && (
                <div>
                    <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
                    <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                            <h3 className="text-lg font-semibold">{t('admin.productFees.deleteConfirm.title')}</h3>
                            <p className="text-sm text-muted-foreground mt-2">{t('admin.productFees.deleteConfirm.message')}</p>
                            <div className="flex justify-end space-x-2 mt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setConfirmDeleteId(null)}
                                >
                                    {t('admin.productFees.deleteConfirm.cancel')}
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={() => {
                                        if (confirmDeleteId !== null) {
                                            deleteMutation.mutate(confirmDeleteId);
                                        }
                                    }}
                                    disabled={deleteMutation.isPending}
                                >
                                    {t('admin.productFees.deleteConfirm.confirm')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
