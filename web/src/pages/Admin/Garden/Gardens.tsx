import SmartPagination from "@/components/ui/smart-pagination";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { gardensApi } from "@/lib/api";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import GardenAction from "./GardenAction";
import * as z from "zod";
import { Plus, Search, Edit, Trash2, MapPin, Eye } from "lucide-react";
import { useTranslation } from "react-i18next";
import { bedsApi } from "@/lib/api";
import { useMemo } from "react";
import { useToast } from "@/hooks/use-toast";

export default function GardensPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.role === "provider";
  const { t } = useTranslation();

  const gardenSchema = z.object({
    name: z.string().min(1, t("admin.gardens.validation.nameRequired")),
    location: z.string().min(1, t("admin.gardens.validation.locationRequired")),
    description: z.string().optional(),
  });

  type GardenFormData = z.infer<typeof gardenSchema>;
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: gardensData, isLoading } = useQuery({
    queryKey: ["gardens", user?.role, page, search],
    queryFn: async () => {
      const params = {
        page,
        limit: 10,
        ...(search && { search }),
      };
      if (isProvider) {
        return await gardensApi.getProviderGardens(params);
      }
      return await gardensApi.getGardens(params);
    },
  });

  const createGardenMutation = useMutation({
    mutationFn: async (gardenData: GardenFormData) => {
      return await gardensApi.createGarden(gardenData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gardens"] });
      toast({ title: t("admin.gardens.createSuccess") });
    },
    onError: (error: any) => {
      toast({
        title: "Lỗi",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateGardenMutation = useMutation({
    mutationFn: async ({
      id,
      gardenData,
    }: {
      id: number;
      gardenData: Partial<GardenFormData>;
    }) => {
      return await gardensApi.updateGarden(id, gardenData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gardens"] });
      toast({ title: t("admin.gardens.updateSuccess") });
    },
  });

  const deleteGardenMutation = useMutation({
    mutationFn: async (id: number) => {
      return await gardensApi.deleteGarden(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gardens"] });
      toast({ title: t("admin.gardens.deleteSuccess") });
    },
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const gardens = gardensData?.data?.gardens || [];
  const pagination = gardensData?.data?.pagination;
  const [selectedGarden, setSelectedGarden] = useState<any | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [expandedBedId, setExpandedBedId] = useState<number | null>(null);

  const { data: allBedsData } = useQuery({
    queryKey: ["beds", "all", user?.role],
    queryFn: async () => {
      if (isProvider) {
        return await bedsApi.getProviderBeds({ limit: 1000 });
      }
      return await bedsApi.getBeds({ limit: 1000, is_visible: "all" });
    },
  });

  const allBeds = allBedsData?.data?.beds || [];
  const selectedBeds = selectedGarden
    ? allBeds.filter((b: any) => b.garden_id === selectedGarden.id)
    : [];

  const gardenBedsMap = useMemo(() => {
    const map: Record<number, { beds: any[]; totalPlanted: number }> = {};
    for (const b of allBeds) {
      const gid = b.garden_id;
      if (!map[gid]) map[gid] = { beds: [], totalPlanted: 0 };
      map[gid].beds.push(b);
      const cells = Array.isArray(b.cells) ? b.cells : [];
      const planted = cells.filter(
        (c: any) => c && (c.plant || c.status),
      ).length;
      map[gid].totalPlanted += planted;
    }
    return map;
  }, [allBeds]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("admin.gardens.listTitle")}
          </h1>
          <p className="text-muted-foreground">
            {t("admin.gardens.description")}
          </p>
        </div>

        <GardenAction
          trigger={
            <Button className="bg-gradient-primary">
              <Plus className="mr-2 h-4 w-4" />
              {t("admin.gardens.add")}
            </Button>
          }
          onDone={() => {
            setPage(1);
          }}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.gardens.filters.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("admin.gardens.filters.placeholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.gardens.listTitle")}</CardTitle>
          <CardDescription>
            {pagination &&
              t("admin.gardens.showingResults", {
                count: gardens.length,
                total: pagination.totalItems,
              })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : gardens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {t("admin.gardens.noGardens")}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.gardens.table.garden")}</TableHead>
                  <TableHead>{t("admin.gardens.table.location")}</TableHead>
                  <TableHead>{t("admin.gardens.table.image")}</TableHead>
                  <TableHead>{t("admin.gardens.table.createdAt")}</TableHead>
                  <TableHead>{t("admin.gardens.table.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gardens.map((garden: any) => {
                  const url =
                    garden.image ||
                    garden.image_url ||
                    garden.imageUrl ||
                    garden.thumbnail;
                  return (
                    <TableRow key={garden.id}>
                      <TableCell>
                        <div className="font-medium" title={garden.name}>
                          {garden.name}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {garden.description
                            ? garden.description.slice(0, 80) +
                              (garden.description.length > 80 ? "..." : "")
                            : ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {garden.location}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="h-16 w-36 overflow-hidden rounded bg-muted">
                          {url ? (
                            <img
                              loading="lazy"
                              src={url}
                              alt={garden.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                              -
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {garden.created_at
                            ? new Date(garden.created_at).toLocaleDateString(
                                "vi-VN",
                              )
                            : "-"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedGarden(garden);
                              setIsDetailsOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <GardenAction
                            trigger={
                              <Button variant="ghost" size="sm" className="p-2">
                                <Edit className="h-4 w-4" />
                              </Button>
                            }
                            garden={garden}
                            onDone={() => {
                            }}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(garden.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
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
      <Dialog
        open={isDetailsOpen}
        onOpenChange={(v) => {
          setIsDetailsOpen(v);
          if (!v) setExpandedBedId(null);
        }}
      >
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {t("admin.gardens.dialog.detailTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            {selectedGarden ? (
              <div className="space-y-6 p-6">
                <div>
                  <h3 className="font-semibold text-lg mb-3">Hình ảnh vườn</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {(() => {
                      const imgs: string[] = [];
                      const raw =
                        selectedGarden.image ||
                        selectedGarden.images ||
                        selectedGarden.image_url ||
                        selectedGarden.thumbnail;
                      if (Array.isArray(raw)) imgs.push(...raw);
                      else if (raw && typeof raw === "string") {
                        try {
                          const p = JSON.parse(raw);
                          if (Array.isArray(p)) imgs.push(...p);
                          else imgs.push(raw);
                        } catch (e) {
                          imgs.push(raw);
                        }
                      }
                      if (imgs.length > 0) {
                        return imgs.map((src, idx) => (
                          <div
                            key={idx}
                            className="relative group overflow-hidden rounded-lg border"
                          >
                            <img
                              src={src}
                              alt={`${selectedGarden.name}-${idx}`}
                              className="w-full h-40 object-cover hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                        ));
                      }
                      return (
                        <div className="col-span-full w-full h-40 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center border-2 border-dashed">
                          <span className="text-muted-foreground">
                            Không có hình ảnh
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-lg border">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h2 className="text-3xl font-bold text-gray-900 mb-2">
                        {selectedGarden.name}
                      </h2>
                      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-2">
                        <MapPin className="h-4 w-4" />
                        <span>{selectedGarden.location}</span>
                      </div>
                      <Badge variant="outline" className="mb-2">
                        ID: {selectedGarden.id}
                      </Badge>
                    </div>
                  </div>
                  {selectedGarden.description && (
                    <p className="text-sm text-gray-700">
                      {selectedGarden.description}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <label className="text-xs font-semibold text-blue-700 uppercase">
                      Số cây trồng
                    </label>
                    <p className="text-2xl font-bold text-blue-900 mt-1">
                      {gardenBedsMap[selectedGarden.id]?.totalPlanted ?? 0}
                    </p>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                    <label className="text-xs font-semibold text-purple-700 uppercase">
                      Số lô đất
                    </label>
                    <p className="text-2xl font-bold text-purple-900 mt-1">
                      {selectedBeds.length}
                    </p>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                    <label className="text-xs font-semibold text-orange-700 uppercase">
                      Ngày tạo
                    </label>
                    <p className="text-lg font-bold text-orange-900 mt-1">
                      {selectedGarden.created_at
                        ? new Date(
                            selectedGarden.created_at,
                          ).toLocaleDateString("vi-VN")
                        : "-"}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-lg mb-3 border-b pb-2">
                    Danh sách lô đất ({selectedBeds.length})
                  </h3>
                  {selectedBeds.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground bg-gray-50 rounded-lg">
                      {t("admin.gardens.card.noBeds")}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {selectedBeds.map((bed: any) => {
                        const count =
                          bed.number_cell ||
                          bed.total_cells ||
                          (Array.isArray(bed.cells) ? bed.cells.length : 0) ||
                          0;
                        const plantedCount = Array.isArray(bed.cells)
                          ? bed.cells.filter(
                              (c: any) => c && (c.plant || c.status),
                            ).length
                          : 0;
                        const expanded = expandedBedId === bed.id;
                        return (
                          <div
                            key={bed.id}
                            className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                          >
                            <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBedId(expanded ? null : bed.id)
                                }
                                className="text-left w-full"
                              >
                                <div className="font-semibold text-gray-900 text-lg mb-2">
                                  {bed.name ||
                                    t("admin.beds.fallbackName", {
                                      id: bed.id,
                                    })}
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">
                                    <span className="font-semibold text-green-600"></span>
                                    {count} ô
                                  </span>
                                  <span className="text-gray-500 text-xs">
                                    {expanded ? "▼" : "▶"} Chi tiết
                                  </span>
                                </div>
                              </button>
                            </div>

                            <div className="p-4">
                              {expanded ? (
                                Array.isArray(bed.cells) &&
                                bed.cells.length > 0 ? (
                                  <div>
                                    <p className="text-xs font-semibold text-gray-600 mb-3 uppercase">
                                      Chi tiết ô trồng
                                    </p>
                                    <div className="grid grid-cols-4 gap-2">
                                      {bed.cells.map((c: any, i: number) => (
                                        <div
                                          key={i}
                                          className={`p-2 border rounded text-xs font-medium text-center transition-colors ${
                                            c?.plant || c?.status
                                              ? "bg-green-50 border-green-300 text-green-700"
                                              : "bg-gray-50 border-gray-300 text-gray-500"
                                          }`}
                                        >
                                          <div className="truncate">
                                            {c?.plant
                                              ? c.plant
                                              : t("admin.cells.empty")}
                                          </div>
                                          {c?.status && (
                                            <div className="text-xs opacity-75">
                                              {c.status}
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-sm text-muted-foreground text-center py-4">
                                    {t("admin.beds.noCells")}
                                  </div>
                                )
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={() =>
                                    navigate(
                                      `/dashboard/gardens/${selectedGarden.id}/beds/${bed.id}`,
                                    )
                                  }
                                >
                                  Xem chi tiết →
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">
                  {t("admin.gardens.noGardenSelected")}
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {confirmDeleteId !== null && (
        <div>
          <div
            className="fixed inset-0 bg-black/30 z-40"
            onClick={() => setConfirmDeleteId(null)}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
              <h3 className="text-lg font-semibold">
                {t("admin.gardens.confirmDelete.title")}
              </h3>
              <p className="text-sm text-muted-foreground mt-2">
                {t("admin.gardens.confirmDelete.message")}
              </p>
              <div className="flex justify-end space-x-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => setConfirmDeleteId(null)}
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  onClick={() => {
                    if (confirmDeleteId !== null) {
                      deleteGardenMutation.mutate(confirmDeleteId, {
                        onSuccess: () => setConfirmDeleteId(null),
                      });
                    }
                  }}
                  disabled={deleteGardenMutation.isPending}
                >
                  {t("common.confirm")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
