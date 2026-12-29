import React, { useEffect, useState, useRef } from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { articlesApi } from '@/lib/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import ArticleMediaManager from '@/components/admin/ArticleMediaManager';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

type Props = {
    trigger?: React.ReactNode;
    article?: any;
    categories?: any[];
    onDone?: () => void;
};

export default function ArticleAction({ trigger, article, categories = [], onDone }: Props) {
    const { t } = useTranslation();

    const articleSchema = z.object({
        title: z.string().min(1, t('validation.title.required')),
        slug: z.string().min(1, t('validation.slug.required')),
        content: z.string().min(1, t('validation.content.required')),
        excerpt: z.string().optional(),
        category_id: z.number().min(1, t('validation.category.required')),
        published_at: z.string().optional(),
        is_active: z.boolean(),
        status: z.enum(['draft', 'scheduled', 'published']).optional(),
        scheduled_at: z.string().optional(),
    });
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const [isOpen, setIsOpen] = useState(false);

    const slugEditedRef = useRef<boolean>(false);

    const slugify = (s: string) => {
        if (!s) return '';
        const from = 'ÀÁÂÃÄÅàáâãäåĀāĂăĄąÇçĆćČčĐđÈÉÊËèéêëĒēĖėĘęĚěÌÍÎÏìíîïĨĩĪīŁłÑñŃńÒÓÔÕÖØòóôõöøŌōŐőŔŕŘřŚśȘșŠšŢţÙÚÛÜùúûüŪūŮůÝýÿỲỳŹźŻżŽž';
        const to = 'AAAAAAaaaaaaAaAaCcCcCcDdEEEEeeeeEeEeEeIIIIiiiiIiIiLlNnNnOOOOOOooooooOoOoRrRrSsSsSsTtUUUUuuuuUuUuYyyYyZzZzZz';
        let str = String(s);
        for (let i = 0; i < from.length; i++) {
            str = str.split(from[i]).join(to[i]);
        }
        try {
            str = str.normalize('NFD').replace(/\p{Diacritic}/gu, '');
        } catch (e) {
        }
        str = str.replace(/[^A-Za-z0-9\s-]/g, '');
        str = str.trim().toLowerCase().replace(/\s+/g, '-').replace(/-+/g, '-');
        return str.replace(/^-+|-+$/g, '');
    };

    useEffect(() => {
        if (isOpen) {
            slugEditedRef.current = false;
            const titleVal = form.getValues('title') || '';
            form.setValue('slug', slugify(titleVal), { shouldDirty: true, shouldValidate: true });
        }
    }, [isOpen, article]);

    const [imageFiles, setImageFiles] = useState<File[]>([]);
    const [existingImages, setExistingImages] = useState<any[]>([]);
    const [removedImages, setRemovedImages] = useState<any[]>([]);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const quillModules = {
        toolbar: [
            [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'color': [] }, { 'background': [] }],
            [{ 'script': 'sub' }, { 'script': 'super' }],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
            [{ 'indent': '-1' }, { 'indent': '+1' }],
            [{ 'direction': 'rtl' }],
            [{ 'align': [] }],
            ['link', 'image', 'video'],
            ['blockquote', 'code-block'],
            ['clean']
        ],
    };

    const quillFormats = [
        'header', 'bold', 'italic', 'underline', 'strike',
        'color', 'background', 'script', 'list', 'bullet',
        'indent', 'direction', 'align', 'link', 'image', 'video',
        'blockquote', 'code-block'
    ];

    useEffect(() => {
        if (article) {
            const imgs = (article.images) ?? (article.image ? [article.image] : (article.image_url ? [article.image_url] : null));
            setExistingImages(imgs ?? []);
        } else {
            setExistingImages([]);
        }
    }, [article]);

    const form = useForm<any>({
        resolver: zodResolver(articleSchema as any),
        defaultValues: {
            title: article?.title ?? '',
            slug: article?.slug ?? '',
            content: article?.content ?? '',
            excerpt: article?.excerpt ?? '',
            category_id: article?.category_id ?? (categories[0]?.id ?? 0),
            published_at: article?.published_at ? new Date(article.published_at).toISOString().split('T')[0] : '',
            is_active: article?.is_active ?? true,
            status: article?.status ?? 'published',
            scheduled_at: article?.scheduled_at ? String(article.scheduled_at).replace(' ', 'T').slice(0, 16) : '',
        }
    });

    const statusValue = form.watch('status');

    const createMut = useMutation({
        mutationFn: (data: any) => articlesApi.createArticle(data),
        onSuccess: (res: any) => {
            const msg = res?.data?.message ?? t('admin.articles.createSuccess');
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            toast({ title: msg });
            form.reset();
            setImageFiles([]);
            setExistingImages([]);
            setRemovedImages([]);
            setIsOpen(false);
            if (onDone) onDone();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message ?? err?.message ?? t('admin.articles.createError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    });

    const updateMut = useMutation({
        mutationFn: ({ id, data }: any) => articlesApi.updateArticle(id, data),
        onSuccess: (res: any) => {
            const msg = res?.data?.message ?? t('admin.articles.updateSuccess');
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            toast({ title: msg });
            setImageFiles([]);
            setIsOpen(false);
            if (onDone) onDone();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message ?? err?.message ?? t('admin.articles.updateError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    });

    const deleteMut = useMutation({
        mutationFn: (id: number) => articlesApi.deleteArticle(id),
        onSuccess: (res: any) => {
            const msg = res?.data?.message ?? t('admin.articles.deleteSuccess');
            queryClient.invalidateQueries({ queryKey: ['articles'] });
            toast({ title: msg });
            if (onDone) onDone();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message ?? err?.message ?? t('admin.articles.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    });

    const onSubmit = (vals: any) => {
        const payload = { ...vals };

        if (payload.status === 'scheduled') {
            if (!payload.scheduled_at) {
                toast({ title: t('common.error'), description: t('admin.articles.form.scheduleRequired'), variant: 'destructive' });
                return;
            }
            payload.scheduled_at = `${String(payload.scheduled_at).replace('T', ' ')}:00`.slice(0, 19);
        } else {
            delete payload.scheduled_at;
        }

        const buildFormData = () => {
            const fd = new FormData();
            Object.keys(payload).forEach((k) => {
                const v: any = (payload as any)[k];
                if (v !== undefined && v !== null) fd.append(k, String(v));
            });
            imageFiles.forEach((f) => fd.append('image_url', f));
            if (removedImages.length > 0) {
                try {
                    fd.append('removed_images', JSON.stringify(removedImages));
                } catch (e) {
                    fd.append('removed_images', removedImages.join(','));
                }
            }
            return fd;
        };

        const contentHasBase64 = (payload.content && String(payload.content).includes('data:'));
        const shouldUseFormData = imageFiles.length > 0 || removedImages.length > 0 || contentHasBase64;

        if (article && article.id) {
            if (shouldUseFormData) {
                const fd = buildFormData();
                updateMut.mutate({ id: article.id, data: fd });
            } else {
                const payloadWithExisting = { ...payload };
                if (existingImages.length > 0) payloadWithExisting.existing_images = existingImages.map((i: any) => i.id ?? i.url ?? i);
                updateMut.mutate({ id: article.id, data: payloadWithExisting });
            }
        } else {
            if (shouldUseFormData) {
                const fd = buildFormData();
                createMut.mutate(fd);
            } else {
                createMut.mutate(payload);
            }
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(v) => setIsOpen(v)}>
            <DialogTrigger asChild>
                {trigger ? (
                    React.cloneElement(trigger as any, { onClick: () => setIsOpen(true) })
                ) : (
                    <Button className="bg-gradient-primary" onClick={() => setIsOpen(true)}>{t('admin.articles.addShort')}</Button>
                )}
            </DialogTrigger>

            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{article ? t('admin.articles.updateTitle') : t('admin.articles.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="title" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.articles.form.title')}</FormLabel>
                                    <FormControl>
                                        <Input {...field} onChange={(e) => {
                                            field.onChange(e);
                                            if (!slugEditedRef.current) {
                                                const s = slugify(e.target.value);
                                                form.setValue('slug', s, { shouldDirty: true, shouldValidate: true });
                                            }
                                        }} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            <FormField control={form.control} name="slug" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.articles.form.slug')}</FormLabel>
                                    <FormControl>
                                        <Input {...field} onChange={(e) => {
                                            field.onChange(e);
                                            slugEditedRef.current = true;
                                        }} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                        <FormField control={form.control} name="excerpt" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.articles.form.excerpt')}</FormLabel>
                                <FormControl>
                                    <Textarea {...field} rows={2} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div>
                            <FormLabel>{t('admin.articles.form.images')}</FormLabel>
                            <div className="mt-2 flex items-center gap-3">
                                <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={(e) => {
                                    const files = Array.from(e.target.files || []);
                                    if (existingImages.length > 0) {
                                        setRemovedImages((r) => [...r, ...existingImages.map((img: any) => img.id ?? img.url ?? img)]);
                                        setExistingImages([]);
                                    }
                                    setImageFiles(files);
                                }} className="hidden" />
                                <Button type="button" onClick={() => fileInputRef.current?.click()}>{t('admin.articles.form.chooseImages')}</Button>
                                {imageFiles.length > 0 && <div className="text-sm text-muted-foreground">{imageFiles.length} {t('admin.articles.form.imagesSelected')}</div>}
                            </div>

                            <div className="flex flex-wrap gap-2 mt-3">
                                {existingImages.map((img: any, idx: number) => (
                                    <div key={idx} className="relative">
                                        <img src={img.url ?? img} alt={img.alt ?? 'image'} className="h-20 w-28 object-cover rounded" />
                                        <button type="button" className="absolute top-1 right-1 bg-white rounded-full p-1 shadow" onClick={() => {
                                            setRemovedImages((r) => [...r, img.id ?? img]);
                                            setExistingImages((arr) => arr.filter((x) => x !== img));
                                        }}>✕</button>
                                    </div>
                                ))}

                                {imageFiles.map((f, i) => (
                                    <div key={i} className="relative">
                                        <img src={URL.createObjectURL(f)} alt={f.name} className="h-20 w-28 object-cover rounded" />
                                        <button type="button" className="absolute top-1 right-1 bg-white rounded-full p-1 shadow" onClick={() => setImageFiles((arr) => arr.filter((x) => x !== f))}>✕</button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <FormField control={form.control} name="content" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.articles.form.content')}</FormLabel>
                                <FormControl>
                                    <div className="bg-white border rounded-md">
                                        <ReactQuill
                                            theme="snow"
                                            value={field.value || ''}
                                            onChange={(content) => {
                                                field.onChange(content);
                                            }}
                                            modules={quillModules}
                                            formats={quillFormats}
                                            className="min-h-[300px]"
                                            style={{
                                                backgroundColor: 'white',
                                            }}
                                        />
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="category_id" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.articles.form.category')}</FormLabel>
                                    <FormControl>
                                        <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={String(field.value || '')}>
                                            <SelectTrigger>
                                                <SelectValue placeholder={t('admin.articles.form.chooseCategory')} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {categories.map(c => (
                                                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            <FormField control={form.control} name="published_at" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.articles.form.publishedAt')}</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField control={form.control} name="status" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t('admin.articles.form.status')}</FormLabel>
                                    <FormControl>
                                        <Select onValueChange={field.onChange} defaultValue={field.value || 'published'}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="published">{t('admin.articles.form.statusPublished')}</SelectItem>
                                                <SelectItem value="draft">{t('admin.articles.form.statusDraft')}</SelectItem>
                                                <SelectItem value="scheduled">{t('admin.articles.form.statusScheduled')}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />

                            {statusValue === 'scheduled' && (
                                <FormField control={form.control} name="scheduled_at" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t('admin.articles.form.scheduledAt')}</FormLabel>
                                        <FormControl>
                                            <Input type="datetime-local" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            )}
                        </div>

                        {article?.id ? (
                            <ArticleMediaManager articleId={article.id} />
                        ) : (
                            <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                                {t('admin.articles.media.saveFirst')}
                            </p>
                        )}

                        <div className="flex justify-end space-x-4">
                            {article && article.id && (
                                <Button variant="outline" onClick={() => {
                                    if (confirm(t('admin.articles.confirmDelete'))) deleteMut.mutate(article.id);
                                }}>{t('admin.articles.delete')}</Button>
                            )}
                            <Button type="submit">{article ? t('admin.articles.update') : t('admin.articles.create')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
