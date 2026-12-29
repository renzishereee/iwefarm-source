import React from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { bedsApi } from '@/lib/api';
import { useQueryClient, useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from 'react-i18next';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const formatNumberDisplay = (value: number): string => {
    return value.toLocaleString('vi-VN');
};

const parseFormattedNumber = (value: string): number => {
    return Number(value.replace(/\./g, ''));
};

const cellsOnlySchema = z.object({ number_cell: z.number().min(0).optional() });

const bedCreateSchema = (t: any) => z.object({
    name: z.string().min(1, t('admin.beds.validation.name')),
    garden_id: z.number().min(1, t('admin.beds.validation.garden')),
    number_cells: z.coerce.number().min(0, t('admin.beds.validation.number_cell')),
    column: z.coerce.number().min(1, t('admin.beds.validation.column')),
    status: z.string().min(1, t('admin.beds.validation.status')),
    birth_date: z.string().min(1, t('admin.beds.validation.birth_date')),
    product_name: z.string().min(1, 'Tên sản phẩm là bắt buộc'),
    product_description: z.string().min(1, 'Mô tả sản phẩm là bắt buộc'),
    product_price: z.coerce.number().min(0, 'Giá bán phải >= 0'),
    product_import_price: z.coerce.number().min(0, 'Giá nhập phải >= 0'),
    product_commission_percent: z.coerce.number().min(0, 'Hoa hồng phải >= 0').max(100, 'Hoa hồng phải <= 100'),
    is_visible: z.boolean().optional(),
    require_terms_consent: z.boolean().optional(),
    camera_url: z.string().optional().nullable(),
    camera_username: z.string().optional().nullable(),
    camera_password: z.string().optional().nullable(),
});

const bedUpdateSchema = (t: any) => z.object({
    name: z.string().min(1, t('admin.beds.validation.name')),
    garden_id: z.number().min(1, t('admin.beds.validation.garden')),
    number_cells: z.coerce.number().min(0, t('admin.beds.validation.number_cell')).optional(),
    column: z.coerce.number().min(1, t('admin.beds.validation.column')),
    status: z.string().min(1, t('admin.beds.validation.status')),
    birth_date: z.string().min(1, t('admin.beds.validation.birth_date')),
    product_name: z.string().optional(),
    product_description: z.string().optional(),
    product_price: z.coerce.number().optional(),
    product_import_price: z.coerce.number().optional(),
    product_commission_percent: z.coerce.number().optional(),
    is_visible: z.boolean().optional(),
    require_terms_consent: z.boolean().optional(),
    camera_url: z.string().optional().nullable(),
    camera_username: z.string().optional().nullable(),
    camera_password: z.string().optional().nullable(),
});

const formatDateForInput = (dateStr: string | undefined) => {
    if (!dateStr) return '';
    try {
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    } catch {
        return '';
    }
};

const getProductFromBed = (bedData: any) => {
    if (!bedData) return null;
    if (bedData.products && Array.isArray(bedData.products) && bedData.products.length > 0) {
        return bedData.products[0];
    }
    return bedData.product || null;
};

export default function BedAction({
    trigger,
    bed,
    gardens = [],
    categories = [],
    onDone,
    onlyCellsCount,
    defaultGardenId,
}: {
    trigger?: React.ReactNode;
    bed?: any;
    gardens?: any[];
    categories?: any[];
    onDone?: () => void;
    onlyCellsCount?: boolean;
    defaultGardenId?: number;
}) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const canManageProductCommission = hasPermission('products.manage_commission') || hasPermission('commissions.manage');
    const [open, setOpen] = React.useState(false);
    const [imageFiles, setImageFiles] = React.useState<File[]>([]);
    const [existingImages, setExistingImages] = React.useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const { data: bedData, isLoading } = useQuery({
        queryKey: ['bed', bed?.id],
        queryFn: () => bed?.id ? bedsApi.getBed(bed.id) : Promise.resolve(null),
        enabled: !!bed?.id && open,
    });

    const isCreating = !bed?.id;
    const currentSchema = onlyCellsCount
        ? cellsOnlySchema
        : (isCreating ? bedCreateSchema(t) : bedUpdateSchema(t));

    const currentBedData = bedData?.data?.id ? bedData.data : bed;
    const currentProduct = getProductFromBed(currentBedData);

    const form = useForm<any>({
        resolver: zodResolver(currentSchema as any),
        defaultValues: onlyCellsCount
            ? { number_cell: currentBedData?.number_cell ?? currentBedData?.total_cells ?? 0 }
            : {
                name: currentBedData?.name ?? '',
                garden_id: currentBedData?.garden_id ?? defaultGardenId ?? (gardens[0]?.id ?? 0),
                number_cells: currentBedData?.number_cells ?? currentBedData?.total_cells ?? 0,
                column: currentBedData?.column ?? 1,
                status: currentBedData?.status ?? '',
                birth_date: formatDateForInput(currentBedData?.birth_date) ?? '',
                product_name: currentProduct?.name ?? '',
                product_description: currentProduct?.description ?? '',
                product_price: currentProduct?.price ?? 0,
                product_import_price: currentProduct?.import_price ?? 0,
                product_commission_percent: currentProduct?.commission_percent ? Number(currentProduct.commission_percent) : 0,
                is_visible: currentBedData?.is_visible ?? true,
                require_terms_consent: currentProduct?.require_terms_consent ?? false,
                camera_url: currentProduct?.camera_url ?? '',
                camera_username: currentProduct?.camera_username ?? '',
                camera_password: currentProduct?.camera_password ?? '',
            },
    });

    React.useEffect(() => {
        if (bedData?.data?.id && open) {
            const updatedBed = bedData.data;
            const updatedProduct = getProductFromBed(updatedBed);

            if (updatedProduct?.images && Array.isArray(updatedProduct.images)) {
                setExistingImages(updatedProduct.images);
            } else {
                setExistingImages([]);
            }

            form.reset(onlyCellsCount
                ? { number_cell: updatedBed?.number_cell ?? updatedBed?.total_cells ?? 0 }
                : {
                    name: updatedBed?.name ?? '',
                    garden_id: updatedBed?.garden_id ?? defaultGardenId ?? (gardens[0]?.id ?? 0),
                    number_cells: updatedBed?.number_cells ?? updatedBed?.total_cells ?? 0,
                    column: updatedBed?.column ?? 1,
                    status: updatedBed?.status ?? '',
                    birth_date: formatDateForInput(updatedBed?.birth_date) ?? '',
                    product_name: updatedProduct?.name ?? '',
                    product_description: updatedProduct?.description ?? '',
                    product_price: updatedProduct?.price ?? 0,
                    product_import_price: updatedProduct?.import_price ?? 0,
                    product_commission_percent: updatedProduct?.commission_percent ? Number(updatedProduct.commission_percent) : 0,
                    is_visible: updatedBed?.is_visible ?? true,
                    require_terms_consent: updatedProduct?.require_terms_consent ?? false,
                    camera_url: updatedProduct?.camera_url ?? '',
                    camera_username: updatedProduct?.camera_username ?? '',
                    camera_password: updatedProduct?.camera_password ?? '',
                }
            );
        }
    }, [bedData?.data?.id, open]);

    const onSubmit = async (data: any) => {
        try {
            setIsSubmitting(true);
            if (bed && bed.id) {
                const payload = onlyCellsCount
                    ? { number_cell: data.number_cell !== undefined ? Number(data.number_cell) : undefined }
                    : {
                        name: data.name,
                        column: data.column !== undefined ? Number(data.column) : undefined,
                        status: data.status,
                        birth_date: data.birth_date,
                        number_cells: data.number_cells !== undefined ? Number(data.number_cells) : undefined,
                        product_name: data.product_name,
                        product_description: data.product_description,
                        product_category_id: data.product_category_id ? Number(data.product_category_id) : undefined,
                        product_price: data.product_price ? Number(data.product_price) : undefined,
                        product_import_price: data.product_import_price ? Number(data.product_import_price) : undefined,
                        ...(canManageProductCommission && data.product_commission_percent !== undefined
                            ? { product_commission_percent: Number(data.product_commission_percent) }
                            : {}),
                        is_visible: data.is_visible ?? true,
                        require_terms_consent: data.require_terms_consent || false,
                        camera_url: data.camera_url || null,
                        camera_username: data.camera_username || null,
                        camera_password: data.camera_password || null,
                    };

                const formData = new FormData();
                Object.keys(payload).forEach((key) => {
                    const value = payload[key];
                    if (value !== undefined) {
                        formData.append(key, value);
                    }
                });

                if (existingImages.length > 0) {
                    existingImages.forEach((imageUrl) => {
                        formData.append('existing_images', imageUrl);
                    });
                }

                imageFiles.forEach((file) => {
                    formData.append('images', file);
                });

                const res: any = await bedsApi.updateBed(bed.id, formData);
                const msg = res?.data?.message || res?.message;
                toast({ title: msg || t('admin.beds.updateSuccess') });
                queryClient.invalidateQueries({ queryKey: ['beds'] });
                queryClient.invalidateQueries({ queryKey: ['beds-for-beds'] });
                queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
                setOpen(false);
            } else {
                const payload = {
                    name: data.name,
                    garden_id: data.garden_id !== undefined ? Number(data.garden_id) : undefined,
                    number_cells: data.number_cells !== undefined ? Number(data.number_cells) : undefined,
                    column: data.column !== undefined ? Number(data.column) : undefined,
                    status: data.status,
                    birth_date: data.birth_date,
                    create_product: true,
                    product_name: data.product_name,
                    product_description: data.product_description,
                    product_category_id: data.product_category_id ? Number(data.product_category_id) : undefined,
                    product_price: data.product_price ? Number(data.product_price) : undefined,
                    product_import_price: data.product_import_price ? Number(data.product_import_price) : undefined,
                    ...(canManageProductCommission && data.product_commission_percent !== undefined
                        ? { product_commission_percent: Number(data.product_commission_percent) }
                        : {}),
                    is_visible: data.is_visible ?? true,
                    require_terms_consent: data.require_terms_consent || false,
                    camera_url: data.camera_url || null,
                    camera_username: data.camera_username || null,
                    camera_password: data.camera_password || null,
                };

                const formData = new FormData();
                Object.keys(payload).forEach((key) => {
                    const value = payload[key];
                    if (value !== undefined) {
                        formData.append(key, value);
                    }
                });
                imageFiles.forEach((file) => {
                    formData.append('images', file);
                });

                const res: any = await bedsApi.createBed(formData);
                const msg = res?.data?.message || res?.message;
                toast({ title: msg || t('admin.beds.createSuccess') });
                queryClient.invalidateQueries({ queryKey: ['beds'] });
                queryClient.invalidateQueries({ queryKey: ['beds-for-beds'] });
                queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
                setOpen(false);
            }
            queryClient.invalidateQueries({ queryKey: ['beds'] });
            queryClient.invalidateQueries({ queryKey: ['beds-for-beds'] });
            queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
            setImageFiles([]);
            setExistingImages([]);
            if (onDone) onDone();
            form.reset();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || t('admin.beds.saveError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async () => {
        if (!bed?.id) return;
        const ok = window.confirm(t('admin.beds.confirmDelete.message'));
        if (!ok) return;
        try {
            const res: any = await bedsApi.deleteBed(bed.id);
            const msg = res?.data?.message || res?.message;
            queryClient.invalidateQueries({ queryKey: ['beds'] });
            queryClient.invalidateQueries({ queryKey: ['beds-for-beds'] });
            queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
            toast({ title: msg || t('admin.beds.deleteSuccess') });
            setOpen(false);
            if (onDone) onDone();
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || t('admin.beds.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || <Button className="bg-gradient-primary">{t('admin.beds.add')}</Button>}
            </DialogTrigger>

            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="sticky top-0 bg-white z-10">
                    <DialogTitle>{bed ? t('admin.beds.updateTitle') : t('admin.beds.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-6">
                        {onlyCellsCount ? (
                            <FormField control={form.control} name="number_cells" render={({ field }: any) => (
                                <FormItem>
                                    <FormLabel>{t('admin.beds.fields.number_cell')}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            value={field.value ?? ''}
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                field.onChange(v === '' ? undefined : Number(v));
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        ) : (
                            <>
                                <FormField control={form.control} name="name" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.beds.fields.name')}</FormLabel>
                                        <FormControl>
                                            <Input {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                {gardens && gardens.length > 0 && (
                                    <FormField control={form.control} name="garden_id" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.beds.fields.garden')}</FormLabel>
                                            <FormControl>
                                                <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={String(field.value || '')} disabled={!!bed}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t('admin.beds.fields.chooseGarden')} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {gardens.map((g: any) => (
                                                            <SelectItem key={g.id} value={String(g.id)}>{g.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                )}

                                {!bed && (
                                    <FormField control={form.control} name="number_cells" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                {t('admin.beds.fields.number_cell')}
                                                <span className="text-xs text-muted-foreground ml-2">(Chỉ khi tạo mới)</span>
                                            </FormLabel>
                                            <FormControl>
                                                <Input type="number" value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                )}

                                {bed && (
                                    <FormField control={form.control} name="number_cells" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.beds.fields.number_cell')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    value={field.value ?? ''}
                                                    disabled
                                                    className="bg-muted cursor-not-allowed"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                )}

                                <FormField control={form.control} name="column" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.beds.fields.column')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                value={field.value ?? ''}
                                                min={1}
                                                disabled={!!bed}
                                                className={bed ? 'bg-muted cursor-not-allowed' : ''}
                                                onChange={(e) => field.onChange(e.target.value === '' ? undefined : Number(e.target.value))}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <FormField control={form.control} name="status" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.beds.fields.status')}</FormLabel>
                                        <FormControl>
                                            <Input {...field} placeholder="Nhập trạng thái" />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <FormField control={form.control} name="birth_date" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>
                                            {t('admin.beds.fields.birth_date')}
                                            <span className="text-xs text-muted-foreground ml-2">(Tuổi sẽ được tính tự động)</span>
                                        </FormLabel>
                                        <FormControl>
                                            <Input
                                                type="date"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <FormField control={form.control} name="is_visible" render={({ field }) => (
                                    <FormItem className="rounded-md border p-3">
                                        <div className="flex items-start gap-3">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value ?? true}
                                                    onCheckedChange={field.onChange}
                                                />
                                            </FormControl>
                                            <div className="space-y-1 leading-none">
                                                <FormLabel className="cursor-pointer">Hiển thị luống trên cửa hàng</FormLabel>
                                                <p className="text-sm text-muted-foreground">
                                                    Tắt để ẩn khỏi trang khách hàng; luống vẫn còn trong dashboard để quản lý và bật lại.
                                                </p>
                                            </div>
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <div className="border-t pt-4 mt-4">
                                    <h3 className="font-semibold mb-4">Thông tin sản phẩm</h3>

                                    <FormField control={form.control} name="product_name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.name', 'Tên sản phẩm')}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="Nhập tên sản phẩm" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <FormField control={form.control} name="product_description" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.description', 'Mô tả')}</FormLabel>
                                            <FormControl>
                                                <div>
                                                    <style>{`.ba-quill-wrapper .ql-toolbar{position:sticky;top:0;z-index:10;background:var(--background);} .ba-quill-wrapper .ql-container{height:calc(100% - 42px);} .ba-quill-wrapper .ql-editor{min-height:calc(100% - 42px);overflow:auto;}`}</style>
                                                    <div className="ba-quill-wrapper h-[300px] rounded border">
                                                        <ReactQuill
                                                            value={field.value ?? ''}
                                                            onChange={(val) => field.onChange(val)}
                                                            theme="snow"
                                                            className="h-full bg-white dark:bg-slate-900"
                                                            style={{ height: '100%' }}
                                                        />
                                                    </div>
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <div className="grid grid-cols-2 gap-4">
                                        <FormField control={form.control} name="product_price" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('admin.products.fields.price', 'Giá bán')}</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="text"
                                                        inputMode="numeric"
                                                        placeholder="0"
                                                        value={formatNumberDisplay(field.value ?? 0)}
                                                        onChange={(e) => {
                                                            const parsed = parseFormattedNumber(e.target.value);
                                                            field.onChange(parsed || 0);
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />

                                        <FormField control={form.control} name="product_import_price" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('admin.products.fields.import_price', 'Giá nhập')}</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        type="text"
                                                        inputMode="numeric"
                                                        placeholder="0"
                                                        value={formatNumberDisplay(field.value ?? 0)}
                                                        onChange={(e) => {
                                                            const parsed = parseFormattedNumber(e.target.value);
                                                            field.onChange(parsed || 0);
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>

                                    {canManageProductCommission && (
                                        <FormField control={form.control} name="product_commission_percent" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('admin.products.fields.commission', 'Hoa hồng (%)')}</FormLabel>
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
                                        )} />
                                    )}

                                    <FormItem>
                                        <FormLabel>{t('admin.products.fields.images', 'Ảnh sản phẩm')}</FormLabel>
                                        <FormControl>
                                            <Input
                                                type="file"
                                                multiple
                                                accept="image/*"
                                                onChange={(e) => {
                                                    if (e.target.files) {
                                                        setImageFiles(Array.from(e.target.files));
                                                    }
                                                }}
                                            />
                                        </FormControl>

                                        {existingImages.length > 0 && (
                                            <div className="mt-3">
                                                <p className="text-sm font-medium text-gray-600 mb-2">Ảnh hiện tại:</p>
                                                <div className="grid grid-cols-4 gap-2">
                                                    {existingImages.map((imageUrl, idx) => (
                                                        <div key={`existing-${idx}`} className="relative group">
                                                            <img
                                                                src={imageUrl}
                                                                alt={`Existing ${idx}`}
                                                                className="w-full h-24 object-cover rounded border border-green-300"
                                                            />
                                                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                                onClick={() => {
                                                                    setExistingImages(existingImages.filter((_, i) => i !== idx));
                                                                }}
                                                            >
                                                                <span className="text-white text-sm font-semibold">Xóa</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {imageFiles.length > 0 && (
                                            <div className="mt-3">
                                                <p className="text-sm font-medium text-gray-600 mb-2">Ảnh mới:</p>
                                                <div className="grid grid-cols-4 gap-2">
                                                    {imageFiles.map((file, idx) => (
                                                        <div key={`new-${idx}`} className="relative group">
                                                            <img
                                                                src={URL.createObjectURL(file)}
                                                                alt={`Preview ${idx}`}
                                                                className="w-full h-24 object-cover rounded border border-blue-300"
                                                            />
                                                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                                                onClick={() => {
                                                                    setImageFiles(imageFiles.filter((_, i) => i !== idx));
                                                                }}
                                                            >
                                                                <span className="text-white text-sm font-semibold">Xóa</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <FormMessage />
                                    </FormItem>

                                    <FormField control={form.control} name="require_terms_consent" render={({ field }) => (
                                        <FormItem className="flex items-center space-x-2 mt-4">
                                            <FormControl>
                                                <Checkbox
                                                    checked={field.value}
                                                    onCheckedChange={field.onChange}
                                                />
                                            </FormControl>
                                            <FormLabel className="cursor-pointer">Yêu cầu xác nhận điều khoản sử dụng</FormLabel>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <div className="border-t pt-4 mt-4">
                                        <h3 className="font-semibold mb-4">Cài đặt camera</h3>

                                        <FormField control={form.control} name="camera_url" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>URL Camera</FormLabel>
                                                <FormControl>
                                                    <Input {...field} placeholder="Nhập URL camera" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />

                                        <FormField control={form.control} name="camera_username" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Tên đăng nhập camera</FormLabel>
                                                <FormControl>
                                                    <Input {...field} placeholder="Nhập tên đăng nhập" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />

                                        <FormField control={form.control} name="camera_password" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Mật khẩu camera</FormLabel>
                                                <FormControl>
                                                    <Input {...field} type="password" placeholder="Nhập mật khẩu" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />
                                    </div>
                                </div>
                            </>
                        )}

                        <div className="flex justify-end space-x-2">
                            {bed && bed.id && (
                                <Button variant="outline" onClick={handleDelete} disabled={isSubmitting}>
                                    {t('admin.beds.delete')}
                                </Button>
                            )}
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? t('common.loading') : t('admin.beds.save')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
