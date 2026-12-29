import React, { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { productsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { categoriesApi } from "@/lib/api";
import { formatDate, formatDateTime } from "@/utils/utils";

type ProductFormData = {
    name: string;
    name_en?: string;
    slug?: string;
    description?: string;
    description_en?: string;
    price: number;
    import_price?: number;
    stock: number;
    commission_percent?: number;
    care_fee_per_year?: number;
    insurance_fee_per_year?: number;
    is_active: boolean;
    status?: string;
    birth_date?: string;
    camera_url?: string;
    camera_username?: string;
    camera_password?: string;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingProduct: any | null;
    clearEditing: () => void;
    onSaved?: () => void;
};

export default function ProductAction({ open, onOpenChange, editingProduct, clearEditing, onSaved }: Props) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { hasPermission } = usePermissions();
    const canManageProductCommission = hasPermission("products.manage_commission") || hasPermission("commissions.manage");
    const canManageProductVisibility = hasPermission("products.manage_visibility");
    const productSchema = z.object({
        name: z.string().min(1, t("admin.products.validation.name")),
        name_en: z.string().optional(),
        slug: z.string().optional(),
        description: z.string().optional(),
        description_en: z.string().optional(),
        price: z.number().min(0, t("admin.products.validation.price")),
        import_price: z.number().min(0, t("admin.products.validation.importPrice")).optional(),
        stock: z.number().min(0, t("admin.products.validation.stock")),
        care_fee_per_year: z.number().min(0, t("admin.products.validation.careFee")).optional(),
        insurance_fee_per_year: z.number().min(0, t("admin.products.validation.insuranceFee")).optional(),
        commission_percent: z.preprocess(
            (v) => (v === "" ? undefined : Number(v)),
            z
                .number()
                .min(0, t("admin.products.validation.commissionMin") || "Must be >= 0")
                .max(100, t("admin.products.validation.commissionMax") || "Must be <= 100")
                .optional()
        ),
        is_active: z.boolean(),
        status: z.string().optional(),
        birth_date: z.string().optional(),
        camera_url: z.string().optional(),
        camera_username: z.string().optional(),
        camera_password: z.string().optional(),
    });

    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [existingImages, setExistingImages] = useState<Array<any>>([]);
    const [removedImages, setRemovedImages] = useState<Array<string | number>>([]);
    const MAX_PREVIEWS = 8;
    const [manualSlug, setManualSlug] = useState<boolean>(false);
    const slugify = (v: string) => {
        return v
            .normalize("NFD")
            .replace(/\p{Diacritic}/gu, "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    };

    const form = useForm<ProductFormData>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            name: "",
            name_en: "",
            slug: "",
            description: "",
            description_en: "",
            price: 0,
            import_price: 0,
            stock: 0,
            commission_percent: 0,
            care_fee_per_year: 0,
            insurance_fee_per_year: 0,
            is_active: true,
            status: "",

            birth_date: "",
            camera_url: "",
            camera_username: "",
            camera_password: "",
        },
    });

    const { data: categoriesData } = (window as any).useQuery ? (window as any).useQuery : { data: null };
    const [categories, setCategories] = useState<any[]>([]);
    const [bedStatuses, setBedStatuses] = useState<any[]>([]);
    const [bedBirthDates, setBedBirthDates] = useState<any[]>([]);

    useEffect(() => {
        let mounted = true;
        categoriesApi
            .getCategories({ limit: 200 })
            .then((res: any) => {
                if (!mounted) return;
                setCategories(res?.data?.categories || []);
            })
            .catch(() => { });
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        let mounted = true;
        productsApi
            .getBedStatuses()
            .then((res: any) => {
                if (!mounted) return;
                setBedStatuses(res?.data || res || []);
            })
            .catch(() => { });
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        let mounted = true;
        productsApi
            .getBedBirthDates()
            .then((res: any) => {
                if (!mounted) return;
                setBedBirthDates(res?.data || res || []);
            })
            .catch(() => { });
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (editingProduct) {
            form.reset({
                name: editingProduct.name,
                name_en: editingProduct.name_en || "",
                slug: editingProduct.slug,
                description: editingProduct.description || "",
                description_en: editingProduct.description_en || "",
                price: editingProduct.price,
                import_price: editingProduct.import_price || 0,
                stock: editingProduct.stock,
                care_fee_per_year: editingProduct.care_fee_per_year || 0,
                insurance_fee_per_year: editingProduct.insurance_fee_per_year || 0,
                commission_percent: editingProduct.commission_percent ?? 0,
                is_active: editingProduct.is_active,
                status: editingProduct.status || "",
                birth_date: editingProduct.birth_date || "",
                camera_url: editingProduct.camera_url || "",
                camera_username: editingProduct.camera_username || "",
                camera_password: editingProduct.camera_password || "",
            });
            setManualSlug(true);
            setExistingImages(editingProduct.images ?? []);
        } else {
            form.reset();
            setManualSlug(false);
            setExistingImages([]);
            setRemovedImages([]);
            setImageFiles([]);
            setImagePreviews([]);
        }
    }, [editingProduct]);

    const watchedName = form.watch("name");
    const watchedSlug = form.watch("slug");
    useEffect(() => {
        if (!manualSlug || !watchedSlug || watchedSlug.trim() === "") {
            const s = slugify(watchedName || "");
            form.setValue("slug", s);
        }
    }, [watchedName, manualSlug, watchedSlug]);

    useEffect(() => {
        if (open && !editingProduct) {
            form.reset();
            setImageFiles([]);
            setImagePreviews([]);
        }
    }, [open, editingProduct]);

    useEffect(() => {
        if (!imageFiles || imageFiles.length === 0) {
            setImagePreviews([]);
            return;
        }
        const readers = imageFiles.map((f) => {
            return new Promise<string>((res, rej) => {
                const r = new FileReader();
                r.onload = () => res(String(r.result));
                r.onerror = rej;
                r.readAsDataURL(f);
            });
        });
        Promise.all(readers)
            .then((urls) => setImagePreviews(urls))
            .catch(() => setImagePreviews([]));
    }, [imageFiles]);

    const createProductMutation = useMutation({
        mutationFn: async (productData: ProductFormData | FormData) => {
            if (productData instanceof FormData) {
                return await productsApi.createProductForm(productData);
            }
            return await productsApi.createProduct(productData as ProductFormData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            onOpenChange(false);
            form.reset();
            clearEditing();
            onSaved?.();
            toast({ title: t("admin.products.createSuccess") });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message || t("admin.products.createError");
            toast({ title: t("common.error"), description: msg, variant: "destructive" });
        },
    });

    const updateProductMutation = useMutation({
        mutationFn: async ({ id, productData }: { id: number; productData: Partial<ProductFormData> | FormData }) => {
            if (productData instanceof FormData) {
                return await productsApi.updateProductForm(id, productData);
            }
            return await productsApi.updateProduct(id, productData as Partial<ProductFormData>);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["products"] });
            onOpenChange(false);
            form.reset();
            clearEditing();
            onSaved?.();
            toast({ title: t("admin.products.updateSuccess") });
        },
        onError: (error: any) => {
            const msg = error?.response?.data?.message || error?.message || t("admin.products.updateError");
            toast({ title: t("common.error"), description: msg, variant: "destructive" });
        },
    });

    const onSubmit = (data: ProductFormData) => {
        console.debug("ProductAction onSubmit", { data, imageFiles, existingImages, removedImages, editingProduct });

        if (!data.slug || data.slug.trim() === "") {
            data.slug = slugify(data.name || "");
        }

        const submissionData: Partial<ProductFormData> = { ...data };
        if (!canManageProductCommission) delete submissionData.commission_percent;
        if (!canManageProductVisibility) delete submissionData.is_active;

        const existingRefs = existingImages.map((img) => img.id ?? img.url ?? img);
        if (imageFiles && imageFiles.length > 0) {
            const formData = new FormData();
            Object.keys(submissionData).forEach((key) => {
                const val: any = (submissionData as any)[key];
                if (val !== undefined && val !== null) formData.append(key, String(val));
            });
            imageFiles.forEach((f) => formData.append("images", f));
            if (removedImages.length > 0) {
                formData.append("removed_images", JSON.stringify(removedImages));
            }
            if (existingRefs.length > 0) {
                formData.append("existing_images", JSON.stringify(existingRefs));
            }

            if (editingProduct) {
                updateProductMutation.mutate({ id: editingProduct.id, productData: formData });
            } else {
                createProductMutation.mutate(formData as unknown as ProductFormData);
            }
            return;
        }

        if (editingProduct) {
            const existingRefs = existingImages.map((img) => img.id ?? img.url ?? img);
            if (removedImages.length > 0) {
                const fd = new FormData();
                Object.keys(submissionData).forEach((key) => {
                    const val: any = (submissionData as any)[key];
                    if (val !== undefined && val !== null) fd.append(key, String(val));
                });
                fd.append("removed_images", JSON.stringify(removedImages));
                if (existingRefs.length > 0) fd.append("existing_images", JSON.stringify(existingRefs));
                updateProductMutation.mutate({ id: editingProduct.id, productData: fd });
            } else {
                const payload: any = { ...submissionData };
                if (existingRefs.length > 0) payload.existing_images = existingRefs;
                updateProductMutation.mutate({ id: editingProduct.id, productData: payload });
            }
        } else {
            const payload: any = { ...submissionData };
            createProductMutation.mutate(payload);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen && (createProductMutation.isPending || updateProductMutation.isPending)) {
                    return;
                }
                onOpenChange(isOpen);
            }}
        >
            <DialogTrigger asChild>
                <Button
                    className="bg-gradient-primary"
                    onClick={() => {
                        clearEditing();
                        form.reset();
                        setImageFiles([]);
                        setImagePreviews([]);
                    }}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    {t("admin.products.fields.addProduct")}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle>{editingProduct ? t("admin.products.updateTitle") : t("admin.products.createTitle")}</DialogTitle>
                </DialogHeader>

                {!editingProduct && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 -mx-6 -mt-4 px-6 mx-0">
                        <p className="text-xs text-blue-900">
                            Hãy tạo luống trước khi tạo sản phẩm.{' '}
                            <button
                                onClick={() => navigate('/dashboard/beds')}
                                className="font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors"
                            >
                                Tạo luống
                            </button>
                        </p>
                    </div>
                )}

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col max-h-[64vh]">
                        <fieldset disabled={createProductMutation.isPending || updateProductMutation.isPending} className="contents">
                            <div className="overflow-auto px-2 py-1 space-y-4">
                                <div className="grid grid-cols-1 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.productName")}</FormLabel>
                                                <FormControl>
                                                    <Input {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="name_en"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.nameEn", "Tên tiếng Anh (English name)")}</FormLabel>
                                                <FormControl>
                                                    <Input {...field} value={field.value ?? ""} placeholder={t("admin.products.fields.nameEnPlaceholder", "Để trống sẽ hiển thị tên tiếng Việt")} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("admin.products.fields.description")}</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} rows={3} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="description_en"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("admin.products.fields.descriptionEn", "Mô tả tiếng Anh (English description)")}</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} value={field.value ?? ""} rows={3} placeholder={t("admin.products.fields.descriptionEnPlaceholder", "Để trống sẽ hiển thị mô tả tiếng Việt")} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <div>
                                    <label className="block text-sm font-medium mb-2">{t("admin.products.fields.images")}</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={(e) => {
                                            const files = e.target.files;
                                            if (!files) return;
                                            setImageFiles(Array.from(files));
                                        }}
                                    />
                                    {imagePreviews && imagePreviews.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-2 overflow-auto">
                                            {imagePreviews.slice(0, MAX_PREVIEWS).map((src, i) => (
                                                <div key={i} className="w-24 h-24 rounded overflow-hidden relative flex-shrink-0">
                                                    <img src={src} alt={`preview-${i}`} className="w-full h-full object-cover" />
                                                    <button
                                                        type="button"
                                                        className="absolute top-1 right-1 bg-black/50 text-white rounded px-1"
                                                        onClick={() => {
                                                            setImageFiles((prev) => prev.filter((_, idx) => idx !== i));
                                                        }}
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}

                                            {imageFiles.length > MAX_PREVIEWS && (
                                                <div className="w-24 h-24 rounded overflow-hidden relative flex items-center justify-center bg-gray-100 text-sm text-muted-foreground">
                                                    {t("admin.products.fields.moreImages", { count: imageFiles.length - MAX_PREVIEWS })}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {existingImages && existingImages.length > 0 && (
                                        <div className="mt-2">
                                            <div className="text-sm text-muted-foreground mb-1">{t("admin.products.fields.existingImages")}</div>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                {existingImages.map((img: any, idx: number) => (
                                                    <div key={(img.id ?? img) + "-" + idx} className="relative w-24 h-24 rounded overflow-hidden">
                                                        <img src={img.url ?? img} alt={`existing-${idx}`} className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            className="absolute top-1 right-1 bg-black/50 text-white rounded px-1"
                                                            onClick={() => {
                                                                setRemovedImages((prev) => [...prev, img.id ?? img]);
                                                                setExistingImages((prev) => prev.filter((_, i) => i !== idx));
                                                            }}
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="price"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.priceVnd")}</FormLabel>
                                                <FormControl>
                                                    <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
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
                                                <FormLabel>{t("admin.products.fields.importPriceVnd")}</FormLabel>
                                                <FormControl>
                                                    <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="stock"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.stockQuantity")}</FormLabel>
                                                <FormControl>
                                                    <Input type="number" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {canManageProductCommission && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="commission_percent"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>{t("admin.products.fields.commissionPercent", "Commission %")}</FormLabel>
                                                    <FormControl>
                                                        <div className="relative">
                                                            <Input
                                                                type="number"
                                                                {...field}
                                                                onChange={(e) => field.onChange(Number(e.target.value))}
                                                                className="pr-8"
                                                            />
                                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                                                                %
                                                            </span>
                                                        </div>
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="status"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.status")}</FormLabel>
                                                <FormControl>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t("admin.products.fields.chooseStatus")} />
                                                        </SelectTrigger>
                                                        <SelectContent className="max-h-[200px] overflow-y-auto">
                                                            {bedStatuses.map((status: any) => (
                                                                <SelectItem key={status.value || status} value={status.value || status}>
                                                                    {status.label || status}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="birth_date"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.birthDate")}</FormLabel>
                                                <FormControl>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={t("admin.products.fields.chooseBirthDate")} />
                                                        </SelectTrigger>
                                                        <SelectContent className="max-h-[200px] overflow-y-auto">
                                                            {bedBirthDates.map((date: string) => (
                                                                <SelectItem key={date} value={date}>
                                                                    {formatDate(date)}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="camera_url"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.cameraUrl")}</FormLabel>
                                                <FormControl>
                                                    <Input {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name="camera_username"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.cameraUsername")}</FormLabel>
                                                <FormControl>
                                                    <Input {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="camera_password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t("admin.products.fields.cameraPassword")}</FormLabel>
                                                <FormControl>
                                                    <Input type="password" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                {canManageProductVisibility && (
                                    <FormField
                                        control={form.control}
                                        name="is_active"
                                        render={({ field }) => (
                                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                                                <div className="space-y-0.5">
                                                    <FormLabel className="text-base">{t("admin.products.fields.isActive")}</FormLabel>
                                                    <div className="text-sm text-muted-foreground">{t("admin.products.fields.isActiveDescription")}</div>
                                                </div>
                                                <FormControl>
                                                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                )}
                            </div>
                        </fieldset>
                        <div className="flex justify-end space-x-4 mt-2 p-2 border-t bg-background">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={createProductMutation.isPending || updateProductMutation.isPending}
                                onClick={() => {
                                    onOpenChange(false);
                                    clearEditing();
                                    form.reset();
                                }}
                            >
                                {t("admin.products.fields.cancel")}
                            </Button>
                            <Button type="submit" disabled={createProductMutation.isPending || updateProductMutation.isPending}>
                                {(createProductMutation.isPending || updateProductMutation.isPending) && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                )}
                                {createProductMutation.isPending
                                    ? t("admin.products.fields.creating")
                                    : updateProductMutation.isPending
                                        ? t("admin.products.fields.updating")
                                        : editingProduct
                                            ? t("admin.products.updateButton")
                                            : t("admin.products.createButton")}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
