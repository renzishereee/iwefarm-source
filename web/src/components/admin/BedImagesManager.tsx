import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { bedsApi } from "@/lib/api";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type BedImageRow = { id: number; url: string; caption?: string | null; is_cover?: boolean; status?: string };
type HistoryGroup = { batch_at: string | null; is_current: boolean; images: BedImageRow[] };

const fmt = (v?: string | null) => {
    if (!v) return "";
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return "";
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};

export default function BedImagesManager({ bedId }: { bedId: number }) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const qc = useQueryClient();
    const fileRef = useRef<HTMLInputElement>(null);
    const [keep, setKeep] = useState<string[]>([]);
    const [files, setFiles] = useState<File[]>([]);

    const { data, isLoading } = useQuery({
        queryKey: ["bed-images", bedId],
        queryFn: () => bedsApi.getBedImages(bedId),
        enabled: !!bedId,
    });

    const current: BedImageRow[] = data?.data?.current || [];
    const history: HistoryGroup[] = data?.data?.history || [];

    useEffect(() => {
        setKeep(current.map((i) => i.url));
    }, [data]);

    const saveMutation = useMutation({
        mutationFn: () => bedsApi.updateBedImages(bedId, keep, files),
        onSuccess: (res: any) => {
            if (res?.success) {
                toast({ title: res.message || t("admin.bedImages.saved") });
                setFiles([]);
                if (fileRef.current) fileRef.current.value = "";
                qc.invalidateQueries({ queryKey: ["bed-images", bedId] });
                qc.invalidateQueries({ queryKey: ["beds"] });
            } else {
                toast({ title: res?.message || t("common.error"), variant: "destructive" });
            }
        },
        onError: (e: any) =>
            toast({ title: e?.response?.data?.message || t("common.error"), variant: "destructive" }),
    });

    const dirty = files.length > 0 || keep.length !== current.length;
    const willBeEmpty = keep.length === 0 && files.length === 0;

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between gap-2 text-base">
                    <span>{t("admin.bedImages.title")}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                        {current.length} {t("admin.bedImages.inUse").toLowerCase()}
                    </span>
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading && <Skeleton className="h-24 w-full" />}

                {!isLoading && (
                    <>
                        <div>
                            <p className="mb-2 text-sm font-semibold">{t("admin.bedImages.current")}</p>
                            {keep.length === 0 && files.length === 0 && (
                                <p className="text-xs text-muted-foreground">{t("admin.bedImages.empty")}</p>
                            )}
                            <div className="flex flex-wrap gap-3">
                                {keep.map((url, i) => (
                                    <div key={url} className="relative">
                                        <img src={url} alt="" className="h-24 w-24 rounded border object-cover" />
                                        {i === 0 && (
                                            <Badge className="absolute left-1 top-1 bg-amber-500 px-1 py-0 text-[10px]">
                                                <Star className="mr-0.5 h-2.5 w-2.5" />
                                                {t("admin.bedImages.cover")}
                                            </Badge>
                                        )}
                                        <button
                                            type="button"
                                            title={t("admin.bedImages.remove")}
                                            onClick={() => setKeep((prev) => prev.filter((u) => u !== url))}
                                            className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white shadow"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                                {files.map((f, i) => (
                                    <div key={`${f.name}-${i}`} className="relative">
                                        <img src={URL.createObjectURL(f)} alt="" className="h-24 w-24 rounded border-2 border-emerald-500 object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                                            className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1 text-white shadow"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/*"
                                multiple
                                className="hidden"
                                onChange={(e) => setFiles((prev) => [...prev, ...Array.from(e.target.files || [])])}
                            />
                            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                                <ImagePlus className="mr-1 h-4 w-4" />
                                {t("admin.bedImages.addImages")}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700"
                                disabled={!dirty || willBeEmpty || saveMutation.isPending}
                                onClick={() => saveMutation.mutate()}
                            >
                                {saveMutation.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                                {t("admin.bedImages.save")}
                            </Button>
                            {willBeEmpty && <span className="text-xs text-red-600">{t("admin.bedImages.atLeastOne")}</span>}
                        </div>

                        <div className="border-t pt-3">
                            <p className="mb-1 flex items-center gap-1 text-sm font-semibold">
                                <History className="h-4 w-4" />
                                {t("admin.bedImages.history")}
                            </p>
                            <p className="mb-2 text-xs text-muted-foreground">{t("admin.bedImages.historyDesc")}</p>
                            {history.length === 0 && (
                                <p className="text-xs text-muted-foreground">{t("admin.bedImages.noHistory")}</p>
                            )}
                            <div className="space-y-3">
                                {history.map((g) => (
                                    <div key={String(g.batch_at)} className="rounded border p-2">
                                        <div className="mb-2 flex items-center gap-2 text-xs">
                                            <span className="font-medium">
                                                {t("admin.bedImages.batch")}: {fmt(g.batch_at) || "—"}
                                            </span>
                                            <Badge variant={g.is_current ? "default" : "secondary"} className={g.is_current ? "bg-emerald-600" : ""}>
                                                {g.is_current ? t("admin.bedImages.inUse") : t("admin.bedImages.archived")}
                                            </Badge>
                                            <span className="text-muted-foreground">{g.images.length} ảnh</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {g.images.map((img) => (
                                                <a key={img.id} href={img.url} target="_blank" rel="noopener noreferrer">
                                                    <img
                                                        src={img.url}
                                                        alt=""
                                                        className={`h-16 w-16 rounded border object-cover ${
                                                            img.status === "archived" ? "opacity-60" : ""
                                                        }`}
                                                    />
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
