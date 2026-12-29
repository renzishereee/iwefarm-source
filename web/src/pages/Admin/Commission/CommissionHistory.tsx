import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';
import { Search, DollarSign, TrendingUp, Users, Calendar, Download, Filter } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DateRange } from 'react-day-picker';
import { commissionApi } from '@/lib/api';
import { formatPoint } from '@/utils/utils';

type CommissionLog = {
    id: number;
    order_id?: number;
    from_user_id: number;
    to_user_id: number;
    level: number;
    amount: number;
    calculated_meta?: {
        type: string;
        percent?: number;
        order_amount?: number;
        total_commission?: number;
        user_rank?: number;
        vip_percent?: number;
        count_in_level?: number;
    };
    created_at: string;
    fromUser?: {
        id: number;
        full_name: string;
        email: string;
        phone?: string;
        avatar_url?: string;
    };
    toUser?: {
        id: number;
        full_name: string;
        email: string;
        phone?: string;
        avatar_url?: string;
    };
    Order?: {
        id: number;
        total_amount: number;
        status: string;
        created_at: string;
    };
};

type CommissionStats = {
    total_transactions: number;
    total_amount: number;
    avg_amount: number;
};

export default function CommissionHistory() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [level, setLevel] = useState<string>('all');
    const [dateRange, setDateRange] = useState<DateRange | undefined>();
    const [showFilters, setShowFilters] = useState(false);

    const { data: commissionData, isLoading } = useQuery({
        queryKey: ['commission-history', page, search, level, dateRange],
        queryFn: async () => {
            const params: any = {
                page: page,
                limit: 20,
            };

            if (search) {
                params.search = search;
            }
            if (level !== 'all') {
                params.level = parseInt(level);
            }
            if (dateRange?.from) {
                params.start_date = dateRange.from.toISOString().split('T')[0];
            }
            if (dateRange?.to) {
                params.end_date = dateRange.to.toISOString().split('T')[0];
            }

            return await commissionApi.getCommissionLogs(params);
        },
    });

    const { data: statsData } = useQuery({
        queryKey: ['commission-stats', dateRange],
        queryFn: async () => {
            const params: any = {};

            if (dateRange?.from) {
                params.start_date = dateRange.from.toISOString().split('T')[0];
            }
            if (dateRange?.to) {
                params.end_date = dateRange.to.toISOString().split('T')[0];
            }

            return await commissionApi.getCommissionDashboard(params);
        },
    });

    const commissions = commissionData?.data?.commission_logs || [];
    const pagination = commissionData?.data?.pagination;
    const summary = commissionData?.data?.summary;
    const stats: CommissionStats = statsData?.data?.overview || {
        total_transactions: 0,
        total_amount: 0,
        avg_amount: 0,
    };
    const topReceivers = statsData?.data?.top_receivers || [];
    const topGenerators = statsData?.data?.top_generators || [];

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN');
    };

    const exportCommissions = async () => {
        try {
            const params: any = {
                limit: 1000,
            };

            if (search) {
                params.search = search;
            }
            if (level !== 'all') {
                params.level = parseInt(level);
            }
            if (dateRange?.from) {
                params.start_date = dateRange.from.toISOString().split('T')[0];
            }
            if (dateRange?.to) {
                params.end_date = dateRange.to.toISOString().split('T')[0];
            }

            const data = await commissionApi.getCommissionLogs(params);
            const logs = data.data.commission_logs;

            const csvContent = [
                ['ID', 'Người gửi', 'Email người gửi', 'Người nhận', 'Email người nhận', 'Đơn hàng', 'Giá trị đơn hàng', 'Cấp độ', 'Số tiền hoa hồng', 'Thời gian'].join(','),
                ...logs.map((log: CommissionLog) => [
                    log.id,
                    `"${log.fromUser?.full_name || 'N/A'}"`,
                    `"${log.fromUser?.email || 'N/A'}"`,
                    `"${log.toUser?.full_name || 'N/A'}"`,
                    `"${log.toUser?.email || 'N/A'}"`,
                    `"${log.Order?.id ? `#${log.Order.id}` : 'N/A'}"`,
                    log.Order?.total_amount || 0,
                    log.level,
                    log.amount,
                    `"${formatDate(log.created_at)}"`
                ].join(','))
            ].join('\n');

            const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `commission-history-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Export error:', error);
            alert('Có lỗi xảy ra khi xuất dữ liệu');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <DollarSign className="h-8 w-8 text-green-600" />
                        Lịch sử hoa hồng
                    </h1>
                    <p className="text-muted-foreground">
                        Quản lý và theo dõi lịch sử hoa hồng của hệ thống
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setShowFilters(!showFilters)}
                        className="flex items-center gap-2"
                    >
                        <Filter className="h-4 w-4" />
                        Bộ lọc
                    </Button>
                    <Button
                        onClick={exportCommissions}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                    >
                        <Download className="h-4 w-4" />
                        Xuất CSV
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Tổng hoa hồng</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {formatCurrency(summary?.total_amount || stats.total_amount || 0)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Tổng số tiền hoa hồng đã chi trả
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Tổng giao dịch</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">
                            {stats.total_transactions?.toLocaleString('vi-VN') || 0}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Số lượng giao dịch hoa hồng
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Hoa hồng trung bình</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-purple-600">
                            {formatCurrency(stats.avg_amount || 0)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Theo giao dịch
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Top người nhận</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {topReceivers.length}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Người nhận hoa hồng hàng đầu
                        </p>
                    </CardContent>
                </Card>
            </div>

            {showFilters && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Bộ lọc tìm kiếm</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">Tìm kiếm</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Tìm theo tên, email người dùng..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-10"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-2 block">Khoảng thời gian</label>
                                <DatePickerWithRange
                                    date={dateRange}
                                    onDateChange={setDateRange}
                                    placeholder="Chọn khoảng thời gian"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2 mt-4">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setSearch('');
                                    setLevel('all');
                                    setDateRange(undefined);
                                }}
                            >
                                Xóa bộ lọc
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Lịch sử hoa hồng</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : commissions.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium">Không có dữ liệu hoa hồng</p>
                            <p className="text-sm">Thử thay đổi bộ lọc để xem kết quả khác</p>
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>ID</TableHead>
                                        <TableHead>Người gửi</TableHead>
                                        <TableHead>Người nhận</TableHead>
                                        <TableHead>Đơn hàng</TableHead>
                                        <TableHead>Số tiền</TableHead>
                                        <TableHead>Thời gian</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {commissions.map((commission: CommissionLog) => (
                                        <TableRow key={commission.id}>
                                            <TableCell className="font-mono text-sm">
                                                #{commission.id}
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">
                                                        {commission.fromUser?.full_name || 'N/A'}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {commission.fromUser?.email}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">
                                                        {commission.toUser?.full_name || 'N/A'}
                                                    </div>
                                                    <div className="text-sm text-muted-foreground">
                                                        {commission.toUser?.email}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {commission.Order ? (
                                                    <div>
                                                        <div className="font-mono text-sm">
                                                            #{commission.Order.id}
                                                        </div>
                                                        <div className="text-sm text-muted-foreground">
                                                            {formatCurrency(commission.Order.total_amount)}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">-</span>
                                                )}
                                            </TableCell>
                                            
                                            <TableCell>
                                                <div className="font-bold text-green-600">
                                                    {formatPoint(commission.amount)}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {formatDate(commission.created_at)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            {pagination && pagination.totalPages > 1 && (
                                <div className="flex items-center justify-between mt-6">
                                    <div className="text-sm text-muted-foreground">
                                        Hiển thị {((page - 1) * pagination.itemsPerPage) + 1} - {Math.min(page * pagination.itemsPerPage, pagination.totalItems)}
                                        trong tổng số {pagination.totalItems} kết quả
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
