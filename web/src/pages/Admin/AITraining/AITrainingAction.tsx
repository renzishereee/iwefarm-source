import { useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { aiTrainingApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type FormDataType = {
    title: string;
    content: string;
    category?: string;
    is_active: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: any | null;
    clearEditing: () => void;
};

export default function AITrainingAction({ open, onOpenChange, editingItem, clearEditing }: Props) {
    const { toast } = useToast();
    const { t } = useTranslation();
    const queryClient = useQueryClient();

    const schema = z.object({
        title: z.string().min(1, 'Vui lòng nhập tiêu đề'),
        content: z.string().min(1, 'Vui lòng nhập nội dung'),
        category: z.string().optional(),
        is_active: z.boolean(),
    });

    const form = useForm<FormDataType>({
        resolver: zodResolver(schema),
        defaultValues: { title: '', content: '', category: '', is_active: true },
    });

    useEffect(() => {
        if (editingItem) {
            form.reset({
                title: editingItem.title,
                content: editingItem.content,
                category: editingItem.category || '',
                is_active: editingItem.is_active ?? true,
            });
        } else {
            form.reset();
        }
    }, [editingItem, open]);

    const createMutation = useMutation({
        mutationFn: async (data: FormDataType) => aiTrainingApi.create(data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ai-training'] });
            onOpenChange(false);
            form.reset();
            const msg = res?.message || 'Thêm dữ liệu huấn luyện thành công';
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Lỗi khi tạo';
            toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<FormDataType> }) => aiTrainingApi.update(id, data),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['ai-training'] });
            onOpenChange(false);
            form.reset();
            const msg = res?.message || 'Cập nhật thành công';
            toast({ title: msg });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Lỗi khi cập nhật';
            toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
        },
    });

    const onSubmit = (data: FormDataType) => {
        if (editingItem) {
            updateMutation.mutate({ id: editingItem.id, data });
        } else {
            createMutation.mutate(data);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Thêm dữ liệu
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{editingItem ? 'Chỉnh sửa dữ liệu huấn luyện' : 'Thêm dữ liệu huấn luyện'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Tiêu đề *</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ví dụ: Chính sách đổi trả" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Danh mục</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ví dụ: chính_sach, san_pham, van_chuyen..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nội dung *</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Nhập nội dung kiến thức AI cần biết để trả lời khách hàng..."
                                            className="min-h-[200px]"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="is_active"
                            render={({ field }) => (
                                <FormItem className="flex items-center gap-2">
                                    <FormLabel className="mb-0">Kích hoạt</FormLabel>
                                    <FormControl>
                                        <Switch checked={field.value} onCheckedChange={field.onChange} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Hủy
                            </Button>
                            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                                {editingItem ? 'Cập nhật' : 'Thêm mới'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
