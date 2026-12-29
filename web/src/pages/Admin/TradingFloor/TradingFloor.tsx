import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Edit, Trash2, Eye, MapPin, Calendar, DollarSign, ChevronDown, ChevronUp, CreditCard, Image as ImageIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { sellOrdersApi } from '@/lib/api';

export default function TradingFloorPage() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('');
    const [userIdFilter, setUserIdFilter] = useState<string>('');
    const [page, setPage] = useState(1);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

    const { data: sellOrdersData, isLoading } = useQuery({
        queryKey: ['sell-orders', page, statusFilter, userIdFilter, search],
        queryFn: async () => {
            return await sellOrdersApi.getAllSellOrders({
                page,
                limit: 10,
                status: statusFilter && statusFilter !== 'all' ? statusFilter : undefined,
                user_id: userIdFilter && userIdFilter !== 'all' ? Number(userIdFilter) : undefined,
                search: search || "",
            });
        },
    });

    const handleSearch = () => {
        setPage(1);
    };

    const sellOrders = sellOrdersData?.data || [];
    const pagination = sellOrdersData?.pagination;

    const formatCurrency = (value: any) => {
        try {
            const num = Number(value);
            return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
        } catch {
            return value;
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN');
    };

    const getStatusBadge = (status: string) => {
        const statusConfig: { [key: string]: { label: string; bgColor: string; textColor: string } } = {
            active: { label: 'Đang bán', bgColor: 'bg-green-100', textColor: 'text-green-800' },
            completed: { label: 'Hoàn thành', bgColor: 'bg-gray-100', textColor: 'text-gray-800' },
            banking_transfering: { label: 'Đang chuyển tiền', bgColor: 'bg-orange-100', textColor: 'text-orange-800' },
            waiting_for_confirmation: { label: 'Chờ xác nhận', bgColor: 'bg-blue-100', textColor: 'text-blue-800' },
            cancelled: { label: 'Đã hủy', bgColor: 'bg-red-100', textColor: 'text-red-800' },
        };
        const config = statusConfig[status] || { label: status, bgColor: 'bg-gray-100', textColor: 'text-gray-800' };
        return <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bgColor} ${config.textColor}`}>{config.label}</span>;
    };

    const getTradingStatusBadge = (status: string) => {
        const statusConfig: { [key: string]: { label: string; variant: any } } = {
            trading: { label: 'Đang giao dịch', variant: 'secondary' },
            cancelled: { label: 'Đã hủy', variant: 'destructive' },
            completed: { label: 'Hoàn thành', variant: 'default' },
        };
        const config = statusConfig[status] || { label: status, variant: 'secondary' };
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const toggleRow = (orderId: number) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(orderId)) {
            newExpanded.delete(orderId);
        } else {
            newExpanded.add(orderId);
        }
        setExpandedRows(newExpanded);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Mua bán cây</h1>
                    <p className="text-muted-foreground">Quản lý tin bán và giao dịch cây</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Bộ lọc</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Input
                                placeholder="Tìm kiếm theo tên sản phẩm, tên người bán, email, số điện thoại..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                className="pl-10 pr-10"
                            />
                            <button
                                onClick={handleSearch}
                                className="absolute left-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <Search className="h-4 w-4" />
                            </button>
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-[200px]">
                                <SelectValue placeholder="Lọc theo trạng thái" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                                <SelectItem value="active">Đang hoạt động</SelectItem>
                                <SelectItem value="banking_transfering">Đang chuyển tiền</SelectItem>
                                <SelectItem value="waiting_for_confirmation">Chờ xác nhận</SelectItem>
                                <SelectItem value="completed">Hoàn thành</SelectItem>
                                <SelectItem value="cancelled">Đã hủy</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Danh sách tin bán</CardTitle>
                    <CardDescription>
                        {pagination && `Trang ${pagination.currentPage} / ${pagination.totalPages} (${pagination.totalItems} mục)`}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : sellOrders.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">Không có dữ liệu</div>
                    ) : (
                        <div className="w-full">
                            <div className="grid grid-cols-12 gap-0 px-4 py-3 bg-gray-50 font-semibold text-sm border rounded-t-lg w-full min-h-16">
                                <div className="col-span-1 flex items-center"></div>
                                <div className="col-span-2 flex items-center">Sản phẩm</div>
                                <div className="col-span-2 flex items-center">Vị trí</div>
                                <div className="col-span-2 flex items-center">Giá</div>
                                <div className="col-span-2 flex items-center">Trạng thái</div>
                                <div className="col-span-2 flex items-center">Người bán</div>
                                <div className="col-span-1 flex items-center">Ngày tạo</div>
                            </div>

                            {sellOrders.map((order: any) => {
                                const user = order.User;
                                const product = order.Product;
                                const garden = product?.Cell?.Bed?.Garden;
                                const isExpanded = expandedRows.has(order.id);

                                return (
                                    <div key={order.id} className="border border-t-0 rounded-b-lg w-full last:rounded-b-lg">
                                        <div className="grid grid-cols-12 gap-0 p-4 hover:bg-gray-50 transition-colors w-full min-h-16">
                                            <div className="col-span-1 flex justify-center items-center">
                                                <button
                                                    onClick={() => toggleRow(order.id)}
                                                    className="p-2 hover:bg-gray-200 rounded transition-colors"
                                                >
                                                    {isExpanded ? (
                                                        <ChevronUp className="h-10 w-10 text-gray-700" />
                                                    ) : (
                                                        <ChevronDown className="h-10 w-10 text-gray-700" />
                                                    )}
                                                </button>
                                            </div>

                                            <div className="col-span-2 flex flex-col justify-center break-words pr-4">
                                                <div className="font-medium text-sm whitespace-normal">{product?.name}</div>
                                                <div className="text-xs text-muted-foreground">Tuổi: {product?.age}</div>
                                            </div>

                                            <div className="col-span-2 flex flex-col justify-center break-words ">
                                                {garden?.name && (
                                                    <div className="text-sm font-medium whitespace-normal">{garden.name}</div>
                                                )}
                                                {product?.Cell && (
                                                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                                                        <MapPin className="h-3 w-3 flex-shrink-0" />
                                                        Ô {product.Cell.number}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="col-span-2 flex flex-col justify-center">
                                                <div className="flex items-center gap-1 font-semibold text-green-600 text-sm">
                                                    {formatCurrency(order.price)}
                                                </div>

                                            </div>

                                            <div className="col-span-2 text-xs flex items-center">{getStatusBadge(order.status)}</div>

                                            <div className="col-span-2 flex flex-col justify-center">
                                                <div className="font-medium text-sm truncate">{user?.full_name || 'N/A'}</div>
                                                <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
                                            </div>

                                            <div className="col-span-1 flex items-center gap-1 text-sm text-muted-foreground">
                                                <Calendar className="h-3 w-3 flex-shrink-0" />
                                                <span className="whitespace-nowrap">{formatDate(order.created_at)}</span>
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="bg-muted/30 border-t p-4 space-y-4">
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Hình ảnh sản phẩm</h4>
                                                        {product?.images && product.images.length > 0 ? (
                                                            <img
                                                                src={product.images[0]}
                                                                alt={product.name}
                                                                className="w-full h-auto rounded-lg border"
                                                            />
                                                        ) : (
                                                            <div className="flex items-center justify-center w-full h-32 bg-gray-100 rounded-lg border border-dashed">
                                                                <ImageIcon className="h-8 w-8 text-gray-400" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div>
                                                        <h4 className="font-semibold mb-2">Thông tin sản phẩm</h4>
                                                        <div className="space-y-1 text-sm">
                                                            <div>
                                                                <span className="text-muted-foreground">Tên:</span> {product?.name}
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Tuổi:</span> {product?.age} tuổi
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Trạng thái:</span> {product?.status}
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Ngày sinh:</span> {product?.birth_date ? formatDate(product.birth_date) : 'N/A'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <h4 className="font-semibold mb-2">Phương thức thanh toán</h4>
                                                        <div className="space-y-2">
                                                            {order.SellOrderPaymentMethods?.length > 0 ? (
                                                                order.SellOrderPaymentMethods.map((method: any) => (
                                                                    <div key={method.id} className="p-2 bg-white rounded border text-sm">
                                                                        <div className="flex items-center gap-2 mb-1">
                                                                            <CreditCard className="h-4 w-4" />
                                                                            <Badge variant="outline">
                                                                                {method.payment_method === 'banking' ? 'Ngân hàng' : 'Điểm'}
                                                                            </Badge>
                                                                        </div>
                                                                        {method.Banking && (
                                                                            <div className="text-xs text-muted-foreground space-y-0.5">
                                                                                <div>{method.Banking.bank_name}</div>
                                                                                <div className="font-mono">{method.Banking.account_number}</div>
                                                                                <div>{method.Banking.account_name}</div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <div className="text-sm text-muted-foreground">Không có</div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <h4 className="font-semibold mb-2">Thông tin tin bán</h4>
                                                        <div className="space-y-1 text-sm">
                                                            <div>
                                                                <span className="text-muted-foreground">Thời gian giao dịch:</span> {order.trading_time} phút
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Tổng số lượng:</span> {order.quantity}
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Còn lại:</span> {order.remaining_quantity}
                                                            </div>
                                                            <div>
                                                                <span className="text-muted-foreground">Cập nhật:</span> {order.updated_at ? formatDate(order.updated_at) : 'N/A'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {order.Tradings && order.Tradings.length > 0 && (
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Tin mua</h4>
                                                        <div className="space-y-2">
                                                            {order.Tradings.map((trading: any) => (
                                                                <div key={trading.id} className="p-3 bg-white rounded border">
                                                                    <div className="flex justify-between items-start mb-2">
                                                                        <div>
                                                                            <div className="font-medium">Giao dịch #{trading.id}</div>
                                                                            <div className="text-xs text-muted-foreground">Người mua: {trading.User?.full_name}</div>
                                                                        </div>
                                                                        <div className="flex items-center gap-2">
                                                                            {getTradingStatusBadge(trading.status)}
                                                                            <Badge variant="secondary">{trading.trading_quantity} cây</Badge>
                                                                        </div>
                                                                    </div>
                                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                                                                        <div>
                                                                            <span className="text-muted-foreground">Ngày chuyển:</span> {formatDate(trading.transfer_date)}
                                                                        </div>
                                                                        <div>
                                                                            <span className="text-muted-foreground">Nội dung chuyển khoản ngân hàng:</span> {trading.transfer_content || 'N/A'}
                                                                        </div>
                                                                        {trading.transfer_image && (
                                                                            <div>
                                                                                <a href={trading.transfer_image} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                                                                                    <ImageIcon className="h-4 w-4" /> Hình ảnh chuyển khoản
                                                                                </a>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {pagination && pagination.totalPages > 1 && !isLoading && (
                        <div className="flex justify-center mt-4">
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
