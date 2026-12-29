import SmartPagination from "@/components/ui/smart-pagination";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, Gift, Package, Plus, Search, UserCheck } from "lucide-react";
import { campaignsApi } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/utils/utils";

const statusLabels: Record<string, string> = {
    reserved: "Đang giữ suất",
    claimed: "Đã nhận cây",
    cancelled: "Đã hủy",
};

const statusVariants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
    reserved: "secondary",
    claimed: "default",
    cancelled: "outline",
};

const formatDateTime = (value?: string | null) => {
    if (!value) return "-";
    return new Date(value).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export default function FreeTreeRewardsPage() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("claimed");
    const [grantDialogOpen, setGrantDialogOpen] = useState(false);
    const [grantForm, setGrantForm] = useState({
        user_id: "",
        order_id: "",
        order_no: "",
        source_product_id: "",
        care_fee_option_id: "",
        insurance_fee_option_id: "",
    });

    useEffect(() => {
        setPage(1);
    }, [search, status]);

    const { data, isLoading } = useQuery({
        queryKey: ["admin-free-tree-rewards", page, search, status],
        queryFn: () =>
            campaignsApi.getFirstVerifiedFreeTreeRewards({
                page,
                limit: 10,
                search: search.trim() || undefined,
                status,
            }),
    });

    const rewards = data?.data?.rewards || [];
    const stats = data?.data?.stats || {};
    const pagination = data?.data?.pagination;

    const totalActiveRewards = Number(stats.reserved || 0) + Number(stats.claimed || 0);

    const parseOptionalNumber = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) return undefined;
        const number = Number(trimmed);
        return Number.isFinite(number) && number > 0 ? number : undefined;
    };

    const grantMutation = useMutation({
        mutationFn: () =>
            campaignsApi.grantFirstVerifiedFreeTree({
                user_id: Number(grantForm.user_id),
                order_id: parseOptionalNumber(grantForm.order_id),
                order_no: grantForm.order_no.trim() || undefined,
                source_product_id: parseOptionalNumber(grantForm.source_product_id),
                care_fee_option_id: parseOptionalNumber(grantForm.care_fee_option_id),
                insurance_fee_option_id: parseOptionalNumber(grantForm.insurance_fee_option_id),
            }),
        onSuccess: (res: any) => {
            toast({ title: res?.message || "Đã tặng cây backup" });
            setGrantDialogOpen(false);
            setGrantForm({
                user_id: "",
                order_id: "",
                order_no: "",
                source_product_id: "",
                care_fee_option_id: "",
                insurance_fee_option_id: "",
            });
            queryClient.invalidateQueries({ queryKey: ["admin-free-tree-rewards"] });
        },
        onError: (error: any) => {
            toast({
                title: "Không thể tặng cây backup",
                description: error?.response?.data?.message || error?.message || "Vui lòng thử lại",
                variant: "destructive",
            });
        },
    });

    const updateGrantField = (field: keyof typeof grantForm, value: string) => {
        setGrantForm((prev) => ({ ...prev, [field]: value }));
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Khách nhận cây tặng</h1>
                    <p className="text-muted-foreground">Theo dõi khách hàng đã nhận ưu đãi tặng cây sâm 1 năm.</p>
                </div>
                <Button onClick={() => setGrantDialogOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Tặng cây backup
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Tổng suất đã dùng</CardTitle>
                        <Gift className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalActiveRewards}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Đã nhận cây</CardTitle>
                        <UserCheck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{Number(stats.claimed || 0)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Đang giữ suất</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{Number(stats.reserved || 0)}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Đã hủy</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{Number(stats.cancelled || 0)}</div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Bộ lọc</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col gap-4 md:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Tìm theo tên, email, SĐT, mã đơn, tên/mã cây"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger className="w-full md:w-[220px]">
                                <SelectValue placeholder="Trạng thái" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="claimed">Đã nhận cây</SelectItem>
                                <SelectItem value="reserved">Đang giữ suất</SelectItem>
                                <SelectItem value="cancelled">Đã hủy</SelectItem>
                                <SelectItem value="all">Tất cả trạng thái</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Danh sách khách hàng</CardTitle>
                    <CardDescription>
                        {pagination ? `Hiển thị ${rewards.length}/${pagination.totalItems} lượt nhận cây` : "Danh sách lượt nhận cây"}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>ID</TableHead>
                                    <TableHead>Khách hàng</TableHead>
                                    <TableHead>Liên hệ</TableHead>
                                    <TableHead>Cây nhận</TableHead>
                                    <TableHead>Đơn hàng</TableHead>
                                    <TableHead>Giá trị ưu đãi</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead>Ngày ghi nhận</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rewards.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-8 text-center text-sm text-muted-foreground">
                                            Chưa có khách hàng phù hợp.
                                        </TableCell>
                                    </TableRow>
                                )}

                                {rewards.map((reward: any) => {
                                    const user = reward.User || {};
                                    const product = reward.Product || {};
                                    const order = reward.Order || {};

                                    return (
                                        <TableRow key={reward.id}>
                                            <TableCell>{reward.id}</TableCell>
                                            <TableCell>
                                                <div className="font-medium">{user.full_name || `User #${reward.user_id}`}</div>
                                                <div className="text-xs text-muted-foreground">ID: {reward.user_id}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div>{user.phone || "-"}</div>
                                                <div className="text-xs text-muted-foreground">{user.email || "-"}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="font-medium">{product.name || `Cây #${reward.product_id || "-"}`}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {product.code ? `${product.code} · ` : ""}
                                                    Cây tặng: 1 năm
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div>{order.order_no || (reward.order_id ? `#${reward.order_id}` : "-")}</div>
                                                {order.status && <div className="text-xs text-muted-foreground">{order.status}</div>}
                                            </TableCell>
                                            <TableCell>{formatPrice(Number(reward.discount_amount || 0))}</TableCell>
                                            <TableCell>
                                                <Badge variant={statusVariants[reward.status] || "secondary"}>
                                                    {statusLabels[reward.status] || reward.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>{formatDateTime(reward.claimed_at || reward.created_at)}</TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}

                    {pagination && pagination.totalPages > 1 && (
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

            <Dialog open={grantDialogOpen} onOpenChange={setGrantDialogOpen}>
                <DialogContent className="max-w-xl">
                    <DialogHeader>
                        <DialogTitle>Tặng cây campaign backup</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-2">
                        <div className="grid gap-2">
                            <Label htmlFor="grant-user-id">User ID *</Label>
                            <Input
                                id="grant-user-id"
                                inputMode="numeric"
                                value={grantForm.user_id}
                                onChange={(event) => updateGrantField("user_id", event.target.value)}
                                placeholder="VD: 197"
                            />
                        </div>
                        <div className="grid gap-2 md:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="grant-order-id">Order ID</Label>
                                <Input
                                    id="grant-order-id"
                                    inputMode="numeric"
                                    value={grantForm.order_id}
                                    onChange={(event) => updateGrantField("order_id", event.target.value)}
                                    placeholder="VD: 561"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="grant-order-no">Mã đơn</Label>
                                <Input
                                    id="grant-order-no"
                                    value={grantForm.order_no}
                                    onChange={(event) => updateGrantField("order_no", event.target.value)}
                                    placeholder="ORD..."
                                />
                            </div>
                        </div>
                        <div className="grid gap-2 md:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="grant-source-product">Parent product ID</Label>
                                <Input
                                    id="grant-source-product"
                                    inputMode="numeric"
                                    value={grantForm.source_product_id}
                                    onChange={(event) => updateGrantField("source_product_id", event.target.value)}
                                    placeholder="Tự chọn nếu trống"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="grant-care-fee">Care fee option</Label>
                                <Input
                                    id="grant-care-fee"
                                    inputMode="numeric"
                                    value={grantForm.care_fee_option_id}
                                    onChange={(event) => updateGrantField("care_fee_option_id", event.target.value)}
                                    placeholder="Tuỳ chọn"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="grant-insurance-fee">Insurance option</Label>
                                <Input
                                    id="grant-insurance-fee"
                                    inputMode="numeric"
                                    value={grantForm.insurance_fee_option_id}
                                    onChange={(event) => updateGrantField("insurance_fee_option_id", event.target.value)}
                                    placeholder="Tuỳ chọn"
                                />
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Chỉ dùng khi khách đã chuyển khoản/xác nhận thanh toán nhưng hệ thống không tự tặng cây. Hệ thống chỉ cấp cây sâm 1 năm và không thay đổi điểm/thanh toán.
                        </p>
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setGrantDialogOpen(false)} disabled={grantMutation.isPending}>
                                Hủy
                            </Button>
                            <Button
                                onClick={() => grantMutation.mutate()}
                                disabled={grantMutation.isPending || !grantForm.user_id.trim() || (!grantForm.order_id.trim() && !grantForm.order_no.trim())}
                            >
                                {grantMutation.isPending ? "Đang tặng..." : "Tặng cây"}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
