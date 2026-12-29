import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { branchesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Edit, Trash2, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import BranchAction, { BranchActionRef } from './BranchAction';

export default function Branches() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [detailBranchId, setDetailBranchId] = useState<number | null>(null);
  const actionRef = useRef<BranchActionRef | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: branchesData, isLoading } = useQuery({
    queryKey: ['branches', page, search],
    queryFn: async () => {
      const params: any = { page, limit: 10 };
      if (search) params.search = search;
      return await branchesApi.getBranches(params);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await branchesApi.deleteBranch(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || 'Xóa chi nhánh thành công' });
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || 'Lỗi xóa chi nhánh';
      toast({ title: errMsg, variant: 'destructive' });
    },
  });

  const handleEdit = (branch: any) => {
    actionRef.current?.openEdit(branch);
  };

  const branches = branchesData?.data?.branches || [];
  const pagination = branchesData?.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Chi nhánh</h1>
          <p className="text-muted-foreground">Quản lý chi nhánh công ty</p>
        </div>

        <BranchAction
          ref={actionRef}
          trigger={<Button className="bg-gradient-primary"><Plus className="mr-2 h-4 w-4" />Thêm chi nhánh</Button>}
          onSaved={() => {
            setPage(1);
            queryClient.invalidateQueries({ queryKey: ['branches'] });
          }}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Bộ lọc</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Tìm kiếm theo tên, mã, địa chỉ, email, điện thoại..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách chi nhánh</CardTitle>
          <CardDescription>
            {pagination && `Trang ${pagination.currentPage} / ${pagination.totalPages} (${pagination.totalItems} mục)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : branches.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">Không có chi nhánh</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên chi nhánh</TableHead>
                  <TableHead>Mã</TableHead>
                  <TableHead>Địa chỉ</TableHead>
                  <TableHead>Điện thoại</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Người quản lý</TableHead>
                  <TableHead>Thẻ (Tag)</TableHead>
                  <TableHead>Màu sắc</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branches.map((branch: any) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-medium">{branch.name}</TableCell>
                    <TableCell className="font-mono">{branch.code}</TableCell>
                    <TableCell className="break-words max-w-xs">{branch.address || '-'}</TableCell>
                    <TableCell>{branch.phone || '-'}</TableCell>
                    <TableCell className="break-words">{branch.email || '-'}</TableCell>
                    <TableCell>
                      {branch.User ? (
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={branch.User.avatar_url} />
                            <AvatarFallback>{branch.User.full_name?.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm">{branch.User.full_name}</span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {branch.tag ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-sm font-medium">
                          {branch.tag}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {branch.color ? (
                        <div className="flex items-center gap-2">
                          <div
                            className="w-6 h-6 rounded border border-gray-300"
                            style={{ backgroundColor: branch.color }}
                            title={branch.color}
                          />
                          <span className="font-mono text-xs">{branch.color}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {branch.created_at ? new Date(branch.created_at).toLocaleDateString('vi-VN') : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailBranchId(branch.id)}
                          title="Xem chi tiết"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(branch)}
                          title="Chỉnh sửa"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(branch.id)}
                          title="Xóa"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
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

          {confirmDeleteId !== null && (
            <div>
              <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setConfirmDeleteId(null)} />
              <div className="fixed inset-0 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                  <h3 className="text-lg font-semibold">Xác nhận xóa</h3>
                  <p className="text-sm text-muted-foreground mt-2">Bạn có chắc muốn xóa chi nhánh này? Hành động này không thể hoàn tác.</p>
                  <div className="flex justify-end space-x-2 mt-4">
                    <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Hủy</Button>
                    <Button
                      onClick={() => {
                        if (confirmDeleteId !== null) {
                          deleteMutation.mutate(confirmDeleteId);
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
        </CardContent>
      </Card>
    </div>
  );
}
