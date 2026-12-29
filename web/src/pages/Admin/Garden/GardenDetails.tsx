import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { gardensApi, bedsApi } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function GardenDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const gardenId = Number(id || 0);

  const { data: gardenData, isLoading: gardenLoading } = useQuery({
    queryKey: ["garden", gardenId],
    queryFn: async () => {
      return await gardensApi.getGarden(gardenId);
    },
    enabled: gardenId > 0,
  });

  const { data: bedsData, isLoading: bedsLoading } = useQuery({
    queryKey: ["beds", "garden", gardenId],
    queryFn: async () => {
      return await bedsApi.getBeds({ limit: 100, is_visible: "all" });
    },
    enabled: gardenId > 0,
  });

  const garden = gardenData?.data?.garden;
  const allBeds = bedsData?.data?.beds || [];
  const beds = allBeds.filter((b: any) => b.garden_id === gardenId);

  const { t } = useTranslation();
  if (gardenLoading) return <div>{t("common.loadingGarden")}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{garden?.name}</h1>
          <div className="flex items-center text-sm text-muted-foreground mt-1">
            <MapPin className="h-4 w-4 mr-1" /> {garden?.location}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Badge variant="outline">ID: {garden?.id}</Badge>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" /> {t("common.back")}
          </Button>
        </div>
      </div>

      {garden?.description && (
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.gardens.fields.description")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {garden.description}
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.beds.title")}</CardTitle>
          <CardDescription>
            {t("admin.beds.count", { count: beds.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {bedsLoading ? (
            <div>{t("common.loadingBeds")}</div>
          ) : beds.length === 0 ? (
            <div className="text-muted-foreground">
              {t("admin.beds.noBedsInGarden")}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {beds.map((bed: any) => {
                const count =
                  bed.number_cell ||
                  bed.total_cells ||
                  (Array.isArray(bed.cells) ? bed.cells.length : 0) ||
                  0;

                return (
                  <Card
                    key={bed.id}
                    onClick={() =>
                      navigate(`/dashboard/gardens/${gardenId}/beds/${bed.id}`)
                    }
                    className="cursor-pointer"
                  >
                    <CardHeader>
                      <CardTitle className="text-sm">
                        {bed.name ||
                          t("admin.beds.fallbackName", { id: bed.id })}
                      </CardTitle>
                      <CardDescription>
                        {t("admin.beds.cellsCount", { count })}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
