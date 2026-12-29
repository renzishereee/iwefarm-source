import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Edit, Trash2, RotateCcw, Eye, Users as UsersIcon, X } from 'lucide-react';
import UserChildrenPage from './UserChildren';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import UserAction, { UserActionRef } from './UserAction';
import UserDetailDialog from './UserDetailDialog';
import { useRef } from 'react';
import { useRefreshOnMount } from '@/hooks/useRefreshOnMount';

export default function UsersPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const actionRef = useRef<UserActionRef | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [detailUserId, setDetailUserId] = useState<number | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useRefreshOnMount(['users']);

  const roleFilter = activeTab === 'all' ? '' : activeTab;

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users', page, search, roleFilter, showDeleted],
    queryFn: async () => {
      const params: any = { page, limit: 10 };
      if (search) params.search = search;
      if (roleFilter && roleFilter !== 'all') params.role = roleFilter;
      if (showDeleted) return await usersApi.getDeletedUsers(params);
      return await usersApi.getUsers(params);
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const restoreUserMutation = useMutation({
    mutationFn: async (id: number) => await usersApi.restoreUser(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || 'Khôi phục người dùng thành công' });
    },
  });

  const handleEdit = (user: any) => {
    actionRef.current?.openEdit(user);
  };

  const users = usersData?.data?.users || [];
  const pagination = usersData?.data?.pagination;

  const ROLE_LABELS: Record<string, string> = {
    admin: 'Quản trị viên',
    provider: 'Nhà cung cấp',
    user: 'Khách hàng',
    manager: 'Quản lý chi nhánh',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('admin.users.title')}</h1>
          <p className="text-muted-foreground">{t('admin.users.description')}</p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant={showDeleted ? 'default' : 'outline'} onClick={() => setShowDeleted(!showDeleted)}>
            {showDeleted ? t('admin.users.showActive') : t('admin.users.showDeleted')}
          </Button>

          <UserAction ref={actionRef} trigger={<Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" /> {t('admin.users.create')}</Button>} onSaved={() => {  }} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('admin.users.filters.title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder={t('admin.users.filters.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={(value) => {
        setActiveTab(value);
        setPage(1);
      }} className="w-full">
        <div className="flex justify-center overflow-x-auto pb-2">
          <TabsList className="inline-flex gap-1 p-1 bg-muted rounded-lg">
            <TabsTrigger value="all" className="min-w-max">{t('admin.users.filters.allRoles')}</TabsTrigger>
            <TabsTrigger value="admin" className="min-w-max">{t('admin.users.roles.admin')}</TabsTrigger>
            <TabsTrigger value="provider" className="min-w-max">{t('admin.users.roles.provider')}</TabsTrigger>
            <TabsTrigger value="user" className="min-w-max">{t('admin.users.roles.user')}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value={activeTab} className="space-y-4 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.users.listTitle')}</CardTitle>
              <CardDescription>{pagination && t('admin.users.showing', { count: users.length, total: pagination.totalItems })}</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('admin.users.table.user')}</TableHead>
                      <TableHead>{t('admin.users.table.email')}</TableHead>
                      <TableHead>{t('admin.users.table.role')}</TableHead>
                      <TableHead>Giới tính</TableHead>
                      <TableHead>Số điện thoại</TableHead>
                      <TableHead>Cấp</TableHead>
                      <TableHead>{t('admin.users.table.active')}</TableHead>
                      <TableHead>{t('admin.users.table.approved')}</TableHead>
                      <TableHead>{t('admin.users.table.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-sm text-muted-foreground py-8">{t('admin.users.noUsers')}</TableCell>
                      </TableRow>
                    )}

                    {users.map((u: any) => (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="shrink-0">
                              <AvatarImage src={u.avatar_url} />
                              <AvatarFallback className="bg-gradient-primary text-primary-foreground">{u.full_name?.charAt(0)?.toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{u.full_name}</div>
                              <div className="text-sm text-muted-foreground">Mã: <span className="font-medium">{u.referral_code}</span></div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="break-words">{u.email}</TableCell>
                        <TableCell>{t(`admin.users.roles.${u.role}`) ?? ROLE_LABELS[u.role] ?? u.role}</TableCell>
                        <TableCell>{u.gender === 'male' ? 'Nam' : u.gender === 'female' ? 'Nữ' : '-'}</TableCell>
                        <TableCell className="break-words">{u.phone ?? '-'}</TableCell>
                        <TableCell className="min-w-[100px]">{u.rank_id ? `Cấp ${u.rank_id}` : '-'}</TableCell>
                        <TableCell>
                          <div className="flex items-center">
                            <Switch checked={Boolean(u.is_active)} onCheckedChange={async (v) => {
                              const newVal = Boolean(v);
                              try {
                                const res: any = await usersApi.updateUser(u.id, { is_active: newVal });
                                queryClient.invalidateQueries({ queryKey: ['users'] });
                                const msg = res?.data?.message || res?.message;
                                toast({ title: msg || `Người dùng đã ${newVal ? 'kích hoạt' : 'vô hiệu hoá'}` });
                              } catch (e: any) {
                                const errMsg = e?.response?.data?.message || e?.message || 'Cập nhật thất bại';
                                toast({ title: errMsg, variant: 'destructive' });
                              }
                            }} />
                            <div className="ml-3 text-sm text-muted-foreground">{u.is_active ? t('common.active') : t('common.inactive')}</div>
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center">
                            <Switch checked={Boolean(u.is_approve_by_admin)} onCheckedChange={async (v) => {
                              const newVal = Boolean(v);
                              try {
                                const res: any = await usersApi.updateUser(u.id, { is_approve_by_admin: newVal });
                                queryClient.invalidateQueries({ queryKey: ['users'] });
                                const msg = res?.data?.message || res?.message;
                                toast({ title: msg || `Người dùng đã ${newVal ? 'được duyệt' : 'bị huỷ duyệt'}` });
                              } catch (e: any) {
                                const errMsg = e?.response?.data?.message || e?.message || 'Cập nhật thất bại';
                                toast({ title: errMsg, variant: 'destructive' });
                              }
                            }} />
                            <div className="ml-3 text-sm text-muted-foreground">{u.is_approve_by_admin ? t('admin.users.detail.approved') : t('admin.users.detail.notApproved')}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            {!showDeleted ? (
                              <>
                                <Button variant="ghost" size="sm" onClick={() => setDetailUserId(u.id)} title={t('admin.users.actions.view')}><Eye className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="sm" onClick={() => handleEdit(u)} title={t('admin.users.actions.edit')}><Edit className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(u.id)} title={t('admin.users.actions.delete')}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                              </>
                            ) : (
                              <Button variant="ghost" size="sm" onClick={() => restoreUserMutation.mutate(u.id)} disabled={restoreUserMutation.isPending} title="Khôi phục"><RotateCcw className="h-4 w-4" /></Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {pagination && pagination.totalPages > 1 && (
                <div className="flex justify-center mt-4">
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
        </TabsContent>
      </Tabs>

      {confirmDeleteId !== null && (
        <div>
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">Xác nhận xóa</h3>
              <p className="text-sm text-muted-foreground mt-2">Bạn có chắc muốn xóa người dùng này? Hành động này không thể hoàn tác.</p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Hủy</Button>
                <Button
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      actionRef.current?.deleteUser(confirmDeleteId);
                      setConfirmDeleteId(null);
                    }
                  }}
                >
                  Xác nhận
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      {detailUserId !== null && (
        <>
          <UserDetailDialog userId={detailUserId} onClose={() => setDetailUserId(null)} />
        </>
      )}
    </div>
  );
}