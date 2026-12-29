import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reconciliationApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, Link2, Ban, Loader2 } from "lucide-react";
import { formatPrice, formatDateTime } from "@/utils/utils";

interface UnmatchedTxn {
  id: number;
  transaction_date: string | null;
  content: string | null;
  code: string | null;
  reference_code: string | null;
  transfer_amount: number;
  status: "unmatched" | "matched" | "ignored";
  matched_order_id?: number | null;
}

const statusBadge = (status: string) => {
  switch (status) {
    case "matched":
      return <Badge className="bg-green-600">Đã khớp</Badge>;
    case "ignored":
      return <Badge variant="secondary">Đã bỏ qua</Badge>;
    default:
      return <Badge variant="destructive">Chưa khớp</Badge>;
  }
};

export default function UnmatchedTransactionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("unmatched");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [assignTxn, setAssignTxn] = useState<UnmatchedTxn | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["unmatched-transactions", status, search, page],
    queryFn: () => reconciliationApi.getUnmatched({ status, search, page, limit: 20 }),
  });

  const ignoreMutation = useMutation({
    mutationFn: (id: number) => reconciliationApi.ignore(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["unmatched-transactions"] });
      toast({ title: res?.message || "Đã bỏ qua giao dịch" });
    },
    onError: (err: any) =>
      toast({ title: "Lỗi", description: err?.response?.data?.message || "Không thể bỏ qua", variant: "destructive" }),
  });

  const txns: UnmatchedTxn[] = data?.data || [];
  const pagination = data?.pagination;

  const submitSearch = () => {
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Tiền về chưa khớp</h1>
        <p className="text-sm text-muted-foreground">
          Giao dịch chuyển khoản đã nhận nhưng hệ thống không tự khớp được đơn. Đối chiếu và gán tay vào đơn hàng.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Bộ lọc</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="w-full md:w-48">
            <label className="text-xs text-muted-foreground">Trạng thái</label>
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unmatched">Chưa khớp</SelectItem>
                <SelectItem value="matched">Đã khớp</SelectItem>
                <SelectItem value="ignored">Đã bỏ qua</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1">
            <label className="text-xs text-muted-foreground">Tìm theo nội dung / mã / mã tham chiếu</label>
            <div className="flex gap-2">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitSearch()}
                placeholder="VD: DOAN THI LIEN, 2816..."
              />
              <Button onClick={submitSearch} variant="secondary"><Search className="h-4 w-4" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead>Nội dung</TableHead>
                <TableHead className="text-right">Số tiền</TableHead>
                <TableHead>Mã tham chiếu</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-5 w-5 animate-spin inline" /></TableCell></TableRow>
              ) : txns.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Không có giao dịch nào</TableCell></TableRow>
              ) : (
                txns.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-mono text-xs">{t.id}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{t.transaction_date ? formatDateTime(t.transaction_date) : "—"}</TableCell>
                    <TableCell className="max-w-[280px] truncate text-sm" title={t.content || ""}>{t.content || "—"}</TableCell>
                    <TableCell className="text-right font-semibold text-green-700 whitespace-nowrap">+{formatPrice(Number(t.transfer_amount))}</TableCell>
                    <TableCell className="text-sm">{t.reference_code || t.code || "—"}</TableCell>
                    <TableCell>{statusBadge(t.status)}{t.status === "matched" && t.matched_order_id ? <span className="text-xs text-muted-foreground ml-1">#{t.matched_order_id}</span> : null}</TableCell>
                    <TableCell className="text-right">
                      {t.status === "unmatched" ? (
                        <div className="flex gap-2 justify-end">
                          <Button size="sm" onClick={() => setAssignTxn(t)}><Link2 className="h-4 w-4 mr-1" />Gán đơn</Button>
                          <Button size="sm" variant="outline" onClick={() => ignoreMutation.mutate(t.id)} disabled={ignoreMutation.isPending}>
                            <Ban className="h-4 w-4 mr-1" />Bỏ qua
                          </Button>
                        </div>
                      ) : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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

      <AssignDialog
        txn={assignTxn}
        onClose={() => setAssignTxn(null)}
        onAssigned={() => {
          setAssignTxn(null);
          queryClient.invalidateQueries({ queryKey: ["unmatched-transactions"] });
        }}
      />
    </div>
  );
}

function AssignDialog({ txn, onClose, onAssigned }: { txn: UnmatchedTxn | null; onClose: () => void; onAssigned: () => void }) {
  const { toast } = useToast();
  const [manualOrderId, setManualOrderId] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["unmatched-suggestions", txn?.id],
    queryFn: () => reconciliationApi.getSuggestions(txn!.id),
    enabled: !!txn,
  });

  const assignMutation = useMutation({
    mutationFn: (orderId: number) => reconciliationApi.assign(txn!.id, orderId),
    onSuccess: (res: any) => {
      toast({ title: res?.message || "Đã gán đơn và xác nhận thanh toán" });
      setManualOrderId("");
      onAssigned();
    },
    onError: (err: any) =>
      toast({ title: "Lỗi", description: err?.response?.data?.message || "Không thể gán đơn", variant: "destructive" }),
  });

  const suggestions = data?.data?.suggestions || [];

  return (
    <Dialog open={!!txn} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Gán giao dịch vào đơn hàng</DialogTitle>
        </DialogHeader>

        {txn && (
          <div className="text-sm bg-muted/50 rounded-md p-3 space-y-1">
            <div><span className="text-muted-foreground">Nội dung: </span>{txn.content || "—"}</div>
            <div><span className="text-muted-foreground">Số tiền: </span><b className="text-green-700">+{formatPrice(Number(txn.transfer_amount))}</b></div>
            <div><span className="text-muted-foreground">Thời gian: </span>{txn.transaction_date ? formatDateTime(txn.transaction_date) : "—"}</div>
          </div>
        )}

        <div>
          <p className="text-sm font-medium mb-2">Đơn pending cùng số tiền (chọn đúng đơn của khách):</p>
          <div className="max-h-72 overflow-auto border rounded-md">
            {isLoading ? (
              <div className="text-center py-6"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
            ) : suggestions.length === 0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground">Không có đơn pending nào trùng số tiền. Dùng ô nhập mã đơn bên dưới.</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã đơn</TableHead>
                    <TableHead>Khách</TableHead>
                    <TableHead>SĐT</TableHead>
                    <TableHead>Ngày tạo</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suggestions.map((o: any) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs">{o.order_no || o.id}</TableCell>
                      <TableCell className="text-sm">{o.customer_name || o.User?.full_name || "—"}</TableCell>
                      <TableCell className="text-sm">{o.customer_phone || o.User?.phone || "—"}</TableCell>
                      <TableCell className="text-sm whitespace-nowrap">{o.created_at ? formatDateTime(o.created_at) : "—"}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" disabled={assignMutation.isPending} onClick={() => assignMutation.mutate(o.id)}>Chọn</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="text-xs text-muted-foreground">Hoặc nhập ID đơn thủ công</label>
            <Input value={manualOrderId} onChange={(e) => setManualOrderId(e.target.value.replace(/\D/g, ""))} placeholder="VD: 12345" />
          </div>
          <Button
            disabled={!manualOrderId || assignMutation.isPending}
            onClick={() => assignMutation.mutate(Number(manualOrderId))}
          >
            {assignMutation.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
            Gán & xác nhận
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
