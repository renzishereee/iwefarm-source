import React, { useEffect } from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { gardensApi } from '@/lib/api';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type GardenForm = any;

export default function GardenAction({
    trigger,
    garden,
    onDone,
}: {
    trigger?: React.ReactNode;
    garden?: any;
    onDone?: () => void;
}) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [imageFile, setImageFile] = React.useState<File | null>(null);
    const [imagePreview, setImagePreview] = React.useState<string | null>(null);
    const [open, setOpen] = React.useState(false);

    const gardenSchema = z.object({
        name: z.string().min(1, t('admin.gardens.validation.name')),
        location: z.string().min(1, t('admin.gardens.validation.location')),
        description: z.string().optional(),
    });

    const form = useForm<GardenForm>({
        resolver: zodResolver(gardenSchema as any),
        defaultValues: {
            name: garden?.name || '',
            location: garden?.location || '',
            description: garden?.description || '',
        },
    });

    useEffect(() => {
        form.reset({
            name: garden?.name || '',
            location: garden?.location || '',
            description: garden?.description || '',
        });
        if (garden && (garden.image || garden.image_url)) {
            setImagePreview(garden.image || garden.image_url);
        } else {
            setImagePreview(null);
        }
    }, [garden]);

    const createMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (payload.formData) return await gardensApi.createGardenForm(payload.formData);
            return await gardensApi.createGarden(payload.data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['gardens'] });
            queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.gardens.createSuccess') });
            setOpen(false);
            form.reset();
            setImageFile(null);
            setImagePreview(null);
            if (onDone) onDone();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.gardens.saveError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async (payload: any) => {
            if (payload.formData) return await gardensApi.updateGardenForm(payload.id, payload.formData);
            return await gardensApi.updateGarden(payload.id, payload.data);
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['gardens'] });
            queryClient.invalidateQueries({ queryKey: ['gardens-for-beds'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.gardens.updateSuccess') });
            setOpen(false);
            form.reset();
            setImageFile(null);
            setImagePreview(null);
            if (onDone) onDone();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.gardens.saveError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const onSubmit = async (data: GardenForm) => {
        try {
            if (imageFile) {
                const formData = new FormData();
                formData.append('name', data.name);
                formData.append('location', data.location);
                if (data.description) formData.append('description', data.description);
                formData.append('image', imageFile);

                if (garden && garden.id) {
                    await updateMutation.mutateAsync({ id: garden.id, formData });
                } else {
                    await createMutation.mutateAsync({ formData });
                }
            } else {
                if (garden && garden.id) {
                    await updateMutation.mutateAsync({ id: garden.id, data });
                } else {
                    await createMutation.mutateAsync({ data });
                }
            }
        } catch (err) {
        }
    };

    const isSaving = (createMutation as any).isPending || (updateMutation as any).isPending;

    return (
        <Dialog open={open} onOpenChange={(v) => setOpen(v)}>
            <DialogTrigger asChild>{trigger || <Button onClick={() => setOpen(true)}>{t('admin.gardens.add')}</Button>}</DialogTrigger>

            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{garden ? t('admin.gardens.updateTitle') : t('admin.gardens.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.gardens.fields.name')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="location" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.gardens.fields.location')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="description" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.gardens.fields.description')}</FormLabel>
                                <FormControl>
                                    <Textarea {...field} rows={4} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div>
                            <label className="block text-sm font-medium mb-2">{t('admin.gardens.fields.image')}</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                    const f = e.target.files?.[0] || null;
                                    setImageFile(f);
                                    if (f) {
                                        const r = new FileReader();
                                        r.onload = () => setImagePreview(String(r.result));
                                        r.readAsDataURL(f);
                                    } else {
                                        if (garden && (garden.image || garden.image_url)) {
                                            setImagePreview(garden.image || garden.image_url);
                                        } else {
                                            setImagePreview(null);
                                        }
                                    }
                                }}
                            />
                            {imagePreview && (
                                <div className="mt-2">
                                    <div className="w-40 h-28 rounded overflow-hidden">
                                        <img src={imagePreview} className="w-full h-full object-cover" alt="preview" />
                                    </div>
                                    {imageFile && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-2"
                                            onClick={() => {
                                                setImageFile(null);
                                                if (garden && (garden.image || garden.image_url)) {
                                                    setImagePreview(garden.image || garden.image_url);
                                                } else {
                                                    setImagePreview(null);
                                                }
                                            }}
                                        >
                                            Xóa ảnh mới
                                        </Button>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={(createMutation as any).isPending || (updateMutation as any).isPending}>
                                {((createMutation as any).isPending || (updateMutation as any).isPending) && (
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                )}
                                {(createMutation as any).isPending ? t('common.creating') : (updateMutation as any).isPending ? t('common.updating') : t('common.save')}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
