import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bannersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type FormDataType = {
    title: string;
    link?: string;
    is_active: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingBanner: any | null;
    clearEditing: () => void;
};

export default function BannerAction({ open, onOpenChange, editingBanner, clearEditing }: Props) {
    const { toast } = useToast();
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [imageError, setImageError] = useState<string | null>(null);

    const schema = z.object({
        title: z.string().min(1, t('validation.title.required')),
        link: z.string().optional(),
        is_active: z.boolean(),
    });

    const form = useForm<FormDataType>({
        resolver: zodResolver(schema),
        defaultValues: { title: '', link: '', is_active: true },
    });

    useEffect(() => {
        if (editingBanner) {
            form.reset({ title: editingBanner.title, link: editingBanner.link || '', is_active: editingBanner.is_active ?? editingBanner.active ?? true });
            setPreview(editingBanner.image_url || null);
        } else {
            form.reset();
            setPreview(null);
            setImageFile(null);
        }
        setImageError(null);
    }, [editingBanner]);

    const validateImageDimensions = (file: File): Promise<boolean> => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const isValid = img.width === 1920 && img.height === 705;
                if (!isValid) {
                    setImageError(`Kích thước ảnh phải là 1920x705px. Ảnh hiện tại: ${img.width}x${img.height}px`);
                } else {
                    setImageError(null);
                }
                resolve(isValid);
            };
            img.onerror = () => {
                setImageError('Không thể đọc kích thước ảnh');
                resolve(false);
            };
            img.src = URL.createObjectURL(file);
        });
    };

    const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setImageError('Kích thước file phải nhỏ hơn 5MB');
            return;
        }

        const isValidDimensions = await validateImageDimensions(file);
        if (isValidDimensions) {
            setImageFile(file);
        } else {
            setImageFile(null);
            e.target.value = '';
        }
    };

    useEffect(() => {
        if (!imageFile) return setPreview(editingBanner?.image_url || null);
        const r = new FileReader();
        r.onload = () => setPreview(String(r.result));
        r.readAsDataURL(imageFile);
    }, [imageFile]);

    const createMutation = useMutation({
        mutationFn: async (data: FormData | any) => {
            if (data instanceof FormData) return bannersApi.createBannerForm(data);
            return bannersApi.createBanner(data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['banners'] });
            onOpenChange(false);
            form.reset();
            setImageFile(null);
            const msg = res?.data?.message || res?.message || t('admin.banners.createSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.banners.createError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: FormData | any }) => {
            if (data instanceof FormData) return bannersApi.updateBannerForm(id, data);
            return bannersApi.updateBanner(id, data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['banners'] });
            onOpenChange(false);
            form.reset();
            setImageFile(null);
            clearEditing();
            const msg = res?.data?.message || res?.message || t('admin.banners.updateSuccess');
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.banners.updateError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const onSubmit = (values: FormDataType) => {
        if (!editingBanner && !imageFile) {
            setImageError('Vui lòng chọn ảnh banner với kích thước 1920x705px');
            return;
        }

        if (imageError) {
            toast({
                title: 'Lỗi kích thước ảnh',
                description: imageError,
                variant: 'destructive'
            });
            return;
        }

        if (imageFile) {
            const fd = new FormData();
            fd.append('title', values.title);
            if (values.link) fd.append('link', values.link);
            fd.append('is_active', String(values.is_active));
            if (values.is_active !== undefined) fd.append('active', String(values.is_active));
            fd.append('image', imageFile);
            try {
                const entries: Record<string, any> = {};
                for (const pair of (fd as any).entries()) {
                    const [k, v] = pair as [string, any];
                    entries[k] = v instanceof File ? { name: v.name, type: v.type, size: v.size } : v;
                }
                console.log('BannerAction - FormData payload:', entries);
            } catch (err) {
                console.log('BannerAction - FormData payload (raw):', fd);
            }

            if (editingBanner) updateMutation.mutate({ id: editingBanner.id, data: fd });
            else createMutation.mutate(fd as unknown as FormData);
            return;
        }

        console.log('BannerAction - JSON payload:', values);

        if (editingBanner) updateMutation.mutate({ id: editingBanner.id, data: values });
        else createMutation.mutate(values);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button
                    className="bg-gradient-primary"
                    onClick={() => {
                        clearEditing();
                    }}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    {t('admin.banners.add')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{editingBanner ? t('admin.banners.edit') : t('admin.banners.add')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="title" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.banners.title')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="link" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.banners.link')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                {t('admin.banners.image')}
                                <span className="text-sm text-muted-foreground ml-2">(1920x705px)</span>
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageChange}
                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                            />
                            {imageError && (
                                <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                                    {imageError}
                                </div>
                            )}
                            {preview && !imageError && (
                                <div className="mt-2 inline-block h-40 w-auto overflow-hidden rounded border">
                                    <img src={preview} alt="preview" className="h-full w-auto object-contain" />
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end space-x-4">
                            <Button type="button" variant="outline" onClick={() => {
                                onOpenChange(false);
                                clearEditing();
                                form.reset();
                                setImageFile(null);
                                setImageError(null);
                            }}>
                                {t('admin.common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={createMutation.isPending || updateMutation.isPending || !!imageError}
                            >
                                {editingBanner ? t('admin.common.update') : t('admin.common.create')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
