import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import * as z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const formatNumberDisplay = (value: number): string => value.toLocaleString('vi-VN');
const parseFormattedNumber = (value: string): number => Number(value.replace(/\./g, ''));

type ProductFormValues = {
    name: string;
    name_en?: string;
    slug?: string;
    description?: string;
    description_en?: string;
    tag_en?: string;

    import_price?: number;
    stock?: number;
    commission_percent?: number;
    is_featured?: boolean;
    tag?: string;
    color?: string;
    init_selling_price?: number;
    percent_discount?: number;
    images?: any;
};

export type GinsengProductActionRef = {
    openCreate: () => void;
    openEdit: (p: any) => void;
    deleteProduct: (id: number) => void;
};

type Props = { trigger?: React.ReactNode; onSaved?: () => void };

const GinsengProductAction = forwardRef<GinsengProductActionRef, Props>(({ trigger, onSaved }, ref) => {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const [isOpen, setIsOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [previewUrls, setPreviewUrls] = useState<string[]>([]);
    const [debugMsg, setDebugMsg] = useState<string | null>(null);

    const schema = z.object({
        name: z.string().min(1, t('admin.products.validation.name') as string),
        name_en: z.string().optional(),
        slug: z.string().optional(),
        description: z.string().optional(),
        description_en: z.string().optional(),
        tag_en: z.string().optional(),
        import_price: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().min(0).optional()),
        stock: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().int().min(0).optional()),
        commission_percent: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().min(0).max(100).optional()),
        is_featured: z.boolean().optional(),
        tag: z.string().optional(),
        color: z.string().optional(),
        init_selling_price: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().min(0).optional()),
        percent_discount: z.preprocess((v) => (v === '' ? undefined : Number(v)), z.number().min(0).max(100).optional()),
        images: z.any().optional(),
    });

    const form = useForm<ProductFormValues>({ resolver: zodResolver(schema), defaultValues: { name: '', name_en: '', slug: '', description: '', description_en: '', tag_en: '', stock: undefined, commission_percent: 0, is_featured: false, tag: '', color: '', init_selling_price: undefined, percent_discount: 0 } });

    const createMutation = useMutation({
        mutationFn: async (fd: globalThis.FormData) => {
            console.log('[Ginseng] createMutation.mutationFn called', fd);
            return await productsApi.createProcessedGinsengProductForm(fd);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ginseng-products'] });
            setIsOpen(false);
            form.reset();
            if (fileInputRef.current) fileInputRef.current.value = '';
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.products.ginseng.createSuccess') });
            onSaved?.();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.products.ginseng.createError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, fd }: { id: number; fd: globalThis.FormData }) => {
            console.log('[Ginseng] updateMutation.mutationFn called', id, fd);
            return await productsApi.updateProcessedGinsengProductForm(id, fd);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ginseng-products'] });
            setIsOpen(false);
            setEditing(null);
            form.reset();
            if (fileInputRef.current) fileInputRef.current.value = '';
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.products.ginseng.updateSuccess') });
            onSaved?.();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.products.ginseng.updateError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => await productsApi.deleteProcessedGinsengProduct(id),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ginseng-products'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.products.ginseng.deleteSuccess') });
            onSaved?.();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.products.ginseng.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    });

    useImperativeHandle(ref, () => ({
        openCreate: () => {
            setEditing(null);
            form.reset();
            if (fileInputRef.current) fileInputRef.current.value = '';
            setSelectedFiles([]);
            previewUrls.forEach(u => URL.revokeObjectURL(u));
            setPreviewUrls([]);
            setIsOpen(true);
        },
        openEdit: (p: any) => {
            setEditing(p);
            form.reset({
                name: p.name ?? p.title ?? '',
                name_en: p.name_en ?? '',
                slug: p.slug || '',
                description: p.description || '',
                description_en: p.description_en ?? '',
                tag_en: p.tag_en ?? '',
                import_price: p.import_price ?? undefined,
                stock: p.stock ?? undefined,
                commission_percent: p.commission_percent ?? 0,
                is_featured: Boolean(p.is_featured),
                tag: p.tag ?? '',
                color: p.color ?? '',
                init_selling_price: p.init_selling_price ?? undefined,
                percent_discount: p.percent_discount ?? 0,
            });
            if (fileInputRef.current) fileInputRef.current.value = '';
            setSelectedFiles([]);
            previewUrls.forEach(u => URL.revokeObjectURL(u));
            setPreviewUrls([]);
            setIsOpen(true);
        },
        deleteProduct: (id: number) => {
            if (deleteMutation.isPending) return;
            deleteMutation.mutate(id);
        }
    }));

    const buildFormData = (data: ProductFormValues, omitSlug = false) => {
        const fd = new FormData();
        fd.append('name', data.name);
        fd.append('name_en', data.name_en ?? '');

        if (!omitSlug) {
            let slugValue = data.slug?.trim();
            if (!slugValue) {
                slugValue = data.name
                    .toLowerCase()
                    .trim()
                    .replace(/[^\w\s-]/g, '')
                    .replace(/[\s_-]+/g, '-')
                    .replace(/^-+|-+$/g, '');
            }
            if (slugValue) fd.append('slug', slugValue);
        }

        if (data.description) fd.append('description', data.description);
        fd.append('description_en', data.description_en ?? '');
        fd.append('tag_en', data.tag_en ?? '');

        if (data.stock !== undefined) fd.append('stock', String(data.stock));
        if (data.import_price !== undefined) fd.append('import_price', String(data.import_price));
        if (data.commission_percent !== undefined) fd.append('commission_percent', String(data.commission_percent));
        if (data.tag) fd.append('tag', data.tag);
        if (data.color) fd.append('color', data.color);
        if (data.init_selling_price !== undefined) fd.append('init_selling_price', String(data.init_selling_price));
        if (data.percent_discount !== undefined) fd.append('percent_discount', String(data.percent_discount));
        fd.append('is_featured', data.is_featured ? 'true' : 'false');
        if (selectedFiles.length > 0) {
            selectedFiles.forEach((f) => fd.append('images', f));
        } else {
            const files = fileInputRef.current?.files;
            if (files && files.length > 0) Array.from(files).forEach((f) => fd.append('images', f));
        }
        return fd;
    };

    const onSubmit = (data: ProductFormValues) => {
        console.log('Submitting ginseng product', data, selectedFiles);
        setDebugMsg('onSubmit called');

        if (!editing && !data.slug?.trim() && data.name) {
            data.slug = data.name
                .toLowerCase()
                .trim()
                .replace(/[^\w\s-]/g, '')
                .replace(/[\s_-]+/g, '-')
                .replace(/^-+|-+$/g, '');
            console.log('Auto-generated slug for create:', data.slug);
        }

        const fd = editing ? buildFormData(data, true) : buildFormData(data, false);
        try {
            if (editing) {
                console.log('[Ginseng] calling updateMutation.mutate');
                setDebugMsg('calling updateMutation.mutate');
                updateMutation.mutate({ id: editing.id, fd });
            } else {
                console.log('[Ginseng] calling createMutation.mutate');
                setDebugMsg('calling createMutation.mutate');
                createMutation.mutate(fd as any);
            }
        } catch (e) {
            console.error('[Ginseng] mutate threw', e);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => {
            if (!open && (createMutation.isPending || updateMutation.isPending)) {
                return;
            }
            if (!open) {
                setEditing(null);
                form.reset();
                if (fileInputRef.current) fileInputRef.current.value = '';
                setSelectedFiles([]);
                previewUrls.forEach(u => URL.revokeObjectURL(u));
                setPreviewUrls([]);
            }
            setIsOpen(open);
        }}>
            {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : <DialogTrigger asChild><Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" /> {t('admin.products.ginseng.add')}</Button></DialogTrigger>}
            <DialogContent className="max-w-2xl max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle>{editing ? t('admin.products.ginseng.updateTitle') : t('admin.products.ginseng.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={form.handleSubmit(onSubmit, (errors) => {
                            const keys = Object.keys(errors || {});
                            console.log('[Ginseng] validation errors', errors);
                            if (keys.length > 0) {
                                setDebugMsg(`validation failed: ${keys[0]}`);
                                try { form.setFocus(keys[0] as any); } catch {  }
                            }
                        })}
                        onSubmitCapture={() => {
                            console.log('[Ginseng] form onSubmitCapture', form.getValues());
                            setDebugMsg((d) => d ? d : 'form onSubmitCapture');
                            form.trigger().then((valid) => {
                                console.log('[Ginseng] form.trigger result', valid);
                                if (!valid) setDebugMsg('validation failed (capture)');
                            });
                        }}
                        className="flex flex-col max-h-[64vh]"
                    >
                        <fieldset disabled={createMutation.isPending || updateMutation.isPending} className="contents">
                            <div className="overflow-auto px-2 py-1 space-y-4">
                                <FormField control={form.control} name="name" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.products.fields.name')}</FormLabel>
                                        <FormControl>
                                            <Input value={field.value as any ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <FormField control={form.control} name="name_en" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.products.fields.nameEn', 'Tên tiếng Anh (English name)')}</FormLabel>
                                        <FormControl>
                                            <Input value={field.value as any ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} placeholder={t('admin.products.fields.nameEnPlaceholder', 'Để trống sẽ hiển thị tên tiếng Việt')} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                {editing && (
                                    <FormField control={form.control} name="slug" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.slug')} (optional)</FormLabel>
                                            <FormControl>
                                                <Input value={field.value as any ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} placeholder={t('admin.products.fields.slugPlaceholder', 'Auto-generated from name if empty')} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                )}

                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.products.fields.description')}</FormLabel>
                                        <FormControl>
                                            <div>
                                                <style>{`.gq-wrapper .ql-toolbar{position:sticky;top:0;z-index:10;background:var(--background);} .gq-wrapper .ql-container{height:calc(100% - 42px);} .gq-wrapper .ql-editor{min-height:calc(100% - 42px);overflow:auto;}`}</style>
                                                <div className="gq-wrapper h-[350px] rounded border">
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

                                <FormField control={form.control} name="description_en" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.products.fields.descriptionEn', 'Mô tả tiếng Anh (English description)')}</FormLabel>
                                        <FormControl>
                                            <Textarea value={field.value as any ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} rows={4} placeholder={t('admin.products.fields.descriptionEnPlaceholder', 'Để trống sẽ hiển thị mô tả tiếng Việt')} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                                    <FormField control={form.control} name="stock" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.stock')}</FormLabel>
                                            <FormControl>
                                                <Input type="number" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="import_price" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.importPrice')}</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={formatNumberDisplay(field.value || 0)}
                                                    onChange={(e) => {
                                                        const parsed = parseFormattedNumber(e.target.value);
                                                        field.onChange(parsed);
                                                    }}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name="commission_percent" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.commissionPercent', 'Commission %')}</FormLabel>
                                            <FormControl>
                                                <Input type="number" min={0} max={100} {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField control={form.control} name="init_selling_price" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Giá bán ban đầu</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="text"
                                                    inputMode="numeric"
                                                    value={formatNumberDisplay(field.value || 0)}
                                                    onChange={(e) => {
                                                        const parsed = parseFormattedNumber(e.target.value);
                                                        field.onChange(parsed);
                                                    }}
                                                    placeholder="0"
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <FormField control={form.control} name="percent_discount" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Chiết khấu (%)</FormLabel>
                                            <FormControl>
                                                <Input type="number" min={0} max={100} {...field} placeholder="0" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField control={form.control} name="tag" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Tag</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="Nhập tag" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <FormField control={form.control} name="tag_en" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t('admin.products.fields.tagEn', 'Tag (English)')}</FormLabel>
                                            <FormControl>
                                                <Input value={field.value as any ?? ''} onChange={field.onChange} onBlur={field.onBlur} name={field.name} ref={field.ref} placeholder={t('admin.products.fields.tagEnPlaceholder', 'Để trống sẽ dùng tag tiếng Việt')} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />

                                    <FormField control={form.control} name="color" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Màu sắc</FormLabel>
                                            <FormControl>
                                                <div className="flex items-center gap-2">
                                                    <Input
                                                        type="color"
                                                        {...field}
                                                        value={field.value || '#000000'}
                                                        className="h-10 w-20 cursor-pointer"
                                                    />
                                                    <Input
                                                        type="text"
                                                        {...field}
                                                        value={field.value || ''}
                                                        placeholder="#000000"
                                                        className="flex-1"
                                                    />
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>



                                <div className="flex items-center gap-4">
                                    <FormField control={form.control} name="is_featured" render={({ field }) => (
                                        <FormItem className="flex items-center space-x-3">
                                            <FormControl>
                                                <input type="checkbox" checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />
                                            </FormControl>
                                            <FormLabel>{t('admin.products.fields.is_featured')}</FormLabel>
                                        </FormItem>
                                    )} />
                                </div>

                                <FormItem>
                                    <FormLabel>{t('admin.products.fields.images')} ({t('admin.products.fields.imagesMultiple', { count: 0 })})</FormLabel>
                                    <FormControl>
                                        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={(e) => {
                                            const files = e.target.files ? Array.from(e.target.files) : [];
                                            setSelectedFiles(files);

                                            previewUrls.forEach(u => URL.revokeObjectURL(u));
                                            const urls = files.map(f => URL.createObjectURL(f));
                                            setPreviewUrls(urls);
                                        }} />
                                    </FormControl>

                                    {previewUrls.length > 0 && (
                                        <div className="mt-2 flex gap-2 flex-wrap">
                                            {previewUrls.map((src, idx) => (
                                                <div key={src} className="relative">
                                                    <img src={src} alt={`preview-${idx}`} className="h-24 w-24 object-cover rounded" />
                                                    <button type="button" className="absolute -top-1 -right-1 bg-white rounded-full p-0.5" onClick={() => {
                                                        const newFiles = [...selectedFiles];
                                                        newFiles.splice(idx, 1);
                                                        setSelectedFiles(newFiles);
                                                        const newUrls = [...previewUrls];
                                                        URL.revokeObjectURL(newUrls[idx]);
                                                        newUrls.splice(idx, 1);
                                                        setPreviewUrls(newUrls);
                                                        if (fileInputRef.current) {
                                                            fileInputRef.current.value = '';
                                                        }
                                                    }}>✕</button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {editing && editing.images && editing.images.length > 0 && (
                                        <div className="mt-2">
                                            <div className="text-sm text-muted-foreground mb-1">{t('admin.products.fields.existingImages')}</div>
                                            <div className="flex gap-2 flex-wrap">
                                                {editing.images.map((img: any) => (
                                                    <img key={img.id ?? img} src={img.url ?? img} alt="existing" className="h-24 w-24 object-cover rounded" />
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </FormItem>

                            </div>
                        </fieldset>
                        <div className="flex justify-end space-x-4 mt-2 p-2 border-t bg-background">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={createMutation.isPending || updateMutation.isPending}
                                onClick={() => { setIsOpen(false); setEditing(null); form.reset(); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                            >
                                {t('common.cancel')}
                            </Button>
                            <Button
                                type="submit"
                                disabled={createMutation.isPending || updateMutation.isPending}
                            >
                                {(createMutation.isPending || updateMutation.isPending) && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                )}
                                {createMutation.isPending
                                    ? t('admin.products.fields.creating')
                                    : updateMutation.isPending
                                        ? t('admin.products.fields.updating')
                                        : editing
                                            ? t('common.update')
                                            : t('common.create')
                                }
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
});

export default GinsengProductAction;
