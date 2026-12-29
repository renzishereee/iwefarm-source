import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cellsApi, gardensApi, bedsApi } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CellAction from "./CellAction";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

export default function Cells() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [selectedGardenId, setSelectedGardenId] = useState<number | undefined>(
    undefined,
  );
  const [selectedBedId, setSelectedBedId] = useState<number | undefined>(
    undefined,
  );

  const gardensQuery = useQuery({
    queryKey: ["gardens", "all"],
    queryFn: () => gardensApi.getGardens({ limit: 1000 }),
  });
  const bedsQuery = useQuery({
    queryKey: ["beds", "all"],
    queryFn: () => bedsApi.getBeds({ limit: 1000, is_visible: "all" }),
  });

  const cellsQuery = useQuery({
    queryKey: ["cells", { garden: selectedGardenId, bed: selectedBedId }],
    queryFn: () =>
      cellsApi.getCells({
        garden_id: selectedGardenId,
        bed_id: selectedBedId,
        search: query,
        limit: 1000,
      }),
  });

  const gardens = (gardensQuery.data?.data ?? gardensQuery.data ?? []) as any[];
  const beds = (bedsQuery.data?.data ?? bedsQuery.data ?? []) as any[];
  const cells = (cellsQuery.data?.data ?? cellsQuery.data ?? []) as any[];

  const filteredBeds = useMemo(
    () =>
      Array.isArray(beds)
        ? beds.filter(
            (b) => !selectedGardenId || b.garden_id === selectedGardenId,
          )
        : [],
    [beds, selectedGardenId],
  );

  const onDone = () => {
    (cellsQuery as any).refetch?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <Input
          placeholder={t("admin.cells.searchPlaceholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={selectedGardenId ?? ""}
          onChange={(e) =>
            setSelectedGardenId(
              e.target.value ? Number(e.target.value) : undefined,
            )
          }
          className="input"
        >
          <option value="">{t("admin.cells.filter.allGardens")}</option>
          {gardens.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={selectedBedId ?? ""}
          onChange={(e) =>
            setSelectedBedId(
              e.target.value ? Number(e.target.value) : undefined,
            )
          }
          className="input"
        >
          <option value="">{t("admin.cells.filter.allBeds")}</option>
          {filteredBeds.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <CellAction
          trigger={<Button>{t("admin.cells.add")}</Button>}
          beds={filteredBeds}
          onDone={onDone}
        />
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("admin.cells.table.id")}</TableHead>
            <TableHead>{t("admin.cells.table.bed")}</TableHead>
            <TableHead>{t("admin.cells.table.plant")}</TableHead>
            <TableHead>{t("admin.cells.table.status")}</TableHead>
            <TableHead>{t("admin.cells.table.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {cells.map((c: any) => (
            <TableRow key={c.id}>
              <TableCell>{c.id}</TableCell>
              <TableCell>
                {(Array.isArray(beds)
                  ? beds.find((b) => b.id === c.bed_id)?.name
                  : undefined) ?? c.bed_id}
              </TableCell>
              <TableCell>{c.plant ?? "-"}</TableCell>
              <TableCell>{c.status ?? "-"}</TableCell>
              <TableCell>
                <CellAction
                  trigger={<Button size="sm">{t("common.edit")}</Button>}
                  cell={c}
                  beds={filteredBeds}
                  onDone={onDone}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
