import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { articlesApi } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown, GripVertical, ImagePlus, Loader2, RefreshCw, Star, Trash2, Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

type MediaItem = {
    id: number;
    type: "image" | "video";
    url: string;
    thumbnail_url?: string | null;
    medium_url?: string | null;
    original_size_bytes?: number | null;
    size_bytes?: number | null;
    width?: number | null;
    height?: number | null;
    duration_ms?: number | null;
    is_cover: boolean;
    sort_order: number;
    caption?: string | null;
};

type Pending = {
    key: string;
    file: File;
    name: string;
    percent: number;
    status: "waiting" | "uploading" | "error" | "done";
    error?: string;
};

const fmtSize = (n?: number | null) => {
    if (!n) return "";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const grabVideoPoster = (file: File): Promise<{ blob: Blob | null; durationMs: number | null }> =>
    new Promise((resolve) => {
        try {
            const video = document.createElement("video");
            video.preload = "metadata";
            video.muted = true;
            video.playsInline = true;
            const url = URL.createObjectURL(file);
            let settled = false;
            const done = (blob: Blob | null, durationMs: number | null) => {
                if (settled) return;
                settled = true;
                URL.revokeObjectURL(url);
                resolve({ blob, durationMs });
            };
            video.onloadeddata = () => {
                try {
                    video.currentTime = Math.min(0.5, (video.duration || 1) / 3);
                } catch {
                    done(null, video.duration ? Math.round(video.duration * 1000) : null);
                }
            };
            video.onseeked = () => {
                try {
                    const canvas = document.createElement("canvas");
                    canvas.width = video.videoWidth || 960;
                    canvas.height = video.videoHeight || 540;
                    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
                    canvas.toBlob(
                        (b) => done(b, video.duration ? Math.round(video.duration * 1000) : null),
                        "image/jpeg",
                        0.85,
                    );
                } catch {
                    done(null, video.duration ? Math.round(video.duration * 1000) : null);
                }
            };
            video.onerror = () => done(null, null);
            setTimeout(() => done(null, null), 8000);
            video.src = url;
        } catch {
            resolve({ blob: null, durationMs: null });
        }
    });

export default function ArticleMediaManager({ articleId }: { articleId: number }) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [pending, setPending] = useState<Pending[]>([]);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [dragId, setDragId] = useState<number | null>(null);
    const [items, setItems] = useState<MediaItem[]>([]);
    const [exporting, setExporting] = useState(false);

    const { data, isLoading, refetch } = useQuery({
        queryKey: ["article-media", articleId],
        queryFn: () => articlesApi.getArticleMedia(articleId),
        enabled: !!articleId,
    });

    const limits = data?.data?.limits ?? { images: 50, videos: 5 };
    const counts = data?.data?.counts ?? { image: 0, video: 0, total: 0 };

    useEffect(() => {
        setItems(data?.data?.media ?? []);
    }, [data]);

    const reload = useCallback(async () => {
        await refetch();
        queryClient.invalidateQueries({ queryKey: ["articles"] });
    }, [refetch, queryClient]);

    const uploadOne = useCallback(
        async (item: Pending) => {
            setPending((p) => p.map((x) => (x.key === item.key ? { ...x, status: "uploading", percent: 0, error: undefined } : x)));
            try {
                const fd = new FormData();
                fd.append("file", item.file);
                if (item.file.type.startsWith("video/")) {
                    const { blob, durationMs } = await grabVideoPoster(item.file);
                    if (blob) fd.append("poster", new File([blob], "poster.jpg", { type: "image/jpeg" }));
                    if (durationMs) fd.append("duration_ms", String(durationMs));
                }
                await articlesApi.uploadArticleMedia(articleId, fd, (percent: number) => {
                    setPending((p) => p.map((x) => (x.key === item.key ? { ...x, percent } : x)));
                });
                setPending((p) => p.filter((x) => x.key !== item.key));
                await reload();
            } catch (e: any) {
                const msg = e?.response?.data?.message ?? e?.message ?? t("admin.articles.media.uploadFailed");
                setPending((p) => p.map((x) => (x.key === item.key ? { ...x, status: "error", error: msg } : x)));
            }
        },
        [articleId, reload, t],
    );

    const onPick = async (files: FileList | null) => {
        if (!files?.length) return;
        const list: Pending[] = Array.from(files).map((f, i) => ({
            key: `${Date.now()}-${i}-${f.name}`,
            file: f,
            name: f.name,
            percent: 0,
            status: "waiting",
        }));
        setPending((p) => [...p, ...list]);
        for (const item of list) await uploadOne(item);
        if (inputRef.current) inputRef.current.value = "";
    };

    const doReorder = async (targetId: number) => {
        if (!dragId || dragId === targetId) return;
        const next = [...items];
        const from = next.findIndex((m) => m.id === dragId);
        const to = next.findIndex((m) => m.id === targetId);
        if (from < 0 || to < 0) return;
        next.splice(to, 0, next.splice(from, 1)[0]);
        setItems(next);
        setDragId(null);
        try {
            await articlesApi.reorderArticleMedia(articleId, next.map((m) => m.id));
            await reload();
        } catch (e: any) {
            toast({ title: t("common.error"), description: e?.response?.data?.message ?? "", variant: "destructive" });
            await reload();
        }
    };

    const act = async (fn: () => Promise<any>, id: number) => {
        setBusyId(id);
        try {
            await fn();
            await reload();
        } catch (e: any) {
            toast({ title: t("common.error"), description: e?.response?.data?.message ?? e?.message ?? "", variant: "destructive" });
        } finally {
            setBusyId(null);
        }
    };

    const exportPdf = async () => {
        setExporting(true);
        try {
            const res = await articlesApi.exportArticlePdf(articleId);
            const url = res?.data?.pdf_url;
            toast({ title: t("admin.articles.media.pdfDone") });
            if (url) window.open(url, "_blank", "noopener");
        } catch (e: any) {
            toast({ title: t("common.error"), description: e?.response?.data?.message ?? e?.message ?? "", variant: "destructive" });
        } finally {
            setExporting(false);
        }
    };

    const full = counts.image >= limits.images && counts.video >= limits.videos;

    return (
        <div className="rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="text-sm font-semibold">{t("admin.articles.media.title")}</p>
                    <p className="text-xs text-muted-foreground">
                        {t("admin.articles.media.counter", {
                            images: counts.image,
                            maxImages: limits.images,
                            videos: counts.video,
                            maxVideos: limits.videos,
                        })}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button type="button" size="sm" variant="outline" disabled={exporting} onClick={exportPdf}>
                        {exporting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <FileDown className="mr-1 h-4 w-4" />}
                        {t("admin.articles.media.exportPdf")}
                    </Button>
                    <Button type="button" size="sm" disabled={full} onClick={() => inputRef.current?.click()}>
                        <ImagePlus className="mr-1 h-4 w-4" />
                        {t("admin.articles.media.add")}
                    </Button>
                </div>
            </div>

            <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,video/mp4,video/quicktime,.mov,.mp4"
                className="hidden"
                onChange={(e) => onPick(e.target.files)}
            />

            {pending.length > 0 && (
                <div className="mb-3 space-y-1">
                    {pending.map((p) => (
                        <div key={p.key} className="rounded border bg-muted/40 p-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="truncate">{p.name}</span>
                                {p.status === "error" ? (
                                    <Button type="button" size="sm" variant="ghost" className="h-6 px-2" onClick={() => uploadOne(p)}>
                                        <RefreshCw className="mr-1 h-3 w-3" />
                                        {t("admin.articles.media.retry")}
                                    </Button>
                                ) : (
                                    <span className="shrink-0 tabular-nums">{p.percent}%</span>
                                )}
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-muted">
                                <div
                                    className={`h-full ${p.status === "error" ? "bg-destructive" : "bg-emerald-600"}`}
                                    style={{ width: `${p.status === "error" ? 100 : p.percent}%` }}
                                />
                            </div>
                            {p.error && <p className="mt-1 text-destructive">{p.error}</p>}
                        </div>
                    ))}
                </div>
            )}

            {isLoading ? (
                <p className="py-4 text-center text-sm text-muted-foreground">{t("common.loading")}</p>
            ) : items.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">{t("admin.articles.media.empty")}</p>
            ) : (
                <>
                    <p className="mb-2 text-[11px] text-muted-foreground">{t("admin.articles.media.dragHint")}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                        {items.map((m) => (
                            <div
                                key={m.id}
                                draggable
                                onDragStart={() => setDragId(m.id)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => doReorder(m.id)}
                                className={`group relative overflow-hidden rounded-md border bg-muted ${
                                    dragId === m.id ? "opacity-50" : ""
                                }`}
                            >
                                <div className="aspect-square">
                                    {m.type === "video" ? (
                                        m.thumbnail_url ? (
                                            <img src={m.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="flex h-full items-center justify-center bg-slate-800">
                                                <Video className="h-8 w-8 text-white/70" />
                                            </div>
                                        )
                                    ) : (
                                        <img
                                            src={m.thumbnail_url || m.medium_url || m.url}
                                            alt=""
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                    )}
                                </div>

                                {m.type === "video" && (
                                    <span className="absolute left-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                                        <Video className="mr-0.5 inline h-3 w-3" />
                                        {m.duration_ms ? `${Math.round(m.duration_ms / 1000)}s` : "video"}
                                    </span>
                                )}
                                {m.is_cover && (
                                    <span className="absolute right-1 top-1 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold text-black">
                                        {t("admin.articles.media.cover")}
                                    </span>
                                )}

                                <div className="flex items-center justify-between gap-1 p-1">
                                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
                                    <span className="truncate text-[10px] text-muted-foreground">
                                        {m.width ? `${m.width}×${m.height} · ` : ""}
                                        {fmtSize(m.size_bytes)}
                                    </span>
                                    <div className="flex shrink-0">
                                        {m.type === "image" && !m.is_cover && (
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                className="h-6 w-6"
                                                title={t("admin.articles.media.setCover")}
                                                disabled={busyId === m.id}
                                                onClick={() => act(() => articlesApi.setArticleCover(articleId, m.id), m.id)}
                                            >
                                                <Star className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                        <Button
                                            type="button"
                                            size="icon"
                                            variant="ghost"
                                            className="h-6 w-6 text-destructive"
                                            title={t("common.delete")}
                                            disabled={busyId === m.id}
                                            onClick={() => act(() => articlesApi.deleteArticleMedia(articleId, m.id), m.id)}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
