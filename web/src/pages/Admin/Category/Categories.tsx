import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoriesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import CategoryAction from './CategoryAction';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Edit, Trash2, FolderTree } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';

type CategoryFormData = { name: string; parent_id?: number };

export default function CategoriesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categoriesData, isLoading } = useQuery({
    queryKey: ['categories', page, search],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
      };
      return await categoriesApi.getCategories(params);
    },
  });

  const { data: allCategoriesData } = useQuery({
    queryKey: ['all-categories'],
    queryFn: async () => {
      return await categoriesApi.getCategories({ limit: 100 });
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (categoryData: CategoryFormData) => {
      return await categoriesApi.createCategory(categoryData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['all-categories'] });
      setIsCreateOpen(false);
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.categories.addSuccess') });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || error?.message || t('common.error');
      toast({ title: t('common.error'), description: msg, variant: 'destructive' });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, categoryData }: { id: number; categoryData: Partial<CategoryFormData> }) => {
      return await categoriesApi.updateCategory(id, categoryData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['all-categories'] });
      setEditingCategory(null);
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.categories.updateSuccess') });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || error?.message || t('common.error');
      toast({ title: t('common.error'), description: msg, variant: 'destructive' });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      return await categoriesApi.deleteCategory(id);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['all-categories'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t('admin.categories.deleteSuccess') });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || error?.message || t('common.error');
      toast({ title: t('common.error'), description: msg, variant: 'destructive' });
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const onSubmit = (data: CategoryFormData) => {
    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, categoryData: data });
    } else {
      createCategoryMutation.mutate(data);
    }
  };

  const handleEdit = (category: any) => {
    setEditingCategory(category);
    setIsCreateOpen(true);
  };

  const categories = categoriesData?.data?.categories || [];
  const allCategories = allCategoriesData?.data?.categories || [];
  const pagination = categoriesData?.data?.pagination;

  const getParentCategoryName = (parentId: number) => {
    const parent = allCategories.find(cat => cat.id === parentId);
    return parent ? parent.name : t('admin.categories.noParent');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.categories.title')}</h1>
          <p className="text-muted-foreground">{t('admin.categories.description')}</p>
        </div>

        <Button className="bg-gradient-primary" onClick={() => { setEditingCategory(null); setIsCreateOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" />
          {t('admin.categories.add')}
        </Button>
        <CategoryAction
          open={isCreateOpen}
          onOpenChange={(o) => { setIsCreateOpen(o); if (!o) setEditingCategory(null); }}
          editingCategory={editingCategory}
          allCategories={allCategories}
          onSaved={() => setEditingCategory(null)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.categories.searchTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('admin.categories.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.categories.listTitle')}</CardTitle>
          <CardDescription>{pagination && t('admin.categories.showingResults', { count: categories.length, total: pagination.totalItems })}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.categories.table.title')}</TableHead>
                  <TableHead>{t('admin.categories.table.image')}</TableHead>
                  <TableHead>{t('admin.categories.table.status')}</TableHead>
                  <TableHead>{t('admin.categories.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">{t('admin.categories.noCategories')}</TableCell>
                  </TableRow>
                )}

                {categories.map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="font-medium" title={c.name}>{c.name.length > 30 ? `${c.name.slice(0, 30)}...` : c.name}</div>
                      <div className="text-sm text-muted-foreground">ID: {c.id}</div>
                    </TableCell>
                    <TableCell>
                      <div className="h-16 w-36 overflow-hidden rounded bg-muted">
                        {c.image_url ? <img src={c.image_url} alt={c.name} className="h-full w-full object-cover" /> : <div className="h-full w-full flex items-center justify-center text-muted-foreground">-</div>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Switch checked={Boolean(c.is_active ?? c.active)} onCheckedChange={(v) => {
                          const newVal = Boolean(v);
                          categoriesApi.updateCategory(c.id, { is_active: newVal }).then((res: any) => {
                            queryClient.invalidateQueries({ queryKey: ['categories'] });
                            const msg = res?.data?.message || res?.message;
                            toast({ title: msg || (newVal ? t('admin.categories.activateSuccess') : t('admin.categories.deactivateSuccess')) });
                          }).catch((err: any) => {
                            const msg = err?.response?.data?.message || err?.message || 'Cập nhật trạng thái thất bại';
                            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
                          });
                        }} />
                        <div className="ml-3 text-sm text-muted-foreground">{c.is_active || c.active ? t('admin.categories.active') : t('admin.categories.inactive')}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(c)} title={t('admin.categories.edit')}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(c.id)} title={t('admin.categories.delete')}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={page}
                totalPages={pagination.totalPages}
                onPageChange={setPage}
                size="sm"
              />
            </div>
          )}
        </CardContent>
      </Card>
      {confirmDeleteId !== null && (
        <div>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">{t('admin.categories.confirmDelete.title')}</h3>
              <p className="text-sm text-muted-foreground mt-2">{t('admin.categories.confirmDelete.message')}</p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>{t('admin.categories.confirmDelete.cancel')}</Button>
                <Button
                  className="bg-destructive"
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      deleteCategoryMutation.mutate(confirmDeleteId, {
                        onSuccess: () => setConfirmDeleteId(null),
                      });
                    }
                  }}
                  disabled={deleteCategoryMutation.isPending}
                >
                  {t('admin.categories.confirmDelete.confirm')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
