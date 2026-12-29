import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, ChevronDown, ChevronUp, AlertCircle, MapPin, Calendar, User, DollarSign, CheckCircle2, XCircle, MessageSquarePlus, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { complaintsApi } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const COMPLAIN_STATUS: Record<string, { label: string; cls: string }> = {
    pending: { label: 'Chờ xử lý', cls: 'bg-amber-100 text-amber-800' },
    processing: { label: 'Đang xử lý', cls: 'bg-blue-100 text-blue-800' },
    resolved: { label: 'Đã giải quyết', cls: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: 'Không chấp nhận', cls: 'bg-red-100 text-red-700' },
};

const HISTORY_ACTION: Record<string, string> = {
    created: 'Tiếp nhận khiếu nại',
    status_changed: 'Cập nhật trạng thái',
    note: 'Ghi chú xử lý',
    resolved: 'Kết luận: đã giải quyết',
    rejected: 'Kết luận: không chấp nhận',
};

const fmtDateTime = (v?: string | null) => {
    if (!v) return '';
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};

interface ComplainHistoryRow {
    id: number;
    action: string;
    from_status?: string | null;
    to_status?: string | null;
    note?: string | null;
    actor_role?: string | null;
    created_at: string;
}

interface Complain {
    id: number;
    reason: string;
    sell_order_id?: number;
    trading_id?: number;
    created_at: string;
    status: 'pending' | 'processing' | 'resolved' | 'rejected';
    status_label?: string;
    resolution?: string | null;
    handled_at?: string | null;
    ComplainHistories?: ComplainHistoryRow[];
    SellOrder?: {
        id: number;
        price: number;
        quantity: number;
        remaining_quantity: number;
        trading_time: number;
        status: string;
        Product?: {
            name: string;
        };
        User?: {
            id: number;
            full_name: string;
            email: string;
            phone: string;
        };
    };
    Trading?: {
        id: number;
        transfer_image?: string;
        transfer_date: string;
        trading_quantity: number;
        status: string;
        transfer_content: string;
        User?: {
            id: number;
            full_name: string;
            email: string;
            phone: string;
        };
    };
}

interface ComplaintResponse {
    success: boolean;
    complains: Complain[];
    pagination: {
        currentPage: number;
        totalPages: number;
        totalItems: number;
        itemsPerPage: number;
    };
}

export default function ComplaintsPage() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [trading_id, setTradingId] = useState<number | undefined>(undefined);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [noteTarget, setNoteTarget] = useState<Complain | null>(null);
    const [noteText, setNoteText] = useState('');
    const [closeTarget, setCloseTarget] = useState<Complain | null>(null);
    const [closeStatus, setCloseStatus] = useState<'resolved' | 'rejected'>('resolved');
    const [resolutionText, setResolutionText] = useState('');
    const queryClient = useQueryClient();

    const { data: complainsData, isLoading } = useQuery({
        queryKey: ['complains', page, search, trading_id, statusFilter],
        queryFn: async () => {
            return await complaintsApi.getAllcomplaints({
                page,
                limit: 10,
                search: search || "",
                trading_id: trading_id,
                status: statusFilter === 'all' ? undefined : statusFilter,
            });
        },
    });

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['complains'] });

    const noteMutation = useMutation({
        mutationFn: (data: { complain_id: number; note: string }) => complaintsApi.addNote(data),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast({ title: 'Đã ghi diễn biến xử lý' });
                setNoteTarget(null);
                setNoteText('');
                refresh();
            } else {
                toast({ title: res?.message || 'Không ghi được diễn biến', variant: 'destructive' });
            }
        },
        onError: (e: any) => toast({ title: e?.response?.data?.message || 'Lỗi khi ghi diễn biến', variant: 'destructive' }),
    });

    const closeMutation = useMutation({
        mutationFn: (data: { complain_id: number; status: 'resolved' | 'rejected'; resolution: string }) =>
            complaintsApi.updateStatus(data),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast({ title: 'Đã đóng khiếu nại và gửi kết quả cho khách' });
                setCloseTarget(null);
                setResolutionText('');
                refresh();
            } else {
                toast({ title: res?.message || 'Không đóng được khiếu nại', variant: 'destructive' });
            }
        },
        onError: (e: any) => toast({ title: e?.response?.data?.message || 'Lỗi khi đóng khiếu nại', variant: 'destructive' }),
    });

    const handleForBuyerMutation = useMutation({
        mutationFn: (c: Complain) => complaintsApi.handle({
            sell_order_id: Number(c.SellOrder?.id),
            trading_id: Number(c.Trading?.id),
            seller_id: Number(c.SellOrder?.User?.id),
            resolution: 'Đã đối chiếu biên lai chuyển khoản của người mua. Xác nhận giao dịch hợp lệ và chuyển quyền sở hữu cây cho người mua.',
        }),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast({ title: 'Đã xác nhận cho người mua và chuyển quyền sở hữu cây' });
                refresh();
            } else {
                toast({ title: res?.message || 'Không xác nhận được', variant: 'destructive' });
            }
        },
        onError: (e: any) => toast({ title: e?.response?.data?.message || 'Lỗi khi xác nhận', variant: 'destructive' }),
    });

    const handleSearch = () => {
        setPage(1);
    };

    const complains = complainsData?.complains || [];
    const pagination = complainsData?.pagination;

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN');
    };

    const getStatusSellOrderBadge = (status: string) => {
        const statusConfig: { [key: string]: { label: string; bgColor: string; textColor: string } } = {
            active: { label: 'Đang bán', bgColor: 'bg-green-100', textColor: 'text-green-800' },
            banking_transfering: { label: 'Đang chuyển tiền', bgColor: 'bg-orange-100', textColor: 'text-orange-800' },
            waiting_for_confirmation: { label: 'Chờ xác nhận', bgColor: 'bg-blue-100', textColor: 'text-blue-800' },
            completed: { label: 'Hoàn thành', bgColor: 'bg-gray-100', textColor: 'text-gray-800' },
            cancelled: { label: 'Đã hủy', bgColor: 'bg-red-100', textColor: 'text-red-800' },
        };
        const config = statusConfig[status] || { label: status, bgColor: 'bg-gray-100', textColor: 'text-gray-800' };
        return <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bgColor} ${config.textColor}`}>{config.label}</span>;
    };

    const getStatusTradingBadge = (status: string) => {
        const statusConfig: { [key: string]: { label: string; bgColor: string; textColor: string } } = {
            trading: { label: 'Đang giao dịch', bgColor: 'bg-blue-100', textColor: 'text-blue-800' },
            completed: { label: 'Hoàn thành', bgColor: 'bg-green-100', textColor: 'text-green-800' },
            cancelled: { label: 'Đã hủy', bgColor: 'bg-red-100', textColor: 'text-red-800' },
        };
        const config = statusConfig[status] || { label: status, bgColor: 'bg-gray-100', textColor: 'text-gray-800' };
        return <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bgColor} ${config.textColor}`}>{config.label}</span>;
    };

    const toggleRow = (complainId: number) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(complainId)) {
            newExpanded.delete(complainId);
        } else {
            newExpanded.add(complainId);
        }
        setExpandedRows(newExpanded);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Khiếu nại</h1>
                    <p className="text-muted-foreground">Quản lý và xử lý khiếu nại của người dùng</p>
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
                                placeholder="Tìm kiếm theo lý do..."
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
                        <Input
                            placeholder="Nhập ID giao dịch..."
                            type="number"
                            value={trading_id || ''}
                            onChange={(e) => setTradingId(e.target.value ? Number(e.target.value) : undefined)}
                            className="w-full md:w-48"
                        />
                        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                            <SelectTrigger className="w-full md:w-52">
                                <SelectValue placeholder="Trạng thái xử lý" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                                <SelectItem value="pending">Chờ xử lý</SelectItem>
                                <SelectItem value="processing">Đang xử lý</SelectItem>
                                <SelectItem value="resolved">Đã giải quyết</SelectItem>
                                <SelectItem value="rejected">Không chấp nhận</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button
                            variant="outline"
                            onClick={handleSearch}
                        >
                            Lọc
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Danh sách khiếu nại</CardTitle>
                    <CardDescription>
                        {pagination && `Trang ${pagination.currentPage} / ${pagination.totalPages} (${pagination.totalItems} mục)`}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : complains.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">Không có dữ liệu</div>
                    ) : (
                        <div className="w-full space-y-2">
                            <div className="grid grid-cols-12 gap-0 px-4 py-3 bg-gray-50 font-semibold text-sm border rounded-t-lg w-full min-h-14">
                                <div className="col-span-1 flex items-center"></div>
                                <div className="col-span-2 flex items-center">Lý do</div>
                                <div className="col-span-2 flex items-center">Người khiếu nại</div>
                                <div className="col-span-2 flex items-center">Liên quan đến</div>
                                <div className="col-span-2 flex items-center">Xử lý khiếu nại</div>
                                <div className="col-span-2 flex items-center">Trạng thái giao dịch</div>
                                <div className="col-span-1 flex items-center">Ngày tạo</div>
                            </div>

                            {complains.map((complain: Complain) => {
                                const isExpanded = expandedRows.has(complain.id);
                                const complainantUser = complain.SellOrder?.User || complain.Trading?.User;
                                const relatedItem = complain.SellOrder ? `Tin bán #${complain.SellOrder.id}` : `Giao dịch #${complain.Trading?.id}`;

                                return (
                                    <div key={complain.id} className="border border-t-0 rounded-b-lg w-full last:rounded-b-lg">
                                        <div className="grid grid-cols-12 gap-0 p-4 hover:bg-gray-50 transition-colors w-full min-h-14">
                                            <div className="col-span-1 flex justify-center items-center">
                                                <button
                                                    onClick={() => toggleRow(complain.id)}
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
                                                <div className="font-medium text-sm whitespace-normal line-clamp-2">{complain.reason}</div>
                                            </div>

                                            <div className="col-span-2 flex flex-col justify-center break-words pr-4">
                                                <div className="text-sm font-medium whitespace-normal">{complainantUser?.full_name || 'N/A'}</div>
                                                <div className="text-xs text-muted-foreground">{complainantUser?.phone}</div>
                                            </div>

                                            <div className="col-span-2 flex flex-col justify-center break-words">
                                                <div className="text-sm font-medium flex items-center gap-1">
                                                    <AlertCircle className="h-4 w-4" />
                                                    {relatedItem}
                                                </div>
                                                {complain.SellOrder?.Product && (
                                                    <div className="text-xs text-muted-foreground">{complain.SellOrder.Product.name}</div>
                                                )}
                                            </div>

                                            <div className="col-span-2 flex flex-col items-start justify-center gap-1">
                                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${(COMPLAIN_STATUS[complain.status] || {}).cls || 'bg-gray-100 text-gray-800'}`}>
                                                    {(COMPLAIN_STATUS[complain.status] || {}).label || complain.status}
                                                </span>
                                                {complain.handled_at && (
                                                    <span className="text-[11px] text-muted-foreground">Đóng: {fmtDateTime(complain.handled_at)}</span>
                                                )}
                                            </div>

                                            <div className="col-span-2 flex items-center">
                                                {complain.Trading && getStatusTradingBadge(complain.Trading.status)}
                                            </div>

                                            <div className="col-span-1 flex items-center gap-1 text-sm text-muted-foreground">
                                                <Calendar className="h-3 w-3 flex-shrink-0" />
                                                <span className="whitespace-nowrap">{formatDate(complain.created_at)}</span>
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <div className="bg-muted/30 border-t p-4 space-y-4">
                                                <div>
                                                    <h4 className="font-semibold mb-2">Lý do khiếu nại</h4>
                                                    <div className="p-3 bg-white rounded border text-sm whitespace-pre-wrap">
                                                        {complain.reason}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Kết quả xử lý (khách đọc được)</h4>
                                                        {complain.resolution ? (
                                                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-sm whitespace-pre-wrap">
                                                                {complain.resolution}
                                                            </div>
                                                        ) : (
                                                            <div className="p-3 bg-white rounded border text-sm text-muted-foreground flex items-center gap-2">
                                                                <Clock className="h-4 w-4" /> Chưa ghi kết quả xử lý
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Diễn biến xử lý</h4>
                                                        <div className="p-3 bg-white rounded border text-xs space-y-1 max-h-40 overflow-auto">
                                                            {(complain.ComplainHistories || []).length === 0 && (
                                                                <span className="text-muted-foreground">Chưa có diễn biến</span>
                                                            )}
                                                            {(complain.ComplainHistories || []).map((h) => (
                                                                <div key={h.id}>
                                                                    <span className="font-mono text-muted-foreground">{fmtDateTime(h.created_at)}</span>
                                                                    {' — '}
                                                                    <b>{HISTORY_ACTION[h.action] || h.action}</b>
                                                                    {h.actor_role ? ` (${h.actor_role})` : ''}
                                                                    {h.note ? `: ${h.note}` : ''}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => { setNoteTarget(complain); setNoteText(''); }}
                                                        disabled={['resolved', 'rejected'].includes(complain.status)}
                                                    >
                                                        <MessageSquarePlus className="h-4 w-4 mr-1" />
                                                        Ghi diễn biến
                                                    </Button>

                                                    {complain.Trading?.status === 'trading' && complain.SellOrder?.status === 'waiting_for_confirmation' && (
                                                        <Button
                                                            size="sm"
                                                            className="bg-emerald-600 hover:bg-emerald-700"
                                                            onClick={() => handleForBuyerMutation.mutate(complain)}
                                                            disabled={handleForBuyerMutation.isPending}
                                                        >
                                                            <CheckCircle2 className="h-4 w-4 mr-1" />
                                                            Xác nhận cho người mua & chuyển cây
                                                        </Button>
                                                    )}

                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-emerald-400 text-emerald-700"
                                                        onClick={() => { setCloseTarget(complain); setCloseStatus('resolved'); setResolutionText(''); }}
                                                        disabled={['resolved', 'rejected'].includes(complain.status)}
                                                    >
                                                        <CheckCircle2 className="h-4 w-4 mr-1" />
                                                        Đóng: đã giải quyết
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="border-red-400 text-red-700"
                                                        onClick={() => { setCloseTarget(complain); setCloseStatus('rejected'); setResolutionText(''); }}
                                                        disabled={['resolved', 'rejected'].includes(complain.status)}
                                                    >
                                                        <XCircle className="h-4 w-4 mr-1" />
                                                        Đóng: không chấp nhận
                                                    </Button>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <h4 className="font-semibold mb-2">Người bị khiếu nại</h4>
                                                        <div className="space-y-1 text-sm p-3 bg-white rounded border">
                                                            <div className="flex items-center gap-2">
                                                                <User className="h-4 w-4 text-blue-500" />
                                                                <span className="font-medium">{complainantUser?.full_name}</span>
                                                            </div>
                                                            <div className="ml-6 space-y-1">
                                                                <div className="text-muted-foreground">Email: {complainantUser?.email}</div>
                                                                <div className="text-muted-foreground">Điện thoại: {complainantUser?.phone || 'N/A'}</div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <h4 className="font-semibold mb-2">Người khiếu nại</h4>
                                                        <div className="space-y-2">

                                                            {complain.Trading?.User && (
                                                                <div className="space-y-1 text-sm p-3 bg-white rounded border">
                                                                    <div className="flex items-center gap-2">
                                                                        <User className="h-4 w-4 text-purple-500" />
                                                                        <span className="font-medium">{complain.Trading.User.full_name}</span>
                                                                    </div>
                                                                    <div className="ml-6 space-y-1">
                                                                        <div className="text-muted-foreground">Email: {complain.Trading.User.email}</div>
                                                                        <div className="text-muted-foreground">Điện thoại: {complain.Trading.User.phone || 'N/A'}</div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <h4 className="font-semibold mb-2">Thông tin tin bán liên quan</h4>
                                                    <div className="space-y-3">
                                                        {complain.SellOrder && (
                                                            <div className="space-y-1 text-sm p-3 bg-white rounded border">
                                                                <div className="flex items-center gap-2">
                                                                    <AlertCircle className="h-4 w-4 text-orange-500" />
                                                                    <span className="font-medium">Tin bán #{complain.SellOrder.id}</span>
                                                                </div>
                                                                <div className="ml-6 space-y-1">
                                                                    <div>Sản phẩm: {complain.SellOrder.Product?.name}</div>
                                                                    <div className="flex items-center gap-1 text-green-600 font-semibold">
                                                                        <DollarSign className="h-3 w-3" />
                                                                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(complain.SellOrder.price)}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                        {complain.Trading && (
                                                            <div className="space-y-1 text-sm p-3 bg-white rounded border">
                                                                <div className="flex items-center gap-2">
                                                                    <AlertCircle className="h-4 w-4 text-blue-500" />
                                                                    <span className="font-medium">Giao dịch #{complain.Trading.id}</span>
                                                                </div>
                                                                <div className="ml-6 space-y-1">
                                                                    <div>Số lượng: {complain.Trading.trading_quantity} cây</div>
                                                                    <div>Ngày chuyển: {new Date(complain.Trading.transfer_date).toLocaleDateString('vi-VN')}</div>
                                                                    <div>Nội dung: {complain.Trading.transfer_content}</div>
                                                                    {complain.Trading.transfer_image && (
                                                                        <div>
                                                                            <a
                                                                                href={complain.Trading.transfer_image}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className="text-blue-600 hover:underline text-sm"
                                                                            >
                                                                                Xem hình ảnh chuyển khoản
                                                                            </a>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <Dialog open={!!noteTarget} onOpenChange={(v) => !v && setNoteTarget(null)}>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>Ghi diễn biến xử lý #{noteTarget?.id}</DialogTitle>
                                <DialogDescription>
                                    Ghi lại việc đã làm (gọi điện, đối chiếu sao kê…). Khiếu nại sẽ tự chuyển sang "Đang xử lý".
                                </DialogDescription>
                            </DialogHeader>
                            <Textarea
                                rows={4}
                                maxLength={1000}
                                value={noteText}
                                onChange={(e) => setNoteText(e.target.value)}
                                placeholder="Đã gọi điện cho người bán, đang đối chiếu sao kê…"
                            />
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setNoteTarget(null)}>Hủy</Button>
                                <Button
                                    disabled={noteText.trim().length < 5 || noteMutation.isPending}
                                    onClick={() => noteTarget && noteMutation.mutate({ complain_id: noteTarget.id, note: noteText.trim() })}
                                >
                                    Lưu diễn biến
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={!!closeTarget} onOpenChange={(v) => !v && setCloseTarget(null)}>
                        <DialogContent className="max-w-md">
                            <DialogHeader>
                                <DialogTitle>
                                    {closeStatus === 'resolved' ? 'Đóng khiếu nại: đã giải quyết' : 'Đóng khiếu nại: không chấp nhận'} #{closeTarget?.id}
                                </DialogTitle>
                                <DialogDescription>
                                    Bắt buộc ghi kết quả xử lý — khách hàng và người bán đều đọc được nội dung này.
                                </DialogDescription>
                            </DialogHeader>
                            {closeStatus === 'resolved' && closeTarget?.Trading?.status === 'trading' && (
                                <p className="rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                                    Giao dịch này vẫn đang chờ xác nhận. Nếu khiếu nại đúng, hãy dùng nút
                                    <b> "Xác nhận cho người mua & chuyển cây" </b>
                                    để chuyển quyền sở hữu, rồi mới đóng khiếu nại.
                                </p>
                            )}
                            <Textarea
                                rows={4}
                                maxLength={2000}
                                value={resolutionText}
                                onChange={(e) => setResolutionText(e.target.value)}
                                placeholder="Ví dụ: Đã đối chiếu sao kê, tiền về đúng nội dung chuyển khoản. Đã chuyển quyền sở hữu cây cho người mua."
                            />
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setCloseTarget(null)}>Hủy</Button>
                                <Button
                                    className={closeStatus === 'resolved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}
                                    disabled={resolutionText.trim().length < 10 || closeMutation.isPending}
                                    onClick={() => closeTarget && closeMutation.mutate({
                                        complain_id: closeTarget.id,
                                        status: closeStatus,
                                        resolution: resolutionText.trim(),
                                    })}
                                >
                                    {closeStatus === 'resolved' ? 'Đóng: đã giải quyết' : 'Đóng: không chấp nhận'}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>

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
