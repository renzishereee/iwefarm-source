import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiTrainingApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, Edit, Trash2, Plus, Brain } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import AITrainingAction from './AITrainingAction';

export default function AITrainingPage() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [isOpen, setIsOpen] = useState(false);
    const [editing, setEditing] = useState<any | null>(null);
    const queryClient = useQueryClient();
    const { toast } = useToast();

    const { data, isLoading } = useQuery({
        queryKey: ['ai-training', page, search],
        queryFn: async () => aiTrainingApi.getList({ page, limit: 10, search }),
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: number) => aiTrainingApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['ai-training'] });
            toast({ title: 'Xóa dữ liệu huấn luyện thành công' });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Lỗi khi xóa';
            toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
        },
    });

    const raw = data?.data;
    const trainings = Array.isArray(raw) ? raw : [];
    const pagination = raw?.pagination;

    const handleEdit = (item: any) => {
        setEditing(item);
        setIsOpen(true);
    };

    const handleCreate = () => {
        setEditing(null);
        setIsOpen(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col space-y-4 md:space-y-0 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold">Huấn luyện AI</h1>
                    <p className="text-sm md:text-base text-muted-foreground">
                        Quản lý dữ liệu huấn luyện cho AI chatbot trả lời khách hàng
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Tìm kiếm..."
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                            className="pl-8"
                        />
                    </div>
                    <AITrainingAction
                        open={isOpen}
                        onOpenChange={(open) => {
                            setIsOpen(open);
                            if (!open) setEditing(null);
                        }}
                        editingItem={editing}
                        clearEditing={() => setEditing(null)}
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Brain className="h-5 w-5" />
                        Danh sách dữ liệu huấn luyện
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[5%]">ID</TableHead>
                                        <TableHead className="w-[25%]">Tiêu đề</TableHead>
                                        <TableHead className="w-[35%]">Nội dung</TableHead>
                                        <TableHead className="w-[15%]">Danh mục</TableHead>
                                        <TableHead className="w-[10%]">Trạng thái</TableHead>
                                        <TableHead className="w-[10%]">Thao tác</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {trainings.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                                                Chưa có dữ liệu huấn luyện
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {trainings.map((item: any) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-medium">{item.id}</TableCell>
                                            <TableCell>
                                                <div className="font-medium truncate max-w-[200px]" title={item.title}>
                                                    {item.title}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm text-muted-foreground truncate max-w-[300px]" title={item.content}>
                                                    {item.content}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {item.category ? (
                                                    <Badge variant="outline">{item.category}</Badge>
                                                ) : (
                                                    <span className="text-muted-foreground text-sm">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={item.is_active ? 'success' : 'secondary'}>
                                                    {item.is_active ? 'Hoạt động' : 'Tắt'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            if (confirm('Xóa dữ liệu huấn luyện này?')) {
                                                                deleteMutation.mutate(item.id);
                                                            }
                                                        }}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                    {pagination && (
                        <div className="flex items-center justify-between mt-4">
                            <div className="text-sm text-muted-foreground">
                                Trang {pagination.currentPage}/{pagination.totalPages} ({pagination.totalItems} mục)
                            </div>
                            <SmartPagination
                                currentPage={page}
                                totalPages={pagination.totalPages || 1}
                                onPageChange={setPage}
                                size="sm"
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
