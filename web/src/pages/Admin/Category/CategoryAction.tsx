import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useToast } from '@/hooks/use-toast';

type CategoryFormData = { name: string; name_en?: string; parent_id?: number };

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingCategory: any | null;
    allCategories: any[];
    onSaved?: () => void;
};

export default function CategoryAction({ open, onOpenChange, editingCategory, allCategories, onSaved }: Props) {
    const { t } = useTranslation();
    const categorySchema = z.object({
        name: z.string().min(1, t('validation.category.name.required')),
        name_en: z.string().optional(),
        parent_id: z.number().optional(),
    });
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [imageFile, setImageFile] = React.useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

    const form = useForm<CategoryFormData>({
        resolver: zodResolver(categorySchema),
        defaultValues: { name: '', name_en: '', parent_id: undefined },
    });

    useEffect(() => {
        if (editingCategory) {
            form.reset({ name: editingCategory.name, name_en: editingCategory.name_en ?? '', parent_id: editingCategory.parent_id ?? undefined });
            if (editingCategory.image_url) {
                setPreviewUrl(editingCategory.image_url);
            } else {
                setPreviewUrl(null);
            }
        } else {
            form.reset();
            setPreviewUrl(null);
            setImageFile(null);
        }
    }, [editingCategory]);

    const createCategoryMutation = useMutation({
        mutationFn: async (data: CategoryFormData | FormData) => {
            if (data instanceof FormData) return categoriesApi.createCategoryForm(data);
            return categoriesApi.createCategory(data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['all-categories'] });
            queryClient.invalidateQueries({ queryKey: ['categories-for-articles'] });
            onOpenChange(false);
            form.reset();
            setImageFile(null);
            setPreviewUrl(null);
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || 'Tạo danh mục thành công' });
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Lỗi';
            toast({ title: 'Tạo danh mục thất bại', description: msg, variant: 'destructive' });
        }
    });

    const updateCategoryMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<CategoryFormData> | FormData }) => {
            if (data instanceof FormData) return categoriesApi.updateCategoryForm(id, data);
            return categoriesApi.updateCategory(id, data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['categories'] });
            queryClient.invalidateQueries({ queryKey: ['all-categories'] });
            queryClient.invalidateQueries({ queryKey: ['categories-for-articles'] });
            onOpenChange(false);
            form.reset();
            setImageFile(null);
            setPreviewUrl(null);
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || 'Cập nhật danh mục thành công' });
            if (onSaved) onSaved();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Lỗi';
            toast({ title: 'Cập nhật danh mục thất bại', description: msg, variant: 'destructive' });
        }
    });

    const onSubmit = (values: CategoryFormData) => {
        if (imageFile) {
            const fd = new FormData();
            fd.append('name', values.name);
            if (values.name_en !== undefined) fd.append('name_en', values.name_en);
            if (values.parent_id !== undefined) fd.append('parent_id', String(values.parent_id));
            fd.append('image', imageFile);

            if (editingCategory) {
                updateCategoryMutation.mutate({ id: editingCategory.id, data: fd } as any);
            } else {
                createCategoryMutation.mutate(fd as any);
            }
        } else {
            if (editingCategory) {
                updateCategoryMutation.mutate({ id: editingCategory.id, data: values });
            } else {
                createCategoryMutation.mutate(values);
            }
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{editingCategory ? t('admin.categories.update') : t('admin.categories.add')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.categories.form.name')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="name_en" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.categories.form.nameEn', 'Tên tiếng Anh')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="parent_id" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.categories.form.parent')}</FormLabel>
                                <Select onValueChange={(value) => field.onChange(value === 'none' ? undefined : (value ? Number(value) : undefined))} defaultValue={field.value?.toString() ?? undefined}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('admin.categories.form.parentPlaceholder', 'Choose parent category (optional)')} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="none">{t('admin.categories.form.noParent')}</SelectItem>
                                        {allCategories.filter(cat => cat.id !== editingCategory?.id).map(cat => (
                                            <SelectItem key={cat.id} value={cat.id.toString()}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormItem>
                            <FormLabel>{t('admin.categories.form.image')}</FormLabel>
                            <div className="flex items-center space-x-4">
                                <div className="h-24 w-24 rounded overflow-hidden bg-muted flex items-center justify-center">
                                    {previewUrl ? (
                                        <img src={previewUrl} alt="preview" className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="text-sm text-muted-foreground">{t('admin.categories.form.noImage', 'No image selected')}</div>
                                    )}
                                </div>

                                <div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const f = e.target.files?.[0] ?? null;
                                            setImageFile(f);
                                            if (f) {
                                                const reader = new FileReader();
                                                reader.onload = () => setPreviewUrl(String(reader.result));
                                                reader.readAsDataURL(f);
                                            } else {
                                                setPreviewUrl(null);
                                            }
                                        }}
                                    />
                                    {previewUrl && <Button variant="link" size="sm" onClick={() => { setImageFile(null); setPreviewUrl(null); }}>{t('common.deleteImage', 'Remove image')}</Button>}
                                </div>
                            </div>
                        </FormItem>

                        <div className="flex justify-end space-x-4">
                            <Button type="button" variant="outline" onClick={() => { onOpenChange(false); form.reset(); }}>
                                {t('admin.common.cancel')}
                            </Button>
                            <Button type="submit" disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}>{editingCategory ? t('admin.common.update') : t('common.create')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
