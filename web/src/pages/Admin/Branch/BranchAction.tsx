import React, { useState, forwardRef, useImperativeHandle } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { branchesApi, usersApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const branchSchema = z.object({
  name: z.string().min(2, 'Tên chi nhánh phải có ít nhất 2 ký tự'),
  code: z.string().min(1, 'Mã chi nhánh không được để trống'),
  description: z.string().optional(),
  address: z.string().min(1, 'Địa chỉ không được để trống'),
  phone: z.string().optional(),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  manager_id: z.number().optional().nullable(),
  tag: z.string().optional().nullable(),
  color: z.string().optional().nullable(),
});

type BranchFormData = z.infer<typeof branchSchema>;

interface BranchCreateData {
  name: string;
  code: string;
  description?: string;
  address: string;
  phone?: string;
  email?: string;
  manager_id?: number | null;
  tag?: string | null;
  color?: string | null;
}

interface BranchActionProps {
  trigger?: React.ReactNode;
  onSaved?: () => void;
  onEdit?: (branch: any) => void;
}

export interface BranchActionRef {
  openEdit: (branch: any) => void;
  openCreate: () => void;
}

export default forwardRef<BranchActionRef, BranchActionProps>(function BranchAction({ trigger, onSaved }: BranchActionProps, ref) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<any>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<BranchFormData>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: '',
      code: '',
      description: '',
      address: '',
      phone: '',
      email: '',
      manager_id: null,
      tag: null,
      color: null,
    },
  });

  const { data: managersData } = useQuery({
    queryKey: ['users', 'managers'],
    queryFn: async () => {
      const result = await usersApi.getUsers({ page: 1, limit: 100 });
      return result?.data?.users || [];
    },
  });

  const managers = managersData?.filter((u: any) => u.role === 'admin' || u.role === 'provider') || [];

  const createMutation = useMutation({
    mutationFn: async (data: BranchFormData) => {
      const createData: BranchCreateData = {
        name: data.name!,
        code: data.code!,
        description: data.description,
        address: data.address!,
        phone: data.phone,
        email: data.email,
        manager_id: data.manager_id,
        tag: data.tag,
        color: data.color,
      };

      if (imageFile) {
        const formData = new FormData();
        Object.entries(createData).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, String(value));
          }
        });
        formData.append('image', imageFile);
        return await branchesApi.createBranch(formData);
      }

      return await branchesApi.createBranch(createData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      const msg = res?.data?.message || res?.message || 'Tạo chi nhánh thành công';
      toast({ title: msg });
      setOpen(false);
      form.reset();
      setImageFile(null);
      onSaved?.();
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || 'Lỗi tạo chi nhánh';
      toast({ title: errMsg, variant: 'destructive' });

      if (errMsg.includes('code') || errMsg.includes('unique')) {
        form.setError('code', { message: 'Mã chi nhánh này đã tồn tại' });
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: BranchFormData) => {
      if (!editingBranch?.id) throw new Error('Missing branch ID');
      const updateData = {
        name: data.name,
        code: data.code,
        description: data.description,
        address: data.address,
        phone: data.phone,
        email: data.email,
        manager_id: data.manager_id,
        tag: data.tag,
        color: data.color,
      };

      if (imageFile) {
        const formData = new FormData();
        Object.entries(updateData).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            formData.append(key, String(value));
          }
        });
        formData.append('image', imageFile);
        return await branchesApi.updateBranch(editingBranch.id, formData);
      }

      return await branchesApi.updateBranch(editingBranch.id, updateData);
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['branches'] });
      const msg = res?.data?.message || res?.message || 'Cập nhật chi nhánh thành công';
      toast({ title: msg });
      setOpen(false);
      form.reset();
      setImageFile(null);
      setEditingBranch(null);
      onSaved?.();
    },
    onError: (error: any) => {
      const errMsg = error?.response?.data?.message || error?.message || 'Lỗi cập nhật chi nhánh';
      toast({ title: errMsg, variant: 'destructive' });

      if (errMsg.includes('code') || errMsg.includes('unique')) {
        form.setError('code', { message: 'Mã chi nhánh này đã tồn tại' });
      }
    },
  });

  const openEdit = (branch: any) => {
    setEditingBranch(branch);
    form.reset({
      name: branch.name,
      code: branch.code,
      description: branch.description || '',
      address: branch.address,
      phone: branch.phone || '',
      email: branch.email || '',
      manager_id: branch.manager_id || null,
      tag: branch.tag || null,
      color: branch.color || null,
    });
    setImageFile(null);
    setOpen(true);
  };

  const openCreate = () => {
    setEditingBranch(null);
    form.reset();
    setImageFile(null);
    setOpen(true);
  };

  useImperativeHandle(ref, () => ({
    openEdit,
    openCreate
  }), []);

  const onSubmit = async (data: BranchFormData) => {
    if (editingBranch) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingBranch ? 'Chỉnh sửa chi nhánh' : 'Thêm chi nhánh mới'}
          </DialogTitle>
          <DialogDescription>
            {editingBranch ? 'Cập nhật thông tin chi nhánh' : 'Tạo chi nhánh mới cho công ty'}
          </DialogDescription>
        </DialogHeader>

        <Card>
          <CardContent className="pt-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tên chi nhánh *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Tên chi nhánh" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mã chi nhánh *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Mã chi nhánh (duy nhất)" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="email@example.com" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Điện thoại</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="+84 123 456 789" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Địa chỉ *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Địa chỉ chi nhánh" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="manager_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Người quản lý</FormLabel>
                      <Select
                        value={field.value ? String(field.value) : "none"}
                        onValueChange={(val) => field.onChange(val === "none" ? null : Number(val))}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn người quản lý (tùy chọn)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Không chọn</SelectItem>
                          {managers.map((manager: any) => (
                            <SelectItem key={manager.id} value={String(manager.id)}>
                              {manager.full_name} ({manager.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="tag"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Thẻ (Tag)</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ''} placeholder="Nhãn chi nhánh (tùy chọn)" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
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
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mô tả</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Mô tả về chi nhánh" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormItem>
                  <FormLabel>Hình ảnh chi nhánh</FormLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setImageFile(e.target.files[0]);
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setOpen(false);
                      setEditingBranch(null);
                      setImageFile(null);
                      form.reset();
                    }}
                    disabled={isLoading}
                  >
                    Hủy
                  </Button>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {editingBranch ? 'Cập nhật' : 'Thêm mới'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
});
