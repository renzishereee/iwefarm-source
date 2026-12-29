import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi, documentsApi } from '@/lib/api';
import { formatDateTime } from '@/utils/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { X, ChevronLeft, ChevronRight, Loader2, Check, XCircle, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

enum DocumentStatus {
    Approved = 'approved',
    Rejected = 'rejected',
    Pending = 'pending',
}

type Props = {
    userId: number;
    onClose: () => void;
};

export default function UserDetailDialog({ userId, onClose }: Props) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('overview');
    const [currentPages, setCurrentPages] = useState({
        transactions: 1,
        orders: 1,
        product_services: 1,
        commission_logs: 1,
        product_transfers: 1,
        user_sales: 1,
        products: 1
    });

    const { data: detailData, isLoading, error } = useQuery({
        queryKey: ['users', 'detail', userId, currentPages],
        queryFn: async () => {
            const params = {
                transaction_page: currentPages.transactions,
                order_page: currentPages.orders,
                product_service_page: currentPages.product_services,
                commission_log_page: currentPages.commission_logs,
                product_transfer_page: currentPages.product_transfers,
                user_sale_page: currentPages.user_sales,
                product_page: currentPages.products,
            };
            return await usersApi.getUserDetail(userId, params);
        },
        enabled: userId > 0,
    });

    const approveMutation = useMutation({
        mutationFn: (documentId: number) => documentsApi.approveDocument(documentId),
        onSuccess: () => {
            toast({
                title: 'Thành công',
                description: 'Chứng thực đã được phê duyệt',
            });
            queryClient.invalidateQueries({ queryKey: ['users', 'detail', userId] });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || 'Lỗi phê duyệt chứng thực';
            toast({
                title: 'Lỗi',
                description: msg,
                variant: 'destructive',
            });
        },
    });

    const rejectMutation = useMutation({
        mutationFn: (documentId: number) => documentsApi.rejectDocument(documentId),
        onSuccess: () => {
            toast({
                title: 'Thành công',
                description: 'Chứng thực đã bị từ chối',
            });
            queryClient.invalidateQueries({ queryKey: ['users', 'detail', userId] });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || 'Lỗi từ chối chứng thực';
            toast({
                title: 'Lỗi',
                description: msg,
                variant: 'destructive',
            });
        },
    });

    const deleteDocMutation = useMutation({
        mutationFn: (documentId: number) => documentsApi.deleteDocument(documentId),
        onSuccess: () => {
            toast({
                title: 'Thành công',
                description: 'Chứng thực đã bị xóa',
            });
            queryClient.invalidateQueries({ queryKey: ['users', 'detail', userId] });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || 'Lỗi xóa chứng thực';
            toast({
                title: 'Lỗi',
                description: msg,
                variant: 'destructive',
            });
        },
    });

    const user = detailData?.data?.user || null;
    const pagination = detailData?.data?.pagination || null;

    if (isLoading) {
        return (
            <div className="fixed inset-0 bg-black/30 z-40">
                <div className="fixed inset-0 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-lg p-6">
                        <div className="flex items-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>{t('common.loading')}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (error || !user) {
        return (
            <div className="fixed inset-0 bg-black/30 z-40">
                <div className="fixed inset-0 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-lg p-6">
                        <div className="text-center">
                            <p className="text-red-600 mb-4">{t('common.errorMessage')}</p>
                            <Button onClick={onClose}>{t('common.close')}</Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const formatCurrency = (value: any) => {
        try {
            const num = Number(value);
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
        } catch (e) {
            return value;
        }
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '-';
        return formatDateTime(dateString);
    };

    const formatStatus = (status: string) => {
        const statusMap: { [key: string]: { label: string; color: string } } = {
            'active': { label: 'Hoạt động', color: 'bg-green-100 text-green-800' },
            'inactive': { label: 'Không hoạt động', color: 'bg-gray-100 text-gray-800' },
            'paid': { label: 'Đã thanh toán', color: 'bg-green-100 text-green-800' },
            'processing': { label: 'Đang xử lý', color: 'bg-yellow-100 text-yellow-800' },
            'pending': { label: 'Chờ xử lý', color: 'bg-orange-100 text-orange-800' },
            'completed': { label: 'Hoàn thành', color: 'bg-green-100 text-green-800' },
            'cancelled': { label: 'Đã hủy', color: 'bg-red-100 text-red-800' },
        };
        const statusInfo = statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
        return (
            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${statusInfo.color}`}>
                {statusInfo.label}
            </span>
        );
    };

    const handlePageChange = (section: string, newPage: number) => {
        setCurrentPages(prev => ({
            ...prev,
            [section]: newPage
        }));
    };

    const renderPagination = (section: string, paginationData: any) => {
        if (!paginationData || paginationData.totalPages <= 1) return null;

        return (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                    Trang {paginationData.currentPage} / {paginationData.totalPages}
                    ({paginationData.totalItems} mục)
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(section, paginationData.currentPage - 1)}
                        disabled={paginationData.currentPage === 1}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(section, paginationData.currentPage + 1)}
                        disabled={paginationData.currentPage === paginationData.totalPages}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        );
    };

    const productServices = user.ProductServices || user.product_services || [];
    const orders = user.Orders || user.orders || [];
    const transactions = user.Transactions || user.transactions || [];
    const commissionLogs = user.CommissionLogs || user.commission_logs || [];
    const productTransfers = user.ProductTransfers || user.product_transfers || [];
    const userSales = user.UserSales || user.user_sales || [];
    const bankings = user.Bankings || user.bankings || [];
    const documents = Array.isArray(user.Document)
        ? user.Document
        : Array.isArray(user.Documents)
            ? user.Documents
            : user.Document || user.Documents || user.document || user.documents
                ? [user.Document || user.Documents || user.document || user.documents]
                : [];
    const plant = user.Plants || user.plants || [];
    return (
        <div>
            <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
            <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-lg w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
                    <div className="flex items-start justify-between p-6 border-b">
                        <div className="flex items-center gap-4">
                            <Avatar className="h-16 w-16">
                                <AvatarImage src={user.avatar_url} />
                                <AvatarFallback className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg">
                                    {user.full_name?.charAt(0)?.toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div>
                                <h2 className="text-xl font-bold">{user.full_name}</h2>
                                <div className="text-sm text-muted-foreground">{user.email}</div>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline">ID: {user.id}</Badge>
                                    <Badge variant={user.is_active ? 'default' : 'secondary'}>
                                        {user.is_active ? 'Hoạt động' : 'Không hoạt động'}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                        <Button variant="ghost" onClick={onClose}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="flex-1 overflow-auto">
                        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
                            <div className="px-6 py-4 border-b overflow-x-auto">
                                <TabsList className="inline-flex gap-1 w-max md:grid md:w-full md:max-w-fit md:grid-cols-10">
                                    <TabsTrigger value="overview" className="whitespace-nowrap">Tổng quan</TabsTrigger>
                                    <TabsTrigger value="plants" className="whitespace-nowrap">Cây trồng</TabsTrigger>
                                    <TabsTrigger value="services" className="whitespace-nowrap">Dịch vụ</TabsTrigger>
                                    <TabsTrigger value="orders" className="whitespace-nowrap">Đơn hàng</TabsTrigger>
                                    <TabsTrigger value="transactions" className="whitespace-nowrap">Giao dịch</TabsTrigger>
                                    <TabsTrigger value="commissions" className="whitespace-nowrap">Hoa hồng</TabsTrigger>
                                    <TabsTrigger value="transfers" className="whitespace-nowrap">Chuyển nhượng</TabsTrigger>
                                    <TabsTrigger value="sales" className="whitespace-nowrap">Doanh số</TabsTrigger>
                                    <TabsTrigger value="banking" className="whitespace-nowrap">Ngân hàng</TabsTrigger>
                                    <TabsTrigger value="document" className="whitespace-nowrap">Chứng thực</TabsTrigger>
                                </TabsList>
                            </div>

                            <div className="p-6">
                                <TabsContent value="overview" className="space-y-6 mt-0">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle>Thông tin cơ bản</CardTitle>
                                                <CardDescription>Thông tin tài khoản và liên hệ</CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Họ và tên</div>
                                                        <div className="font-medium">{user.full_name}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Vai trò</div>
                                                        <Badge variant="outline">{user.role}</Badge>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Email</div>
                                                        <div className="font-medium break-words">{user.email}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Số điện thoại</div>
                                                        <div className="font-medium">{user.phone || '-'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Mã giới thiệu</div>
                                                        <div className="font-medium">{user.referral_code || '-'}</div>
                                                    </div>
                                                    <div>
                                                        <div className="text-sm text-muted-foreground">Trạng thái email</div>
                                                        <Badge variant={user.is_verify_email ? 'default' : 'secondary'}>
                                                            {user.is_verify_email ? 'Đã xác thực' : 'Chưa xác thực'}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>

                                        <Card>
                                            <CardHeader>
                                                <CardTitle>Thông tin tài khoản</CardTitle>
                                                <CardDescription>Thông tin xếp hạng và ví điện tử</CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="space-y-4">
                                                    <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-orange-200 rounded-lg">
                                                        <h4 className="font-medium text-orange-900">Xếp hạng</h4>
                                                        <div className="mt-2">
                                                            <div className="font-bold text-lg text-orange-800">{user.rank?.name || '-'}</div>
                                                            <div className="text-sm text-orange-700">
                                                                Cấp: {user.rank?.level || '-'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg">
                                                        <h4 className="font-medium text-green-900">Ví điện tử</h4>
                                                        <div className="mt-2">
                                                            <div className="font-bold text-xl text-green-800">
                                                                {user.wallet?.balance !== undefined ? formatCurrency(user.wallet.balance) : '-'}
                                                            </div>
                                                            <div className="text-sm text-green-700">
                                                                ID: {user.wallet?.id ?? '-'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Thông tin khác</CardTitle>
                                            <CardDescription>Thông tin bổ sung và địa chỉ</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div>
                                                    <div className="text-sm text-muted-foreground">Giới tính</div>
                                                    <div className="font-medium">{user.gender === 'male' ? 'Nam' : user.gender === 'female' ? 'Nữ' : user.gender || '-'}</div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-muted-foreground">Ngày sinh</div>
                                                    <div className="font-medium">{user.dob ? new Date(user.dob).toLocaleDateString('vi-VN') : '-'}</div>
                                                </div>
                                                <div>
                                                    <div className="text-sm text-muted-foreground">Ngày tạo</div>
                                                    <div className="font-medium">{user.created_at ? formatDate(user.created_at) : '-'}</div>
                                                </div>
                                            </div>

                                            {user.address && Array.isArray(user.address) && user.address.length > 0 && (
                                                <div className="mt-4">
                                                    <div className="text-sm text-muted-foreground mb-2">Địa chỉ</div>
                                                    <div className="space-y-2">
                                                        {user.address.map((addr: any, idx: number) => (
                                                            <div key={addr.id ?? idx} className="p-3 bg-gray-50 rounded-lg">
                                                                <div className="font-medium">{addr.name} · {addr.phone}</div>
                                                                <div className="text-sm text-muted-foreground">
                                                                    {[addr.detail_address || addr.address, addr.ward_name, addr.province_name]
                                                                        .filter(Boolean).join(', ')}
                                                                </div>
                                                                {addr.is_default && (
                                                                    <Badge variant="secondary" className="mt-1">Mặc định</Badge>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {user.bio && (
                                                <div className="mt-4">
                                                    <div className="text-sm text-muted-foreground mb-2">Tiểu sử</div>
                                                    <div className="p-3 bg-gray-50 rounded-lg">
                                                        <div className="whitespace-pre-wrap">{user.bio}</div>
                                                    </div>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                                <TabsContent value="plants" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Cây trồng của người dùng</CardTitle>
                                            <CardDescription>Danh sách cây trồng thuộc sở hữu của người dùng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {plant.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Mã sản phẩm</TableHead>
                                                                <TableHead>Tên sản phẩm</TableHead>
                                                                <TableHead>Tuổi</TableHead>
                                                                <TableHead>Giá</TableHead>
                                                                <TableHead>Trạng thái</TableHead>
                                                                <TableHead>Hoa hồng</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {plant.map((item: any) => (
                                                                <TableRow key={item.id}>
                                                                    <TableCell className="font-mono text-sm">{item.id}</TableCell>
                                                                    <TableCell className="font-mono text-sm">{item.code}</TableCell>
                                                                    <TableCell className="max-w-xs truncate">{item.name}</TableCell>
                                                                    <TableCell>
                                                                        <Badge variant="outline">{item.age} tuổi</Badge>
                                                                    </TableCell>
                                                                    <TableCell className="font-medium text-green-600">{formatCurrency(item.price)}</TableCell>
                                                                    <TableCell>
                                                                        <Badge variant={item.is_active ? 'default' : 'secondary'}>
                                                                            {item.status || (item.is_active ? 'Hoạt động' : 'Vô hiệu')}
                                                                        </Badge>
                                                                    </TableCell>
                                                                    <TableCell>{item.commission_percent}%</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(item.created_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('products', pagination?.products)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="services" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Dịch vụ sản phẩm</CardTitle>
                                            <CardDescription>Danh sách dịch vụ sản phẩm của người dùng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {productServices.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Mã sản phẩm</TableHead>
                                                                <TableHead>Loại dịch vụ</TableHead>
                                                                <TableHead>Trạng thái</TableHead>
                                                                <TableHead>Số tiền đã trả</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {productServices.map((service: any) => (
                                                                <TableRow key={service.id}>
                                                                    <TableCell className="font-mono text-sm">{service.id}</TableCell>
                                                                    <TableCell>#{service.product_id}</TableCell>
                                                                    <TableCell>

                                                                        <Badge variant={service.fee_type === 'care' ? 'default' : 'secondary'}>
                                                                            {service.fee_type === 'care' ? 'Chăm sóc' : 'Đảm bảo'}
                                                                        </Badge>
                                                                    </TableCell>
                                                                    <TableCell>{formatStatus(service.status)}</TableCell>
                                                                    <TableCell>{formatCurrency(service.amount_paid)}</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(service.created_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('product_services', pagination?.product_services)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="orders" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Đơn hàng</CardTitle>
                                            <CardDescription>Lịch sử đơn hàng của người dùng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {orders.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>Mã đơn hàng</TableHead>
                                                                <TableHead>Loại</TableHead>
                                                                <TableHead>Trạng thái</TableHead>
                                                                <TableHead>Tổng tiền</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {orders.map((order: any) => (
                                                                <TableRow key={order.id}>
                                                                    <TableCell className="font-mono">{order.order_no}</TableCell>
                                                                    <TableCell>
                                                                        <Badge variant={order.type === 'processed_ginseng' ? 'default' : 'secondary'}>
                                                                            {order.type === 'product' ? 'Cây trồng tại vườn' : 'Sản phẩm  chế biến'}
                                                                        </Badge>
                                                                    </TableCell>
                                                                    <TableCell>{formatStatus(order.status)}</TableCell>
                                                                    <TableCell className="font-medium">{formatCurrency(order.total_amount)}</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(order.created_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('orders', pagination?.orders)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="transactions" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Giao dịch</CardTitle>
                                            <CardDescription>Lịch sử giao dịch ví điện tử</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {transactions.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Loại</TableHead>
                                                                <TableHead>Số tiền</TableHead>
                                                                <TableHead>Số dư sau</TableHead>
                                                                <TableHead>Ghi chú</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {transactions.map((transaction: any) => {
                                                                const typeConfig: { [key: string]: { label: string; variant: any } } = {
                                                                    topup: { label: 'Top-up', variant: 'default' },
                                                                    purchase: { label: 'Mua hàng', variant: 'secondary' },
                                                                    transfer_out: { label: 'Chuyển tiền đi', variant: 'outline' },
                                                                    transfer_in: { label: 'Nhận tiền', variant: 'default' },
                                                                    refund: { label: 'Hoàn tiền', variant: 'outline' },
                                                                    commission: { label: 'Hoa hồng', variant: 'secondary' },
                                                                    fee: { label: 'Phí', variant: 'destructive' },
                                                                };
                                                                const config = typeConfig[transaction.type] || { label: transaction.type, variant: 'secondary' };
                                                                return (
                                                                    <TableRow key={transaction.id}>
                                                                        <TableCell className="font-mono text-sm">{transaction.id}</TableCell>
                                                                        <TableCell>
                                                                            <Badge variant={config.variant}>
                                                                                {config.label}
                                                                            </Badge>
                                                                        </TableCell>
                                                                        <TableCell className={`font-medium ${transaction.fluctuation_type === 'increase' ? 'text-green-600' : 'text-red-600'}`}>
                                                                            {transaction.fluctuation_type === 'increase' ? '+' : '-'}{formatCurrency(transaction.amount)}
                                                                        </TableCell>
                                                                        <TableCell>{formatCurrency(transaction.balance_after)}</TableCell>
                                                                        <TableCell className="max-w-xs truncate">{transaction.note}</TableCell>
                                                                        <TableCell className="text-sm text-muted-foreground">{formatDate(transaction.created_at)}</TableCell>
                                                                    </TableRow>
                                                                );
                                                            })}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('transactions', pagination?.transactions)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="commissions" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Lịch sử hoa hồng</CardTitle>
                                            <CardDescription>Lịch sử hoa hồng và thưởng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {commissionLogs.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Cấp độ</TableHead>
                                                                <TableHead>Số tiền</TableHead>
                                                                <TableHead>Loại hoa hồng</TableHead>
                                                                <TableHead>Phần trăm</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {commissionLogs.map((log: any) => (
                                                                <TableRow key={log.id}>
                                                                    <TableCell className="font-mono text-sm">{log.id}</TableCell>
                                                                    <TableCell>
                                                                        <Badge variant="outline">{log.level}</Badge>
                                                                    </TableCell>
                                                                    <TableCell className="font-medium text-green-600">{formatCurrency(log.amount)}</TableCell>
                                                                    <TableCell>{log.calculated_meta?.type || '-'}</TableCell>
                                                                    <TableCell>{log.calculated_meta?.percent ? `${log.calculated_meta.percent}%` : '-'}</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(log.created_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('commission_logs', pagination?.commission_logs)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="transfers" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Chuyển nhượng sản phẩm</CardTitle>
                                            <CardDescription>Lịch sử chuyển nhượng sản phẩm</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {productTransfers.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Mã sản phẩm</TableHead>
                                                                <TableHead>Chuyển đến</TableHead>
                                                                <TableHead>Ngày chuyển</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {productTransfers.map((transfer: any) => (
                                                                <TableRow key={transfer.id}>
                                                                    <TableCell className="font-mono text-sm">{transfer.id}</TableCell>
                                                                    <TableCell>#{transfer.product_id}</TableCell>
                                                                    <TableCell>User #{transfer.to_user_id}</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(transfer.transferred_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('product_transfers', pagination?.product_transfers)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="sales" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Doanh số bán hàng</CardTitle>
                                            <CardDescription>Lịch sử doanh số bán hàng của người dùng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {userSales.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div>
                                                    <Table>
                                                        <TableHeader>
                                                            <TableRow>
                                                                <TableHead>ID</TableHead>
                                                                <TableHead>Loại</TableHead>
                                                                <TableHead>Số tiền</TableHead>
                                                                <TableHead>Ghi chú</TableHead>
                                                                <TableHead>Ngày tạo</TableHead>
                                                            </TableRow>
                                                        </TableHeader>
                                                        <TableBody>
                                                            {userSales.map((sale: any) => (
                                                                <TableRow key={sale.id}>
                                                                    <TableCell className="font-mono text-sm">{sale.id}</TableCell>
                                                                    <TableCell>
                                                                        <Badge variant="secondary">{sale.type}</Badge>
                                                                    </TableCell>
                                                                    <TableCell className="font-medium text-green-600">{formatCurrency(sale.amount)}</TableCell>
                                                                    <TableCell className="max-w-xs truncate">{sale.note}</TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">{formatDate(sale.created_at)}</TableCell>
                                                                </TableRow>
                                                            ))}
                                                        </TableBody>
                                                    </Table>
                                                    {renderPagination('user_sales', pagination?.user_sales)}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="banking" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Tài khoản ngân hàng</CardTitle>
                                            <CardDescription>Danh sách tài khoản ngân hàng của người dùng</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {bankings.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div className="space-y-4">
                                                    {bankings.map((bank: any) => (
                                                        <div key={bank.id} className="p-4 border rounded-lg">
                                                            <div className="grid grid-cols-2 gap-4">
                                                                <div>
                                                                    <div className="text-sm text-muted-foreground">Ngân hàng</div>
                                                                    <div className="font-medium">{bank.bank_name}</div>
                                                                </div>
                                                                <div>
                                                                    <div className="text-sm text-muted-foreground">Tên tài khoản</div>
                                                                    <div className="font-medium">{bank.account_name}</div>
                                                                </div>
                                                                <div className="col-span-2">
                                                                    <div className="text-sm text-muted-foreground">Số tài khoản</div>
                                                                    <div className="font-mono font-medium">{bank.account_number}</div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                <TabsContent value="document" className="mt-0">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Chứng thực danh tính</CardTitle>
                                            <CardDescription>Thông tin chứng thực và hình ảnh</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            {!documents || documents.length === 0 ? (
                                                <div className="text-center py-4 text-muted-foreground">Không có dữ liệu</div>
                                            ) : (
                                                <div className="space-y-6">
                                                    {documents.map((doc: any, idx: number) => (
                                                        <div key={doc.id} className="border rounded-lg p-4 space-y-4">
                                                            {idx > 0 && <div className="border-t -mx-4 px-4"></div>}

                                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                                <div>
                                                                    <div className="text-sm text-muted-foreground mb-2">Loại chứng thực</div>
                                                                    <Badge variant="outline">{doc.type?.toUpperCase() || '-'}</Badge>
                                                                </div>
                                                                <div>
                                                                    <div className="text-sm text-muted-foreground mb-2">Số chứng thực</div>
                                                                    <div className="font-mono">{doc.id_number || '-'}</div>
                                                                </div>
                                                                <div>
                                                                    <div className="text-sm text-muted-foreground mb-2">Trạng thái</div>
                                                                    <Badge
                                                                        variant={
                                                                            doc.is_approved === 'approved'
                                                                                ? 'default'
                                                                                : doc.is_approved === 'rejected'
                                                                                    ? 'destructive'
                                                                                    : 'secondary'
                                                                        }
                                                                    >
                                                                        {doc.is_approved === 'approved'
                                                                            ? 'Đã phê duyệt'
                                                                            : doc.is_approved === 'rejected'
                                                                                ? 'Bị từ chối'
                                                                                : 'Chờ xử lý'}
                                                                    </Badge>
                                                                </div>
                                                            </div>

                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                {doc.front_image && (
                                                                    <div>
                                                                        <div className="text-sm text-muted-foreground mb-2">Mặt trước</div>
                                                                        <img
                                                                            src={doc.front_image}
                                                                            alt="Front"
                                                                            className="w-full h-auto rounded-lg border"
                                                                        />
                                                                    </div>
                                                                )}
                                                                {doc.behind_image && (
                                                                    <div>
                                                                        <div className="text-sm text-muted-foreground mb-2">Mặt sau</div>
                                                                        <img
                                                                            src={doc.behind_image}
                                                                            alt="Behind"
                                                                            className="w-full h-auto rounded-lg border"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {doc.rejection_reason && (
                                                                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                                                                    <div className="text-sm text-red-900 font-medium mb-1">Lý do từ chối:</div>
                                                                    <div className="text-sm text-red-800">{doc.rejection_reason}</div>
                                                                </div>
                                                            )}

                                                            {doc.is_approved === 'pending' && (
                                                                <div className="flex gap-2 pt-4 border-t">
                                                                    <Button
                                                                        className="flex-1 bg-green-600 hover:bg-green-700"
                                                                        onClick={() => approveMutation.mutate(doc.id)}
                                                                        disabled={approveMutation.isPending || rejectMutation.isPending || deleteDocMutation.isPending}
                                                                    >
                                                                        {approveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                                        <Check className="mr-2 h-4 w-4" />
                                                                        Phê duyệt
                                                                    </Button>
                                                                    <Button
                                                                        className="flex-1 bg-red-600 hover:bg-red-700"
                                                                        onClick={() => rejectMutation.mutate(doc.id)}
                                                                        disabled={approveMutation.isPending || rejectMutation.isPending || deleteDocMutation.isPending}
                                                                    >
                                                                        {rejectMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                                        <XCircle className="mr-2 h-4 w-4" />
                                                                        Từ chối
                                                                    </Button>
                                                                </div>
                                                            )}
                                                            <div className="flex gap-2 pt-2">
                                                                <Button
                                                                    variant="outline"
                                                                    size="sm"
                                                                    className="text-red-600 border-red-300 hover:bg-red-50"
                                                                    onClick={() => {
                                                                        if (confirm('Bạn có chắc muốn xóa chứng thực này?')) {
                                                                            deleteDocMutation.mutate(doc.id);
                                                                        }
                                                                    }}
                                                                    disabled={approveMutation.isPending || rejectMutation.isPending || deleteDocMutation.isPending}
                                                                >
                                                                    {deleteDocMutation.isPending && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                                                                    <Trash2 className="mr-2 h-3 w-3" />
                                                                    Xóa
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                            </div>
                        </Tabs>
                    </div>
                </div>
            </div>
        </div>
    );
}
