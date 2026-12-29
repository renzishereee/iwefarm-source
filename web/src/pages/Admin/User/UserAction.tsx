import React, { forwardRef, useImperativeHandle, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import * as z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import PermissionPicker from "@/components/permissions/PermissionPicker";

type UserFormData = {
  full_name: string;
  email: string;
  password?: string;
  role: "admin" | "provider" | "user" | "staff" | "manager";
  phone?: string;
  gender?: "male" | "female" | "other";
  dob?: string;
  address?: string;
  bio?: string;
  permissions?: Record<string, boolean> | null;
};

export type UserActionRef = {
  openCreate: () => void;
  openEdit: (user: any) => void;
  deleteUser: (id: number) => void;
};

type Props = {
  trigger?: React.ReactNode;
  onSaved?: () => void;
};

const UserAction = forwardRef<UserActionRef, Props>(
  ({ trigger, onSaved }, ref) => {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();

    const [isOpen, setIsOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<any | null>(null);
    const [customPermissions, setCustomPermissions] = useState<Record<
      string,
      boolean
    > | null>(null);

    const userSchema = z.object({
      full_name: z.string().min(1, t("admin.users.validation.fullName")),
      email: z.string().email(t("admin.users.validation.email")),
      password: z.string().superRefine((val, ctx) => {
        if (!editingUser) {
          if (!val || val.length < 6) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t("admin.users.validation.passwordMin"),
            });
          }
        } else {
          if (val && val.length < 6) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: t("admin.users.validation.passwordMin"),
            });
          }
        }
      }),
      role: z.enum(["admin", "provider", "user", "staff", "manager"]),
      phone: z.string().optional(),
      gender: z.enum(["male", "female", "other"]).optional(),
      dob: z.string().optional(),
      address: z.string().optional(),
      bio: z.string().optional(),
    });

    const form = useForm<UserFormData>({
      resolver: zodResolver(userSchema),
      defaultValues: {
        full_name: "",
        email: "",
        password: "",
        role: "user",
        phone: "",
        gender: "male",
        dob: "",
        address: "",
        bio: "",
      },
    });

    const createUserMutation = useMutation({
      mutationFn: async (userData: UserFormData) =>
        await usersApi.createUser(userData),
      onSuccess: (res: any) => {
        queryClient.invalidateQueries({ queryKey: ["users"] });
        setIsOpen(false);
        form.reset();
        const msg = res?.data?.message || res?.message;
        toast({ title: msg || "Tạo người dùng thành công" });
        onSaved?.();
      },
      onError: (err: any) => {
        const errMsg =
          err?.response?.data?.message ||
          err?.message ||
          "Không thể tạo người dùng";
        toast({ title: "Lỗi", description: errMsg, variant: "destructive" });
      },
    });

    const updateUserMutation = useMutation({
      mutationFn: async ({
        id,
        userData,
      }: {
        id: number;
        userData: Partial<UserFormData>;
      }) => await usersApi.updateUser(id, userData),
      onSuccess: (res: any) => {
        queryClient.invalidateQueries({ queryKey: ["users"] });
        setIsOpen(false);
        setEditingUser(null);
        form.reset();
        const msg = res?.data?.message || res?.message;
        toast({ title: msg || "Cập nhật thành công" });
        onSaved?.();
      },
      onError: (err: any) => {
        const errMsg =
          err?.response?.data?.message || err?.message || "Không thể cập nhật";
        toast({ title: "Lỗi", description: errMsg, variant: "destructive" });
      },
    });

    const deleteUserMutation = useMutation({
      mutationFn: async (id: number) => await usersApi.deleteUser(id),
      onSuccess: (res: any) => {
        queryClient.invalidateQueries({ queryKey: ["users"] });
        const msg = res?.data?.message || res?.message;
        toast({ title: msg || "Xóa người dùng thành công" });
        onSaved?.();
      },
      onError: (err: any) => {
        const errMsg =
          err?.response?.data?.message || err?.message || "Không thể xóa";
        toast({ title: "Lỗi", description: errMsg, variant: "destructive" });
      },
    });

    useImperativeHandle(ref, () => ({
      openCreate: () => {
        setEditingUser(null);
        form.reset();
        setCustomPermissions(null);
        setIsOpen(true);
      },
      openEdit: (user: any) => {
        setEditingUser(user);
        form.reset({
          full_name: user.full_name,
          email: user.email,
          password: "",
          role: user.role,
          phone: user.phone || "",
          gender: user.gender || "male",
          dob: user.dob || "",
          address: Array.isArray(user.address)
            ? user.address.join("\n")
            : user.address || "",
          bio: Array.isArray(user.bio) ? user.bio.join(", ") : user.bio || "",
        });
        setCustomPermissions(user.permissions || null);
        setIsOpen(true);
      },
      deleteUser: (id: number) => {
        deleteUserMutation.mutate(id);
      },
    }));

    const onSubmit = (data: UserFormData) => {
      const submitData = { ...data, permissions: customPermissions };
      if (editingUser)
        updateUserMutation.mutate({ id: editingUser.id, userData: submitData });
      else createUserMutation.mutate(submitData);
    };

    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        {trigger ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary">
              <Plus className="mr-2 h-4 w-4" /> {t("admin.users.create")}
            </Button>
          </DialogTrigger>
        )}

        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingUser
                ? t("admin.users.detail.editTitle")
                : t("admin.users.detail.createTitle")}
            </DialogTitle>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="flex flex-col max-h-[85vh]"
            >
              <div className="flex-1 overflow-y-auto px-1 py-2 pr-2 space-y-4 max-h-[65vh]">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {t("admin.users.detail.fullName")}
                        </FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                        <FormLabel>{t("admin.users.detail.email")}</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {editingUser
                            ? t("admin.users.detail.passwordNew")
                            : t("admin.users.detail.password")}
                        </FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("admin.users.detail.role")}</FormLabel>
                        <Select
                          onValueChange={(val) => {
                            field.onChange(val);
                            setCustomPermissions(null);
                          }}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="admin">
                              {t("admin.users.roles.admin") || "Admin"}
                            </SelectItem>
                            <SelectItem value="provider">
                              {t("admin.users.roles.provider") ||
                                "Nhà cung cấp"}
                            </SelectItem>
                            <SelectItem value="manager">
                              {t("admin.users.roles.manager") || "Quản lý"}
                            </SelectItem>
                            <SelectItem value="staff">
                              {t("admin.users.roles.staff") || "Nhân viên"}
                            </SelectItem>
                            <SelectItem value="user">
                              {t("admin.users.roles.user") || "Người dùng"}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {form.watch("role") && (
                  <div className="border-t pt-4 mt-2">
                    <PermissionPicker
                      role={form.watch("role")}
                      value={customPermissions}
                      onChange={setCustomPermissions}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("admin.users.detail.phone")}</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("admin.users.detail.gender")}</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="male">
                              {t("admin.users.genders.male")}
                            </SelectItem>
                            <SelectItem value="female">
                              {t("admin.users.genders.female")}
                            </SelectItem>
                            <SelectItem value="other">
                              {t("admin.users.genders.other")}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="dob"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.users.detail.dob")}</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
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
                      <FormLabel>{t("admin.users.detail.address")}</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("admin.users.detail.bio")}</FormLabel>
                      <FormControl>
                        <Textarea {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end space-x-4 border-t pt-4 mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsOpen(false);
                    setEditingUser(null);
                    form.reset();
                  }}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={
                    createUserMutation.isPending || updateUserMutation.isPending
                  }
                >
                  {editingUser ? t("common.update") : t("common.create")}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    );
  },
);

export default UserAction;
