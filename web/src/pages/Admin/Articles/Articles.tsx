import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { articlesApi, categoriesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import ArticleAction from './ArticleAction';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Plus, Search, Edit, Trash2, FileText, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

type ArticleFormData = {
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  category_id: number;
  published_at?: string;
  is_active: boolean;
};

export default function ArticlesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const articleSchema = z.object({
    title: z.string().min(1, t('validation.title.required')),
    slug: z.string().min(1, t('validation.slug.required')),
    content: z.string().min(1, t('validation.content.required')),
    excerpt: z.string().optional(),
    category_id: z.number().min(1, t('validation.category.required')),
    published_at: z.string().optional(),
    is_active: z.boolean(),
  });

  const form = useForm<ArticleFormData>({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      title: '',
      slug: '',
      content: '',
      excerpt: '',
      category_id: 0,
      published_at: '',
      is_active: true,
    },
  });

  const { data: articlesData, isLoading } = useQuery({
    queryKey: ['articles', page, search, categoryFilter],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...(categoryFilter && { category_id: Number(categoryFilter) }),
      };
      return await articlesApi.getAllArticles(params);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, value }: { id: number; value: boolean }) => {
      return await articlesApi.updateArticle(id, { is_active: value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Không thể cập nhật trạng thái';
      toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
    }
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories-for-articles'],
    queryFn: async () => {
      return await categoriesApi.getCategories({ limit: 100 });
    },
  });

  const createArticleMutation = useMutation({
    mutationFn: async (articleData: ArticleFormData) => {
      return await articlesApi.createArticle(articleData);
    },
    onSuccess: (res: any) => {
      const msg = res?.data?.message ?? 'Tạo bài viết thành công';
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setIsCreateOpen(false);
      form.reset();
      toast({ title: msg });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? error?.message ?? 'Không thể tạo bài viết';
      toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
    },
  });

  const updateArticleMutation = useMutation({
    mutationFn: async ({ id, articleData }: { id: number; articleData: Partial<ArticleFormData> }) => {
      return await articlesApi.updateArticle(id, articleData);
    },
    onSuccess: (res: any) => {
      const msg = res?.data?.message ?? 'Cập nhật bài viết thành công';
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      setEditingArticle(null);
      form.reset();
      toast({ title: msg });
    },
  });

  const deleteArticleMutation = useMutation({
    mutationFn: async (id: number) => {
      return await articlesApi.deleteArticle(id);
    },
    onSuccess: (res: any) => {
      const msg = res?.data?.message ?? 'Xóa bài viết thành công';
      queryClient.invalidateQueries({ queryKey: ['articles'] });
      toast({ title: msg });
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? error?.message ?? 'Không thể xóa bài viết';
      toast({ title: 'Lỗi', description: msg, variant: 'destructive' });
    },
  });


  const onSubmit = (data: ArticleFormData) => {
    if (editingArticle) {
      updateArticleMutation.mutate({ id: editingArticle.id, articleData: data });
    } else {
      createArticleMutation.mutate(data);
    }
  };



  const articles = articlesData?.data?.articles || [];
  const categories = categoriesData?.data?.categories || [];
  const pagination = articlesData?.data?.pagination;

  const getCategoryName = (categoryId: number) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : 'Không xác định';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.articles.title')}</h1>
          <p className="text-muted-foreground">
            {t('admin.articles.description')}
          </p>
        </div>

        <ArticleAction trigger={<Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" />{t('admin.articles.add')}</Button>} categories={categories} onDone={() => {  }} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.articles.filters.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.articles.filters.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue placeholder={t('admin.articles.filters.categoryPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('articles.allCategories')}</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category.id} value={category.id.toString()}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.articles.listTitle')}</CardTitle>
          <CardDescription>
            {pagination && t('admin.articles.showingResults', { count: articles.length, total: pagination.totalItems })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t('admin.articles.noArticles')}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.articles.table.title')}</TableHead>
                  <TableHead>{t('admin.articles.table.slug')}</TableHead>
                  <TableHead>{t('admin.articles.table.excerpt')}</TableHead>
                  <TableHead>{t('admin.articles.table.image')}</TableHead>
                  <TableHead>{t('admin.articles.table.category')}</TableHead>
                  <TableHead>{t('admin.articles.table.status')}</TableHead>
                  <TableHead>{t('admin.articles.table.publishedAt')}</TableHead>
                  <TableHead>{t('admin.articles.table.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {articles.map((article: any) => {
                  const parseImages = (item: any) => {
                    const raw = item.images ?? item.image_url ?? item.image;
                    if (!raw) return [];
                    if (Array.isArray(raw)) return raw;
                    try {
                      const parsed = JSON.parse(raw);
                      if (Array.isArray(parsed)) return parsed;
                    } catch (e) {
                      if (typeof raw === 'string') return raw.split(',').map((s) => s.trim()).filter(Boolean);
                    }
                    return [];
                  };

                  const imgs = parseImages(article);

                  return (
                    <TableRow key={article.id}>
                      <TableCell>
                        <div className="font-medium line-clamp-2">{article.title}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">{article.slug}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground line-clamp-2">{article.excerpt || (article.content ? article.content.substring(0, 120) + '...' : '')}</div>
                      </TableCell>
                      <TableCell>
                        <div className="h-16 w-36 overflow-hidden rounded bg-muted">
                          {imgs[0] ? (
                            <img loading="lazy" src={imgs[0]} alt={article.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-muted-foreground">{t('admin.articles.noImage')}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">{getCategoryName(article.category_id)}</div>
                      </TableCell>
                      <TableCell>
                        <Switch checked={!!article.is_active} onCheckedChange={(val) => toggleActiveMutation.mutate({ id: article.id, value: !!val })} />
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">{article.published_at ? new Date(article.published_at).toLocaleString() : '-'}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm" onClick={() => window.open(`/articles/${article.slug}`, '_blank')}><Eye className="h-4 w-4" /></Button>
                          <ArticleAction trigger={<Button variant="ghost" size="sm"><Edit className="h-4 w-4" /></Button>} article={article} categories={categories} onDone={() => {  }} />
                          <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(article.id)} title={t('common.delete')}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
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

          {confirmDeleteId !== null && (
            <>
              <div
                className="fixed inset-0 bg-black/30 z-40 cursor-pointer"
                onClick={() => setConfirmDeleteId(null)}
              />
              <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
                <div className="bg-white dark:bg-slate-950 rounded-lg shadow-lg w-full max-w-md p-6 pointer-events-auto">
                  <h3 className="text-lg font-semibold">{t('common.confirmDelete')}</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    {t('admin.articles.confirmDelete') ?? 'Bạn có chắc muốn xóa bài viết này? Hành động này không thể hoàn tác.'}
                  </p>
                  <div className="flex justify-end space-x-2 mt-6">
                    <Button
                      variant="outline"
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={deleteArticleMutation.isPending}
                    >
                      {t('common.cancel')}
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        deleteArticleMutation.mutate(confirmDeleteId);
                        setConfirmDeleteId(null);
                      }}
                      disabled={deleteArticleMutation.isPending}
                    >
                      {deleteArticleMutation.isPending ? (
                        <span className="inline-flex items-center">
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
                          </svg>
                          {t('common.delete')}
                        </span>
                      ) : (
                        t('common.delete')
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
