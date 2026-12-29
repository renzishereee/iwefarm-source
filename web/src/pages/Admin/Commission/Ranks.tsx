import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ranksApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Search, Edit, Trash2, Trophy, Star, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import RankAction from './RankAction';

export default function RanksPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [isActionOpen, setIsActionOpen] = useState(false);
  const [editingRank, setEditingRank] = useState<any>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [rankToDelete, setRankToDelete] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: ranksData, isLoading } = useQuery({
    queryKey: ['ranks', page, limit, search],
    queryFn: async () => {
      return await ranksApi.getRanks({ page, limit, search });
    },
  });

  const deleteRankMutation = useMutation({
    mutationFn: async (id: number) => await ranksApi.deleteRank(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['ranks'] });
      const msg = res?.message || t('admin.ranks.deleteSuccess');
      toast({ title: msg });
    },
    onError: (err: any) => {
      const errMsg = err?.response?.data?.message || err?.message || t('admin.ranks.deleteError');
      toast({ title: t('common.error'), description: errMsg, variant: 'destructive' });
    },
  });

  const handleEdit = (rank: any) => {
    setEditingRank(rank);
    setIsActionOpen(true);
  };

  const handleActionClose = () => {
    setIsActionOpen(false);
    setEditingRank(null);
  };

  const handleCreate = () => {
    setEditingRank(null);
    setIsActionOpen(true);
  };

  const handleDeleteClick = (rank: any) => {
    setRankToDelete(rank);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (rankToDelete) {
      deleteRankMutation.mutate(rankToDelete.id);
      setDeleteConfirmOpen(false);
      setRankToDelete(null);
    }
  };

  const ranks = ranksData?.data?.ranks || [];
  const userRanks = [];
  const pagination = ranksData?.data?.pagination;

  const getRankIcon = (level: number) => {
    if (level >= 5) return <Crown className="h-5 w-5 text-yellow-500" />;
    if (level >= 3) return <Trophy className="h-5 w-5 text-orange-500" />;
    return <Star className="h-5 w-5 text-blue-500" />;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.ranks.title')}</h1>
          <p className="text-muted-foreground">
            {t('admin.ranks.description')}
          </p>
        </div>

        <Button className="bg-gradient-primary" onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          {t('admin.ranks.add')}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.ranks.filters.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('admin.ranks.filters.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.ranks.listTitle')}</CardTitle>
          <CardDescription>
            {pagination && t('admin.ranks.showing', { count: ranks.length, total: pagination.totalItems })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : ranks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t('admin.ranks.noRanks')}
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">{t('admin.ranks.fields.level')}</TableHead>
                      <TableHead>{t('admin.ranks.fields.name')}</TableHead>
                      <TableHead>{t('admin.ranks.fields.code')}</TableHead>
                      <TableHead>{t('admin.ranks.fields.color')}</TableHead>
                      <TableHead className="w-[100px]">{t('common.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ranks.map((rank: any) => (
                      <TableRow key={rank.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getRankIcon(rank.level)}
                            <span className="font-medium">{rank.level}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{rank.name}</div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            style={{
                              backgroundColor: rank.color + '20',
                              borderColor: rank.color,
                              color: rank.color
                            }}
                          >
                            {rank.code}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-6 h-6 rounded border"
                              style={{ backgroundColor: rank.color }}
                            ></div>
                            <span className="text-sm text-muted-foreground">{rank.color}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(rank)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteClick(rank)}
                              disabled={deleteRankMutation.isPending}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="md:hidden space-y-4">
                {ranks.map((rank: any) => (
                  <Card key={rank.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="p-2 rounded-full"
                            style={{ backgroundColor: rank.color }}
                          >
                            {getRankIcon(rank.level)}
                          </div>
                          <div>
                            <h3 className="font-semibold" style={{ color: rank.color }}>
                              {rank.name}
                            </h3>
                            <Badge
                              variant="outline"
                              className="text-xs"
                              style={{
                                backgroundColor: rank.color + '20',
                                borderColor: rank.color,
                                color: rank.color
                              }}
                            >
                              {rank.code}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(rank)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteClick(rank)}
                            disabled={deleteRankMutation.isPending}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{t('admin.ranks.fields.level')}:</span>
                          <span className="font-medium">{rank.level}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{t('admin.ranks.fields.required_revenue')}:</span>
                          <span className="font-medium text-green-600">
                            {formatCurrency(rank.required_revenue)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">{t('admin.ranks.fields.color')}:</span>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-4 h-4 rounded border"
                              style={{ backgroundColor: rank.color }}
                            ></div>
                            <span className="text-xs">{rank.color}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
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

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.ranks.summaryTitle')}</CardTitle>
          <CardDescription>
            {t('admin.ranks.summaryDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {ranks.slice(0, 4).map((rank: any) => (
              <div key={rank.id} className="p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <div
                    className="p-2 rounded-full"
                    style={{ backgroundColor: rank.color }}
                  >
                    {getRankIcon(rank.level)}
                  </div>
                  <div>
                    <h4 className="font-semibold" style={{ color: rank.color }}>
                      {rank.name}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {t('admin.ranks.badge.level', { level: rank.level })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <RankAction
        open={isActionOpen}
        onOpenChange={handleActionClose}
        editingRank={editingRank}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ['ranks'] });
          handleActionClose();
        }}
      />

      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('common.confirmDelete', 'Confirm Delete')}</DialogTitle>
            <DialogDescription>
              {t('admin.ranks.deleteConfirmMessage', 'Are you sure you want to delete this rank?')} <strong>{rankToDelete?.name}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={deleteRankMutation.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteRankMutation.isPending}
            >
              {deleteRankMutation.isPending ? t('common.deleting', 'Deleting...') : t('common.delete', 'Delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
