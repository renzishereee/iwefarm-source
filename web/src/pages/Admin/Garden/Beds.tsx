import SmartPagination from "@/components/ui/smart-pagination";
import React from "react";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { bedsApi, gardensApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import BedAction from "./BedAction";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Sprout,
  MapPin,
  Eye,
  EyeOff,
  Check,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

type BedFormData = any;

export default function BedsPage(): JSX.Element {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const [gardenFilter, setGardenFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingBed, setEditingBed] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bedToDelete, setBedToDelete] = useState<any>(null);

  const [gridEdit, setGridEdit] = useState<
    Record<
      number,
      { rows: number; cols: number; isEditing: boolean; saving?: boolean }
    >
  >({});

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { user } = useAuth();
  const isProvider = user?.role === "provider";

  const bedSchema = z.object({
    name: z.string().min(1, t("admin.beds.validation.name")),
    garden_id: z.number().min(1, t("admin.beds.validation.garden")),
    description: z.string().optional(),
    area: z.number().min(0, t("admin.beds.validation.area")),
    soil_type: z.string().optional(),
    irrigation_type: z.string().optional(),
    number_cell: z.number().min(0, t("admin.beds.validation.number_cell")),
    rows: z.number().min(0).optional(),
    columns: z.number().min(0).optional(),
    status: z.enum(["active", "inactive", "maintenance"]),
  });

  const form = useForm<any>({
    resolver: zodResolver(bedSchema as any),
    defaultValues: {
      name: "",
      garden_id: 0,
      description: "",
      area: 0,
      soil_type: "",
      irrigation_type: "",
      number_cell: 0,
      rows: 0,
      columns: 0,
      status: "active",
    },
  });

  const { data: bedsData, isLoading } = useQuery({
    queryKey: [
      "beds",
      user?.role,
      page,
      search,
      gardenFilter,
      statusFilter,
      visibilityFilter,
    ],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
        ...(gardenFilter &&
          gardenFilter !== "all" && { garden_id: Number(gardenFilter) }),
        ...(statusFilter && statusFilter !== "all" && { status: statusFilter }),
        is_visible:
          visibilityFilter === "visible"
            ? true
            : visibilityFilter === "hidden"
              ? false
              : "all",
      };
      if (isProvider) {
        return await bedsApi.getProviderBeds(params);
      }
      return await bedsApi.getBeds(params);
    },
  });

  const { data: gardensData } = useQuery({
    queryKey: ["gardens-for-beds", user?.role],
    queryFn: async () => {
      if (isProvider) {
        return await gardensApi.getProviderGardens({ limit: 100 });
      }
      return await gardensApi.getGardens({ limit: 100 });
    },
  });

  const createBedMutation = useMutation({
    mutationFn: async (bedData: BedFormData) => bedsApi.createBed(bedData),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["beds"] });
      setIsCreateOpen(false);
      form.reset();
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t("admin.beds.createSuccess") });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t("admin.beds.createError");
      toast({
        title: t("common.error"),
        description: msg,
        variant: "destructive",
      });
    },
  });

  const updateBedMutation = useMutation({
    mutationFn: async ({
      id,
      bedData,
    }: {
      id: number;
      bedData: Partial<BedFormData>;
    }) => bedsApi.updateBed(id, bedData),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["beds"] });
      setEditingBed(null);
      form.reset();
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t("admin.beds.updateSuccess") });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t("admin.beds.updateError");
      toast({
        title: t("common.error"),
        description: msg,
        variant: "destructive",
      });
    },
  });

  const deleteBedMutation = useMutation({
    mutationFn: async (id: number) => bedsApi.deleteBed(id),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["beds"] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || t("admin.beds.deleteSuccess") });
      setDeleteDialogOpen(false);
      setBedToDelete(null);
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        t("admin.beds.deleteError");
      toast({
        title: t("common.error"),
        description: msg,
        variant: "destructive",
      });
      setDeleteDialogOpen(false);
      setBedToDelete(null);
    },
  });

  const toggleBedVisibilityMutation = useMutation({
    mutationFn: async ({ id, isVisible }: { id: number; isVisible: boolean }) =>
      bedsApi.updateBed(id, { is_visible: isVisible }),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["beds"] });
      const msg = res?.data?.message || res?.message;
      toast({ title: msg || "Đã cập nhật hiển thị luống" });
    },
    onError: (error: any) => {
      const msg =
        error?.response?.data?.message ||
        error?.message ||
        "Không thể cập nhật hiển thị luống";
      toast({
        title: t("common.error"),
        description: msg,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BedFormData) => {
    const rows = Number(data.rows) || 0;
    const columns = Number(data.columns) || 0;
    const total =
      rows > 0 && columns > 0 ? rows * columns : Number(data.number_cell || 0);
    const payload = {
      ...data,
      number_cell: total,
      rows: rows > 0 ? rows : undefined,
      columns: columns > 0 ? columns : undefined,
    };

    if (editingBed)
      updateBedMutation.mutate({ id: editingBed.id, bedData: payload });
    else createBedMutation.mutate(payload);
  };

  const handleEdit = (bed: any) => {
    setEditingBed(bed);
    form.reset({
      name: bed.name,
      garden_id: bed.garden_id,
      description: bed.description || "",
      area: bed.area,
      number_cell: bed.number_cell || bed.total_cells || 0,
      soil_type: bed.soil_type || "",
      irrigation_type: bed.irrigation_type || "",
      status: bed.status,
    });
    setIsCreateOpen(true);
  };

  const beds = bedsData?.data?.beds || [];
  const gardens = gardensData?.data?.gardens || [];
  const pagination = bedsData?.data?.pagination;

  useEffect(() => {
    const init: Record<
      number,
      { rows: number; cols: number; isEditing: boolean }
    > = {};
    beds.forEach((b: any) => {
      const rows =
        b.rows ??
        (b.columns
          ? Math.ceil((b.number_cell || b.total_cells || 0) / (b.columns || 1))
          : 1);
      const cols =
        b.columns ??
        (b.rows
          ? Math.ceil((b.number_cell || b.total_cells || 0) / (b.rows || 1))
          : b.number_cell || b.total_cells || 0);
      init[b.id] = {
        rows: Number(rows) || 0,
        cols: Number(cols) || 0,
        isEditing: false,
      };
    });
    setGridEdit((prev) => ({ ...init, ...prev }));
  }, [beds]);

  const [bedCells, setBedCells] = useState<
    Record<number, Array<{ plant?: string; status?: string }>>
  >({});
  const [activeCell, setActiveCell] = useState<{
    bedId: number;
    index: number;
  } | null>(null);

  useEffect(() => {
    const init: Record<number, Array<{ plant?: string; status?: string }>> = {};
    beds.forEach((b) => {
      if (!bedCells[b.id]) {
        init[b.id] =
          b.cells && Array.isArray(b.cells)
            ? b.cells.map((c: any) => ({ plant: c.plant, status: c.status }))
            : Array.from({ length: b.number_cell || b.total_cells || 0 }).map(
                () => ({}),
              );
      }
    });
    if (Object.keys(init).length) setBedCells((prev) => ({ ...init, ...prev }));
  }, [beds]);

  const saveCell = (
    bedId: number,
    index: number,
    data: { plant?: string; status?: string },
  ) => {
    setBedCells((prev) => {
      const arr = prev[bedId] ? [...prev[bedId]] : [];
      arr[index] = { ...(arr[index] || {}), ...data };
      return { ...prev, [bedId]: arr };
    });

    const bed = beds.find((b) => b.id === bedId);
    const currentCells = bedCells[bedId]
      ? [...bedCells[bedId]]
      : bed?.cells
        ? [...bed.cells]
        : Array.from({ length: bed?.number_cell || bed?.total_cells || 0 }).map(
            () => ({}),
          );
    currentCells[index] = { ...(currentCells[index] || {}), ...data };
    bedsApi
      .updateBed(bedId, { cells: currentCells })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["beds"] });
        toast({ title: t("admin.cells.saveSuccess") });
      })
      .catch(() => {
      });
  };

  const getGardenName = (gardenId: number) => {
    const garden = gardens.find((g) => g.id === gardenId);
    return garden ? garden.name : t("common.unknown");
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: {
        label: t("admin.beds.status.active"),
        variant: "default" as const,
      },
      inactive: {
        label: t("admin.beds.status.inactive"),
        variant: "secondary" as const,
      },
      maintenance: {
        label: t("admin.beds.status.maintenance"),
        variant: "outline" as const,
      },
    };
    const config =
      statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getVisibilityBadge = (isVisible: boolean | undefined) =>
    isVisible === false ? (
      <Badge
        variant="secondary"
        className="bg-slate-100 text-slate-700 border-slate-200"
      >
        {t("admin.beds.visibility.hidden")}
      </Badge>
    ) : (
      <Badge variant="outline" className="border-green-200 text-green-700">
        {t("admin.beds.visibility.visible")}
      </Badge>
    );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("admin.beds.title")}
          </h1>
          <p className="text-muted-foreground">{t("admin.beds.description")}</p>
        </div>

        <BedAction
          trigger={
            <Button className="bg-gradient-primary">
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.beds.add")}
            </Button>
          }
          gardens={gardens}
          onDone={() => {}}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.beds.filters.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("admin.beds.filters.searchPlaceholder")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={gardenFilter} onValueChange={setGardenFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue
                  placeholder={t("admin.beds.filters.chooseGarden")}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("admin.beds.filters.allGardens")}
                </SelectItem>
                {gardens.map((garden) => (
                  <SelectItem key={garden.id} value={garden.id.toString()}>
                    {garden.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue
                  placeholder={t("admin.beds.filters.chooseStatus")}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {t("admin.beds.filters.allStatuses")}
                </SelectItem>
                <SelectItem value="active">
                  {t("admin.beds.status.active")}
                </SelectItem>
                <SelectItem value="inactive">
                  {t("admin.beds.status.inactive")}
                </SelectItem>
                <SelectItem value="maintenance">
                  {t("admin.beds.status.maintenance")}
                </SelectItem>
              </SelectContent>
            </Select>
            <Select value={visibilityFilter} onValueChange={setVisibilityFilter}>
              <SelectTrigger className="w-full md:w-[220px]">
                <SelectValue placeholder={t("admin.beds.visibility.filterPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.beds.visibility.all")}</SelectItem>
                <SelectItem value="visible">{t("admin.beds.visibility.visible")}</SelectItem>
                <SelectItem value="hidden">{t("admin.beds.visibility.hidden")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.beds.listTitle")}</CardTitle>
          <CardDescription>
            {pagination &&
              t("admin.beds.showingResults", {
                count: beds.length,
                total: pagination.totalItems,
              })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : beds.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t("admin.beds.noBeds")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.beds.fields.name")}</TableHead>
                  <TableHead>{t("admin.beds.fields.garden")}</TableHead>
                  <TableHead>{t("admin.beds.fields.number_cell")}</TableHead>
                  <TableHead>{t("admin.beds.fields.status")}</TableHead>
                  <TableHead>{t("admin.beds.fields.birth_date")}</TableHead>
                  <TableHead>{t("admin.beds.fields.age")}</TableHead>
                  <TableHead>{t("admin.beds.table.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {beds.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-center text-sm text-muted-foreground py-8"
                    >
                      {t("admin.beds.noBeds")}
                    </TableCell>
                  </TableRow>
                )}

                {beds.map((bed: any) => (
                  <TableRow key={bed.id}>
                    <TableCell>
                      <div className="font-medium">{bed.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {bed.description || "-"}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {getGardenName(bed.garden_id)}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm font-medium">
                        {typeof (bed.number_cells || bed.total_cells) ===
                        "number"
                          ? bed.number_cells || bed.total_cells
                          : Array.isArray(bed.cells)
                            ? bed.cells.length
                            : 0}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        {getStatusBadge(bed.status)}
                        {getVisibilityBadge(bed.is_visible)}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {bed.birth_date
                          ? new Date(bed.birth_date).toLocaleDateString("vi-VN")
                          : "-"}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="text-sm text-muted-foreground">
                        {bed.age ?? "-"} năm
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            navigate(
                              `/dashboard/gardens/${bed.garden_id}/beds/${bed.id}`,
                            )
                          }
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          title={
                            bed.is_visible === false
                              ? "Hiện luống ở cửa hàng"
                              : "Ẩn luống khỏi cửa hàng"
                          }
                          disabled={toggleBedVisibilityMutation.isPending}
                          onClick={() =>
                            toggleBedVisibilityMutation.mutate({
                              id: bed.id,
                              isVisible: bed.is_visible === false,
                            })
                          }
                        >
                          {bed.is_visible === false ? (
                            <Eye className="h-4 w-4 text-green-700" />
                          ) : (
                            <EyeOff className="h-4 w-4 text-slate-600" />
                          )}
                        </Button>
                        <BedAction
                          trigger={
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          }
                          bed={bed}
                          gardens={gardens}
                          onDone={() => {}}
                        />
                        <Dialog
                          open={deleteDialogOpen && bedToDelete?.id === bed.id}
                          onOpenChange={(open) => {
                            if (!open) {
                              setDeleteDialogOpen(false);
                              setBedToDelete(null);
                            }
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setBedToDelete(bed);
                                setDeleteDialogOpen(true);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-sm">
                            <DialogHeader>
                              <DialogTitle>
                                {t("admin.beds.confirmDelete.title")}
                              </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <p>
                                {t("admin.beds.confirmDelete.message", {
                                  name: bedToDelete?.name,
                                })}
                              </p>
                              <div className="flex justify-end space-x-2">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    setDeleteDialogOpen(false);
                                    setBedToDelete(null);
                                  }}
                                >
                                  {t("common.cancel")}
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() =>
                                    bedToDelete &&
                                    deleteBedMutation.mutate(bedToDelete.id)
                                  }
                                  disabled={deleteBedMutation.isPending}
                                >
                                  {deleteBedMutation.isPending
                                    ? t("common.loading")
                                    : t("common.delete")}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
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
      {activeCell && (
        <Dialog
          open={true}
          onOpenChange={(o) => {
            if (!o) setActiveCell(null);
          }}
        >
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>
                {t("admin.cells.dialog.title", {
                  index: activeCell.index + 1,
                  bedId: activeCell.bedId,
                })}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm mb-1">
                  {t("admin.cells.fields.plant")}
                </label>
                <Input
                  defaultValue={
                    bedCells[activeCell.bedId]?.[activeCell.index]?.plant || ""
                  }
                  onBlur={(e) =>
                    saveCell(activeCell.bedId, activeCell.index, {
                      plant: e.target.value,
                    })
                  }
                />
              </div>
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setActiveCell(null)}>
                  {t("common.close")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
