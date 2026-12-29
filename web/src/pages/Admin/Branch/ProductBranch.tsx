import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { branchProductsApi, branchesApi, productsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Search, Edit, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

const productSchema = z.object({
    processed_ginseng_product_id: z.coerce.number().min(1, 'Sản phẩm là bắt buộc'),
    init_selling_price: z.coerce.number().min(0, 'Giá bán phải >= 0'),
    import_price: z.coerce.number().min(0, 'Giá nhập phải >= 0'),
    stock: z.coerce.number().min(0, 'Số lượng phải >= 0'),
    percent_discount: z.coerce.number().min(0, 'Chiết khấu phải >= 0').max(100, 'Chiết khấu phải <= 100').optional(),
    commission_percent: z.coerce.number().min(0, 'Hoa hồng phải >= 0').max(100, 'Hoa hồng phải <= 100'),
    is_available: z.boolean().optional(),
    is_active: z.boolean().optional(),
});

export default function ProductBranchPage(): JSX.Element {
    const navigate = useNavigate();
    const { branchId } = useParams<{ branchId: string }>();
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [selectedBranchId, setSelectedBranchId] = useState<string>(branchId || '');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [productToDelete, setProductToDelete] = useState<any>(null);

    const form = useForm<any>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            processed_ginseng_product_id: 0,
            init_selling_price: 0,
            import_price: 0,
            stock: 0,
            percent_discount: 0,
            commission_percent: 0,
            is_available: true,
            is_active: true,
        },
    });

    const { data: branchData } = useQuery({
        queryKey: ['branch', selectedBranchId],
        queryFn: () => selectedBranchId ? branchesApi.getBranchById(Number(selectedBranchId)) : Promise.resolve(null),
        enabled: !!selectedBranchId,
    });

    const { data: branchesData } = useQuery({
        queryKey: ['branches'],
        queryFn: () => branchesApi.getBranches({ limit: 100 }),
    });

    const { data: productsData, isLoading } = useQuery({
        queryKey: ['branchProducts', selectedBranchId, page, search],
        queryFn: async () => {
            if (!selectedBranchId) {
                const response = await branchProductsApi.getBranchProducts({
                    page,
                    limit: 10,
                });
                return response;
            } else {
                const response = await branchProductsApi.getBranchProducts({
                    page,
                    limit: 10,
                    branch_id: Number(selectedBranchId)
                });
                return response;
            }
        },
        enabled: true,
    });

    const { data: availableProductsData } = useQuery({
        queryKey: ['productsNotInBranch', selectedBranchId],
        queryFn: () => selectedBranchId
            ? branchProductsApi.getProductsNotInBranch(Number(selectedBranchId), { page: 1, limit: 100 })
            : Promise.resolve(null),
        enabled: !!selectedBranchId,
    });

    const addProductMutation = useMutation({
        mutationFn: async (data: any) =>
            selectedBranchId ? branchProductsApi.addProductToBranch(Number(selectedBranchId), data) : Promise.reject(),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['branchProducts'] });
            setIsDialogOpen(false);
            form.reset();
            const msg = res?.message || t('common.success');
            toast({ title: msg });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message;
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateProductMutation = useMutation({
        mutationFn: async (data: any) =>
            selectedBranchId ? branchProductsApi.updateProductInBranch(Number(selectedBranchId), editingProduct.id, data) : Promise.reject(),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['branchProducts'] });
            setIsDialogOpen(false);
            setEditingProduct(null);
            form.reset();
            const msg = res?.message || t('common.success');
            toast({ title: msg });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message;
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const deleteProductMutation = useMutation({
        mutationFn: async (productId: number) =>
            selectedBranchId ? branchProductsApi.removeProductFromBranch(Number(selectedBranchId), productId) : Promise.reject(),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['branchProducts'] });
            setDeleteDialogOpen(false);
            setProductToDelete(null);
            const msg = res?.message || t('common.success');
            toast({ title: msg });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message;
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
            setDeleteDialogOpen(false);
            setProductToDelete(null);
        },
    });

    const onSubmit = (data: any) => {
        if (editingProduct) {
            updateProductMutation.mutate(data);
        } else {
            addProductMutation.mutate(data);
        }
    };

    const handleEdit = (product: any) => {
        setEditingProduct(product);
        form.reset({
            processed_ginseng_product_id: product.processed_ginseng_product_id,
            init_selling_price: product.init_selling_price,
            import_price: product.import_price,
            stock: product.stock,
            percent_discount: product.percent_discount || 0,
            commission_percent: Number(product.commission_percent),
            is_available: product.is_available,
            is_active: product.is_active,
        });
        setIsDialogOpen(true);
    };

    const handleAddNew = () => {
        setEditingProduct(null);
        form.reset();
        setIsDialogOpen(true);
    };

    const products = productsData?.data?.products || [];
    let availableProducts: any[] = [];

    if (availableProductsData?.data) {
        if (Array.isArray(availableProductsData.data)) {
            availableProducts = availableProductsData.data;
        } else if (availableProductsData.data.data && Array.isArray(availableProductsData.data.data)) {
            availableProducts = availableProductsData.data.data;
        } else if (availableProductsData.data.products && Array.isArray(availableProductsData.data.products)) {
            availableProducts = availableProductsData.data.products;
        }
    }
    const pagination = productsData?.data?.pagination;
    const branch = branchData?.data;
    const allBranches = branchesData?.data?.branches || [];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">
                    Quản lý sản phẩm chi nhánh
                </h1>
                <p className="text-muted-foreground">
                    Xem và quản lý sản phẩm của các chi nhánh
                </p>
            </div>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex items-end gap-4">
                        <div className="flex-1 max-w-xs">
                            <label className="text-sm font-medium mb-2 block">Chọn chi nhánh</label>
                            <Select value={selectedBranchId || 'all'} onValueChange={(val) => {
                                setSelectedBranchId(val === 'all' ? '' : val);
                                setPage(1);
                            }}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Chọn chi nhánh" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tất cả chi nhánh</SelectItem>
                                    {allBranches.map((b: any) => (
                                        <SelectItem key={b.id} value={String(b.id)}>
                                            {b.name} - {b.code}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {selectedBranchId && (
                            <Dialog open={isDialogOpen} onOpenChange={(open) => {
                                setIsDialogOpen(open);
                                if (!open) {
                                    setEditingProduct(null);
                                    form.reset();
                                }
                            }}>
                                <DialogTrigger asChild>
                                    <Button className="bg-gradient-primary" onClick={handleAddNew}>
                                        <Plus className="mr-2 h-4 w-4" />
                                        Thêm sản phẩm
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>
                                            {editingProduct ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
                                        </DialogTitle>
                                    </DialogHeader>

                                    <Form {...form}>
                                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                            <FormField
                                                control={form.control}
                                                name="processed_ginseng_product_id"
                                                render={({ field }) => {
                                                    return (
                                                        <FormItem>
                                                            <FormLabel>Sản phẩm</FormLabel>
                                                            {editingProduct ? (
                                                                <div className="px-3 py-2 border rounded bg-muted">
                                                                    {editingProduct?.product?.name || 'Không tìm thấy sản phẩm'}
                                                                </div>
                                                            ) : (
                                                                <Select
                                                                    onValueChange={(v) => field.onChange(Number(v))}
                                                                    value={String(field.value || '')}
                                                                >
                                                                    <SelectTrigger>
                                                                        <SelectValue placeholder="Chọn sản phẩm" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        {availableProducts.map((p: any) => (
                                                                            <SelectItem key={p.id} value={String(p.id)}>
                                                                                {p.name}
                                                                            </SelectItem>
                                                                        ))}
                                                                    </SelectContent>
                                                                </Select>
                                                            )}
                                                            <FormMessage />
                                                        </FormItem>
                                                    );
                                                }}
                                            />

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={form.control}
                                                    name="init_selling_price"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Giá bán</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    value={field.value ?? ''}
                                                                    onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                                                    placeholder="0"
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                <FormField
                                                    control={form.control}
                                                    name="import_price"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Giá nhập</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    value={field.value ?? ''}
                                                                    onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                                                    placeholder="0"
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <FormField
                                                    control={form.control}
                                                    name="stock"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Số lượng</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    value={field.value ?? ''}
                                                                    onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                                                    placeholder="0"
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />

                                                <FormField
                                                    control={form.control}
                                                    name="percent_discount"
                                                    render={({ field }) => (
                                                        <FormItem>
                                                            <FormLabel>Chiết khấu (%)</FormLabel>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    value={field.value ?? ''}
                                                                    onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                                                    placeholder="0"
                                                                    step="0.01"
                                                                    min="0"
                                                                    max="100"
                                                                />
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>

                                            <FormField
                                                control={form.control}
                                                name="commission_percent"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormLabel>Hoa hồng (%)</FormLabel>
                                                        <FormControl>
                                                            <Input
                                                                type="number"
                                                                value={field.value ?? ''}
                                                                onChange={(e) => field.onChange(e.target.value === '' ? 0 : Number(e.target.value))}
                                                                placeholder="0"
                                                                step="0.01"
                                                                min="0"
                                                                max="100"
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />

                                            <div className="flex justify-end space-x-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    onClick={() => setIsDialogOpen(false)}
                                                >
                                                    Hủy
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    disabled={addProductMutation.isPending || updateProductMutation.isPending}
                                                >
                                                    {addProductMutation.isPending || updateProductMutation.isPending ? 'Đang lưu...' : 'Lưu'}
                                                </Button>
                                            </div>
                                        </form>
                                    </Form>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Danh sách sản phẩm</CardTitle>
                    <CardDescription>
                        {selectedBranchId ? `Chi nhánh: ${branch?.name}` : 'Tất cả chi nhánh'} - Tổng cộng: {pagination?.totalItems || 0} sản phẩm
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            Chưa có sản phẩm nào
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Hình ảnh</TableHead>
                                        <TableHead>Tên sản phẩm</TableHead>
                                        <TableHead>Chi nhánh</TableHead>
                                        <TableHead>Giá bán</TableHead>
                                        <TableHead>Giá bán sau chiết khấu</TableHead>
                                        <TableHead>Giá nhập</TableHead>
                                        <TableHead>Số lượng</TableHead>
                                        <TableHead>Chiết khấu (%)</TableHead>
                                        <TableHead>Hoa hồng (%)</TableHead>
                                        <TableHead>Trạng thái</TableHead>
                                        <TableHead>Hành động</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {products.map((product: any) => (
                                        <TableRow key={product.id}>
                                            <TableCell>
                                                {product.product?.images && product.product.images.length > 0 && (
                                                    <img
                                                        src={product.product.images[0]}
                                                        alt={product.product.name}
                                                        className="h-12 w-12 object-cover rounded"
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                <div>{product.product?.name}</div>
                                                <div className="text-sm text-muted-foreground">
                                                    {product.product?.slug}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    <div className="font-medium">{product.Branch?.name}</div>
                                                    <div className="text-xs text-muted-foreground">{product.Branch?.code}</div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {new Intl.NumberFormat('vi-VN', {
                                                    style: 'currency',
                                                    currency: 'VND',
                                                }).format(product.init_selling_price)}
                                            </TableCell>
                                            <TableCell>
                                                {new Intl.NumberFormat('vi-VN', {
                                                    style: 'currency',
                                                    currency: 'VND',
                                                }).format(product.price)}
                                            </TableCell>
                                            <TableCell>
                                                {new Intl.NumberFormat('vi-VN', {
                                                    style: 'currency',
                                                    currency: 'VND',
                                                }).format(product.import_price)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={product.stock > 0 ? 'default' : 'destructive'}>
                                                    {product.stock}/{product.initial_stock}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {Number(product.percent_discount || 0).toFixed(2)}%
                                            </TableCell>
                                            <TableCell>
                                                {Number(product.commission_percent).toFixed(2)}%
                                            </TableCell>
                                            <TableCell>
                                                {product.is_active ? (
                                                    <Badge variant="outline">Hoạt động</Badge>
                                                ) : (
                                                    <Badge variant="secondary">Ngừng</Badge>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center space-x-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEdit(product)}
                                                        disabled={!selectedBranchId}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Dialog
                                                        open={deleteDialogOpen && productToDelete?.id === product.id}
                                                        onOpenChange={(open) => {
                                                            if (!open) {
                                                                setDeleteDialogOpen(false);
                                                                setProductToDelete(null);
                                                            }
                                                        }}
                                                    >
                                                        <DialogTrigger asChild>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setProductToDelete(product);
                                                                    setDeleteDialogOpen(true);
                                                                }}
                                                                disabled={!selectedBranchId}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </DialogTrigger>
                                                        <DialogContent className="max-w-sm">
                                                            <DialogHeader>
                                                                <DialogTitle>Xác nhận xóa</DialogTitle>
                                                            </DialogHeader>
                                                            <div className="space-y-4">
                                                                <p>
                                                                    Bạn có chắc chắn muốn xóa sản phẩm "{productToDelete?.product?.name}" khỏi chi nhánh này?
                                                                </p>
                                                                <div className="flex justify-end space-x-2">
                                                                    <Button
                                                                        variant="outline"
                                                                        onClick={() => {
                                                                            setDeleteDialogOpen(false);
                                                                            setProductToDelete(null);
                                                                        }}
                                                                    >
                                                                        Hủy
                                                                    </Button>
                                                                    <Button
                                                                        variant="destructive"
                                                                        onClick={() => deleteProductMutation.mutate(product.id)}
                                                                        disabled={deleteProductMutation.isPending}
                                                                    >
                                                                        {deleteProductMutation.isPending ? 'Đang xóa...' : 'Xóa'}
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </DialogContent>
                                                    </Dialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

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
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
