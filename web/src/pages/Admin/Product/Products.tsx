import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productsApi } from "@/lib/api";
import purify from "../../../lib/sanitize";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProductAction from "./ProductAction";
import { CheckCircle2, Plus, XCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Edit, Trash2, Eye } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useRefreshOnMount } from "@/hooks/useRefreshOnMount";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";

const renderDescription = (html: string) => {
  if (!html) return "-";
  return (
    <div
      className="prose prose-sm dark:prose-invert max-w-none"
      dangerouslySetInnerHTML={{ __html: purify(html) }}
    />
  );
};

export default function ProductsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const isProvider = user?.role === "provider";
  const canManageApproval = hasPermission("products.approve");
  const canManageProductCommission = hasPermission("products.manage_commission") || hasPermission("commissions.manage");
  const canManageProductVisibility = hasPermission("products.manage_visibility");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [isSold, setIsSold] = useState<string>("unsold");
  const [approvalFilter, setApprovalFilter] = useState<string>("all");
  const [ageFilter, setAgeFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  useRefreshOnMount(['products']);

  const filterByAge = (product: any, age: string): boolean => {
    if (age === "all") return true;
    const productAge = product.age ?? 0;
    const ageNum = parseInt(age);
    return productAge === ageNum;
  };

  const { data: productsData, isLoading } = useQuery({
    queryKey: ["products", user?.role, page, search, typeFilter, isSold, approvalFilter, ageFilter],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...(typeFilter && typeFilter !== "all" && { type: typeFilter }),
        ...(approvalFilter !== "all" && { approval_status: approvalFilter }),
      };

      if (isProvider) {
        return await productsApi.getProviderProducts(params);
      }

      if (approvalFilter !== "all") {
        return await productsApi.getAllProduct(params);
      }

      if (isSold === "sold") {
        return await productsApi.getAllProductSold(params);
      } else {
        return await productsApi.getAllProductUnSold(params);
      }
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: number) => {
      return await productsApi.deleteProduct(id);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products", page, search, typeFilter, isSold, approvalFilter] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t("admin.products.deleteSuccess") });
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const updateApprovalMutation = useMutation({
    mutationFn: async ({ id, approval_status }: { id: number; approval_status: "approved" | "rejected" }) => {
      return await productsApi.updateProductApproval(id, { approval_status });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: res?.message || "Cập nhật trạng thái duyệt thành công" });
    },
    onError: (error: any) => {
      toast({
        title: "Không thể cập nhật trạng thái duyệt",
        description: error?.response?.data?.message || error?.message,
        variant: "destructive",
      });
    },
  });

  const updateVisibilityMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) => {
      return await productsApi.updateProduct(id, { is_active });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast({ title: "Cập nhật hiển thị sản phẩm thành công" });
    },
    onError: (error: any) => {
      toast({
        title: "Không thể cập nhật hiển thị",
        description: error?.response?.data?.message || error?.message,
        variant: "destructive",
      });
    },
  });

  const handleEdit = (product: any) => {
    setEditingProduct(product);
    setIsCreateOpen(true);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const parseImages = (product: any): string[] => {
    if (!product) return [];
    const raw = product.images;
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      if (typeof raw === "string") {
        try {
          return raw
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        } catch (e) {
          return [raw];
        }
      }
    }
    return [];
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleString("vi-VN");
    } catch (e) {
      return String(iso);
    }
  };

  const renderApprovalBadge = (status?: string) => {
    if (status === "pending") {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">{t("admin.approval.pending")}</Badge>;
    }
    if (status === "rejected") {
      return <Badge variant="destructive">{t("admin.approval.rejected")}</Badge>;
    }
    return <Badge variant="default" className="bg-green-600 hover:bg-green-600">{t("admin.approval.approved")}</Badge>;
  };

  const products = productsData?.data?.products || [];
  const pagination = productsData?.data?.pagination;

  const allProducts = productsData?.data?.products || [];
  const uniqueAges = Array.from(new Set(allProducts.map((p: any) => p.age).filter((age: any) => age !== null && age !== undefined))).sort((a: any, b: any) => a - b);

  const filteredProducts = products.filter((product: any) => filterByAge(product, ageFilter));

  return (
    <div className="space-y-6">
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl">{t("admin.products.detailTitle")}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            {selectedProduct ? (
              <div className="space-y-6 p-6">
                <div>
                  <h3 className="font-semibold text-lg mb-3">Hình ảnh sản phẩm</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {parseImages(selectedProduct).length > 0 ? (
                      parseImages(selectedProduct).map((src: string, idx: number) => (
                        <div key={idx} className="relative group overflow-hidden rounded-lg border">
                          <img
                            src={src}
                            alt={`${selectedProduct.name}-${idx}`}
                            className="w-full h-40 object-cover hover:scale-105 transition-transform duration-200"
                          />
                        </div>
                      ))
                    ) : (
                      <div className="col-span-full w-full h-40 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center border-2 border-dashed">
                        <span className="text-muted-foreground">Không có hình ảnh</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h2 className="text-3xl font-bold text-gray-900 mb-1">{selectedProduct.name}</h2>
                      <p className="text-sm text-muted-foreground">{selectedProduct.slug}</p>
                    </div>
                    <Badge variant={selectedProduct.is_active ? "default" : "secondary"} className="text-base px-3 py-1">
                      {selectedProduct.is_active ? "Hoạt động" : "Không hoạt động"}
                    </Badge>
                  </div>
                  <div className="mb-3">{renderApprovalBadge(selectedProduct.approval_status)}</div>
                  <div className="mb-3">
                    <p className="text-xs text-muted-foreground mb-1">Giá bán</p>
                    <span className="text-3xl font-bold text-green-600">{formatPrice(selectedProduct.price)}</span>
                  </div>
                  {selectedProduct.description && (
                    <div className="text-sm text-gray-700 mt-3">
                      {renderDescription(selectedProduct.description)}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg border-b pb-2">Thông tin cơ bản</h3>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Số lượng</span>
                        <span className="text-lg font-semibold text-gray-900">{selectedProduct.stock ?? "-"}</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Giá nhập</span>
                        <span className="text-sm font-semibold text-gray-900">
                          {selectedProduct.import_price ? formatPrice(selectedProduct.import_price) : "-"}
                        </span>
                      </div>

                      {canManageProductCommission && (
                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <span className="text-sm font-medium text-gray-600">Hoa hồng (%)</span>
                          <span className="text-sm font-semibold text-blue-600">
                            {selectedProduct.commission_percent ?? "-"}%
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Trạng thái</span>
                        <span className="text-sm font-semibold text-gray-900">{selectedProduct.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg border-b pb-2">Thông tin chăm sóc</h3>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Tuổi (năm)</span>
                        <span className="text-lg font-semibold text-gray-900">{selectedProduct.age ?? "-"}</span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-600">Ngày sinh</span>
                        <span className="text-sm font-semibold text-gray-900">
                          {selectedProduct.birth_date ? new Date(selectedProduct.birth_date).toLocaleDateString("vi-VN") : "-"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <span className="text-sm font-medium text-gray-600">Phí chăm sóc/năm</span>
                        <span className="text-sm font-semibold text-blue-700">
                          {selectedProduct.care_fee_per_year ? formatPrice(selectedProduct.care_fee_per_year) : "-"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                        <span className="text-sm font-medium text-gray-600">Phí đảm bảo/năm</span>
                        <span className="text-sm font-semibold text-orange-700">
                          {selectedProduct.insurance_fee_per_year ? formatPrice(selectedProduct.insurance_fee_per_year) : "-"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-50 border border-purple-200 p-6 rounded-lg">
                  <h3 className="font-semibold text-lg text-purple-900 mb-4">Thông tin camera</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-purple-700 uppercase">URL Camera</label>
                      <p className="text-sm font-mono text-gray-900 mt-1 break-all">{selectedProduct.camera_url ?? "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-purple-700 uppercase">Username</label>
                      <p className="text-sm font-mono text-gray-900 mt-1">{selectedProduct.camera_username ?? "-"}</p>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-semibold text-purple-700 uppercase">Password</label>
                      <p className="text-sm font-mono text-gray-900 mt-1">{"•".repeat(selectedProduct.camera_password?.length || 0) || "-"}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">{t("admin.products.noSelected")}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("admin.products.title")}</h1>
          <p className="text-muted-foreground">{t("admin.products.description")}</p>
        </div>

      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.products.filters.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("admin.products.filters.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            {!isProvider && (
              <Select value={isSold} onValueChange={setIsSold}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder={t("admin.products.filters.soldStatusPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unsold">{t("admin.products.filters.unsold")}</SelectItem>
                  <SelectItem value="sold">{t("admin.products.filters.sold")}</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Select value={approvalFilter} onValueChange={(value) => {
              setApprovalFilter(value);
              setPage(1);
            }}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t("admin.approval.filterPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.approval.allStatuses")}</SelectItem>
                <SelectItem value="pending">{t("admin.approval.pending")}</SelectItem>
                <SelectItem value="approved">{t("admin.approval.approved")}</SelectItem>
                <SelectItem value="rejected">{t("admin.approval.rejected")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      {uniqueAges.length > 0 && (
        <div className="mb-6 overflow-x-auto">
          <Tabs value={ageFilter} onValueChange={setAgeFilter}>
            <TabsList className="inline-flex gap-1 w-max md:grid md:w-full md:gap-2" style={{ gridTemplateColumns: uniqueAges.length > 0 ? `repeat(auto-fit, minmax(100px, 1fr))` : undefined }}>
              <TabsTrigger value="all" className="whitespace-nowrap">{t("common.all")} ({products.length})</TabsTrigger>
              {uniqueAges.map((age: any) => {
                const count = products.filter((p: any) => p.age === age).length;
                return (
                  <TabsTrigger key={age} value={age.toString()} className="whitespace-nowrap">
                    {age} {t("admin.products.yearsOld")} ({count})
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.products.listTitle")}</CardTitle>
          <CardDescription>
            {pagination && t("admin.products.showing", { count: filteredProducts.length, total: pagination.totalItems })}
          </CardDescription>
        </CardHeader>

        <CardContent>


          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{t("admin.products.noProducts")}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.products.table.product")}</TableHead>
                  <TableHead>{t("admin.products.table.description")}</TableHead>
                  <TableHead>{t("admin.products.table.image")}</TableHead>
                  <TableHead>{t("admin.products.table.status")}</TableHead>
                  <TableHead>Duyệt</TableHead>
                  {canManageProductVisibility && <TableHead>Hiển thị</TableHead>}
                  <TableHead>{t("admin.products.table.price_stock")}</TableHead>
                  <TableHead>{t("admin.products.table.import_price")}</TableHead>
                  {canManageProductCommission && <TableHead>{t("admin.products.table.commissionPercent")}</TableHead>}
                  <TableHead>{t("admin.products.table.birth_date")}</TableHead>
                  <TableHead>{t("admin.products.table.age")}</TableHead>
                  <TableHead>{t("admin.products.table.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={10 + (canManageProductVisibility ? 1 : 0) + (canManageProductCommission ? 1 : 0)}
                      className="text-center text-sm text-muted-foreground py-8"
                    >
                      Không có sản phẩm
                    </TableCell>
                  </TableRow>
                )}

                {filteredProducts.map((product: any) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="font-medium" title={product.name}>{product?.name?.slice(0, 60)}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {product.description
                          ? (product.description.replace(/<[^>]*>/g, '').trim().slice(0, 60) + (product.description.length > 60 ? '...' : ''))
                          : '-'
                        }
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="h-16 w-36 overflow-hidden rounded bg-muted">
                        {parseImages(product)?.[0] ? (
                          <img
                            loading="lazy"
                            src={parseImages(product)[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-muted-foreground">-</div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm text-muted-foreground">{product.status}</div>
                    </TableCell>
                    <TableCell>{renderApprovalBadge(product.approval_status)}</TableCell>
                    {canManageProductVisibility && (
                      <TableCell>
                        <Switch
                          checked={Boolean(product.is_active)}
                          disabled={updateVisibilityMutation.isPending}
                          onCheckedChange={(checked) =>
                            updateVisibilityMutation.mutate({ id: product.id, is_active: checked })
                          }
                        />
                      </TableCell>
                    )}

                    <TableCell>
                      <div className="text-sm font-semibold text-green-600">{formatPrice(product.price)}</div>
                      <div className="text-xs text-muted-foreground">
                        {t("admin.products.stockLeft", { count: product.stock ?? "-" })}
                      </div>
                    </TableCell>


                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {product.import_price !== undefined && product.import_price !== null
                          ? formatPrice(product.import_price)
                          : "-"}
                      </div>
                    </TableCell>

                    {canManageProductCommission && (
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {product.commission_percent !== undefined && product.commission_percent !== null
                            ? `${product.commission_percent}%`
                            : "-"}
                        </div>
                      </TableCell>
                    )}

                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {product.birth_date ? new Date(product.birth_date).toLocaleDateString("vi-VN") : "-"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-muted-foreground">{product.age !== undefined && product.age !== null ? product.age : "-"}</div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedProduct(product);
                            setIsDetailsOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canManageApproval && product.approval_status === "pending" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Duyệt sản phẩm"
                              disabled={updateApprovalMutation.isPending}
                              onClick={() => updateApprovalMutation.mutate({ id: product.id, approval_status: "approved" })}
                            >
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Từ chối sản phẩm"
                              disabled={updateApprovalMutation.isPending}
                              onClick={() => updateApprovalMutation.mutate({ id: product.id, approval_status: "rejected" })}
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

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
        </CardContent>
      </Card>
      {confirmDeleteId !== null && (
        <div>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">{t("admin.products.deleteConfirm.title")}</h3>
              <p className="text-sm text-muted-foreground mt-2">{t("admin.products.deleteConfirm.description")}</p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
                  {t("common.cancel")}
                </Button>
                <Button
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      deleteProductMutation.mutate(confirmDeleteId, {
                        onSuccess: () => {
                          setConfirmDeleteId(null);
                          queryClient.invalidateQueries({ queryKey: ["products"] });
                          queryClient.invalidateQueries({ queryKey: ["products", page, search, typeFilter, isSold, approvalFilter] });
                        },
                      });
                    }
                  }}
                  disabled={deleteProductMutation.isPending}
                >
                  {t("common.confirm")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
