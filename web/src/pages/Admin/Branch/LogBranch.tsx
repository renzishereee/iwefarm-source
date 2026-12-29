import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { branchProductLogsApi, branchesApi, usersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

const LogBranch: React.FC = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const [page, setPage] = useState(1);
    const [action, setAction] = useState('');
    const [branchId, setBranchId] = useState('');
    const [actorId, setActorId] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedLog, setSelectedLog] = useState<any>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    const { data: branchesData } = useQuery({
        queryKey: ['branches'],
        queryFn: () => branchesApi.getBranches({ limit: 1000 }),
    });

    const { data: usersData } = useQuery({
        queryKey: ['users'],
        queryFn: () => usersApi.getUsers({ limit: 1000 }),
    });

    const { data: logsData, isLoading, error } = useQuery({
        queryKey: ['branchProductLogs', page, action, branchId, actorId, startDate, endDate],
        queryFn: async () => {
            try {
                const response = await branchProductLogsApi.getAllLogs({
                    page,
                    limit: 10,
                    ...(action && { action }),
                    ...(branchId && { branch_id: Number(branchId) }),
                    ...(actorId && { actor_id: Number(actorId) }),
                    ...(startDate && { start_date: startDate }),
                    ...(endDate && { end_date: endDate }),
                });
                return response;
            } catch (err: any) {
                console.error('Error fetching logs:', err);
                throw err;
            }
        },
    });

    const handleReset = () => {
        setPage(1);
        setAction('');
        setBranchId('');
        setActorId('');
        setStartDate('');
        setEndDate('');
    };

    const getActionBadge = (action: string) => {
        const actionConfig: Record<string, { label: string; variant: any }> = {
            'create': { label: 'Thêm', variant: 'default' },
            'update': { label: 'Chỉnh sửa', variant: 'secondary' },
            'delete': { label: 'Xóa', variant: 'destructive' },
            'add_product': { label: 'Thêm sản phẩm', variant: 'default' },
            'remove_product': { label: 'Xóa sản phẩm', variant: 'destructive' },
            'update_product': { label: 'Cập nhật sản phẩm', variant: 'secondary' },
        };
        const config = actionConfig[action] || { label: action, variant: 'outline' };
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const logs = logsData?.data?.logs || [];
    const pagination = logsData?.data?.pagination;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Lịch sử hành động</h1>
                <p className="text-muted-foreground">
                    Quản lý và theo dõi tất cả các hành động trong hệ thống sản phẩm chi nhánh
                </p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Bộ lọc</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div>
                                <label className="text-sm font-medium mb-2 block">Loại hành động</label>
                                <Select value={action || 'all'} onValueChange={(val) => setAction(val === 'all' ? '' : val)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Chọn hành động" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả</SelectItem>
                                        <SelectItem value="create">Thêm</SelectItem>
                                        <SelectItem value="update">Chỉnh sửa</SelectItem>
                                        <SelectItem value="delete">Xóa</SelectItem>
                                        <SelectItem value="add_product">Thêm sản phẩm</SelectItem>
                                        <SelectItem value="remove_product">Xóa sản phẩm</SelectItem>
                                        <SelectItem value="update_product">Cập nhật sản phẩm</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-2 block">Chi nhánh</label>
                                <Select value={branchId || 'all'} onValueChange={(val) => setBranchId(val === 'all' ? '' : val)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Chọn chi nhánh" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả chi nhánh</SelectItem>
                                        {branchesData?.data?.branches?.map((branch: any) => (
                                            <SelectItem key={branch.id} value={String(branch.id)}>
                                                {branch.name} - {branch.code}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-2 block">Người dùng</label>
                                <Select value={actorId || 'all'} onValueChange={(val) => setActorId(val === 'all' ? '' : val)}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Chọn người dùng" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tất cả người dùng</SelectItem>
                                        {usersData?.data?.users?.map((user: any) => (
                                            <SelectItem key={user.id} value={String(user.id)}>
                                                {user.full_name} ({user.email})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-2 block">Từ ngày</label>
                                <Input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium mb-2 block">Đến ngày</label>
                                <Input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={handleReset}>
                                Đặt lại
                            </Button>
                            <Button className="bg-gradient-primary">
                                Lọc
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Danh sách lịch sử</CardTitle>
                    <CardDescription>
                        Tổng cộng: {pagination?.totalItems || 0} mục
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            Không có dữ liệu
                        </div>
                    ) : (
                        <>
                            <div className="rounded-lg border overflow-hidden">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-muted/50">
                                            <TableHead>Thời gian</TableHead>
                                            <TableHead>Hành động</TableHead>
                                            <TableHead>Chi nhánh</TableHead>
                                            <TableHead>Người thực hiện</TableHead>
                                            <TableHead>Lý do</TableHead>
                                            <TableHead>Hành động</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {logs.map((log: any) => (
                                            <TableRow key={log.id}>
                                                <TableCell className="whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                                        <span className="text-sm">
                                                            {new Date(log.created_at).toLocaleString('vi-VN')}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    {getActionBadge(log.action)}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm">
                                                        <div className="font-medium">{log.Branch?.name}</div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {log.Branch?.code}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm">
                                                        <div className="font-medium">{log.actor?.full_name}</div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {log.actor?.email}
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="text-sm text-muted-foreground max-w-xs truncate">
                                                        {log.reason || 'N/A'}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Dialog open={isDetailsOpen && selectedLog?.id === log.id} onOpenChange={setIsDetailsOpen}>
                                                        <DialogTrigger asChild>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => setSelectedLog(log)}
                                                            >
                                                                <Eye className="h-4 w-4" />
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                                            <DialogHeader>
                                                                <DialogTitle>Chi tiết thay đổi</DialogTitle>
                                                            </DialogHeader>

                                                            <div className="space-y-6">
                                                                <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                                                                    <div>
                                                                        <p className="text-sm text-muted-foreground">Thời gian</p>
                                                                        <p className="font-medium">
                                                                            {new Date(selectedLog?.created_at).toLocaleString('vi-VN')}
                                                                        </p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-sm text-muted-foreground">Hành động</p>
                                                                        <p className="font-medium">{getActionBadge(selectedLog?.action)}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-sm text-muted-foreground">Chi nhánh</p>
                                                                        <p className="font-medium">{selectedLog?.Branch?.name}</p>
                                                                        <p className="text-xs text-muted-foreground">{selectedLog?.Branch?.code}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-sm text-muted-foreground">Người thực hiện</p>
                                                                        <p className="font-medium">{selectedLog?.actor?.full_name}</p>
                                                                        <p className="text-xs text-muted-foreground">{selectedLog?.actor?.email}</p>
                                                                    </div>
                                                                </div>

                                                                {selectedLog?.reason && (
                                                                    <div className="pb-4 border-b">
                                                                        <p className="text-sm text-muted-foreground mb-2">Lý do</p>
                                                                        <p className="font-medium">{selectedLog.reason}</p>
                                                                    </div>
                                                                )}

                                                                {selectedLog?.changed_fields && selectedLog.changed_fields.length > 0 && (
                                                                    <div className="pb-4 border-b">
                                                                        <p className="text-sm text-muted-foreground mb-2">Các trường được thay đổi</p>
                                                                        <div className="flex flex-wrap gap-2">
                                                                            {selectedLog.changed_fields.map((field: string) => (
                                                                                <Badge key={field} variant="outline">
                                                                                    {field}
                                                                                </Badge>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                {selectedLog?.old_values && selectedLog?.new_values && (
                                                                    <div className="pb-4 border-b">
                                                                        <p className="text-sm text-muted-foreground mb-3">Giá trị thay đổi</p>
                                                                        <div className="space-y-3">
                                                                            {Object.keys(selectedLog.new_values).map((key: string) => {
                                                                                const oldVal = selectedLog.old_values[key];
                                                                                const newVal = selectedLog.new_values[key];
                                                                                if (oldVal === newVal) return null;
                                                                                return (
                                                                                    <div key={key} className="grid grid-cols-2 gap-4 p-3 bg-muted rounded">
                                                                                        <div>
                                                                                            <p className="text-xs text-muted-foreground mb-1">Giá trị cũ ({key})</p>
                                                                                            <p className="font-medium text-red-600">{String(oldVal)}</p>
                                                                                        </div>
                                                                                        <div>
                                                                                            <p className="text-xs text-muted-foreground mb-1">Giá trị mới ({key})</p>
                                                                                            <p className="font-medium text-green-600">{String(newVal)}</p>
                                                                                        </div>
                                                                                    </div>
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    </div>
                                                                )}

                                                                <div className="space-y-2 text-sm">
                                                                    <div>
                                                                        <p className="text-muted-foreground mb-1">Địa chỉ IP</p>
                                                                        <p className="font-mono bg-muted p-2 rounded">{selectedLog?.ip_address}</p>
                                                                    </div>
                                                                    <div>
                                                                        <p className="text-muted-foreground mb-1">User Agent</p>
                                                                        <p className="font-mono bg-muted p-2 rounded text-xs break-words">
                                                                            {selectedLog?.user_agent}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </DialogContent>
                                                    </Dialog>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {pagination && pagination.totalPages > 1 && (
                                <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                size="sm"
              />
            </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default LogBranch;
