import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export type ArticleMediaItem = {
    id: number;
    type: "image" | "video";
    url: string;
    thumbnail_url?: string | null;
    medium_url?: string | null;
    caption?: string | null;
    duration_ms?: number | null;
};

const MAX_TILES = 8;

export default function ArticleGallery({ media }: { media: ArticleMediaItem[] }) {
    const { t } = useTranslation();
    const [openAt, setOpenAt] = useState<number | null>(null);

    const items = [...(media || [])].sort((a, b) => (a.type === b.type ? 0 : a.type === "video" ? -1 : 1));

    const close = useCallback(() => setOpenAt(null), []);
    const go = useCallback(
        (step: number) => setOpenAt((i) => (i === null ? i : (i + step + items.length) % items.length)),
        [items.length],
    );

    useEffect(() => {
        if (openAt === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
            if (e.key === "Escape") close();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [openAt, go, close]);

    if (!items.length) return null;

    const tiles = items.slice(0, MAX_TILES);
    const rest = items.length - tiles.length;
    const current = openAt !== null ? items[openAt] : null;

    let touchX = 0;
    const onTouchStart = (e: React.TouchEvent) => { touchX = e.touches[0].clientX; };
    const onTouchEnd = (e: React.TouchEvent) => {
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    };

    const videoCount = items.filter((m) => m.type === "video").length;
    const imageCount = items.length - videoCount;

    return (
        <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold">{t("articleDetails.gallery.title")}</h3>
                <span className="text-xs text-muted-foreground">
                    {t("articleDetails.gallery.counter", { images: imageCount, videos: videoCount })}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {tiles.map((m, i) => {
                    const isLastTile = i === tiles.length - 1 && rest > 0;
                    return (
                        <button
                            key={m.id}
                            type="button"
                            onClick={() => setOpenAt(i)}
                            className="group relative aspect-square overflow-hidden rounded-lg bg-muted"
                        >
                            {m.thumbnail_url || m.medium_url || m.type === "image" ? (
                                <img
                                    src={m.medium_url || m.thumbnail_url || m.url}
                                    alt={m.caption || ""}
                                    loading="lazy"
                                    decoding="async"
                                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                                />
                            ) : (
                                <div className="h-full w-full bg-slate-800" />
                            )}

                            {m.type === "video" && (
                                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                    <span className="rounded-full bg-white/90 p-2.5">
                                        <Play className="h-5 w-5 fill-emerald-700 text-emerald-700" />
                                    </span>
                                </span>
                            )}

                            {isLastTile && (
                                <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-lg font-semibold text-white">
                                    +{rest}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            <Dialog open={openAt !== null} onOpenChange={(v) => !v && close()}>
                <DialogContent
                    className="max-w-[96vw] border-0 bg-black/95 p-0 sm:max-w-5xl"
                    onTouchStart={onTouchStart}
                    onTouchEnd={onTouchEnd}
                >
                    <div className="relative flex min-h-[50vh] items-center justify-center">
                        <button
                            type="button"
                            onClick={close}
                            className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-2 text-white"
                            aria-label={t("common.close")}
                        >
                            <X className="h-5 w-5" />
                        </button>

                        {items.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => go(-1)}
                                    className="absolute left-2 z-10 rounded-full bg-black/50 p-2 text-white"
                                    aria-label={t("articleDetails.gallery.prev")}
                                >
                                    <ChevronLeft className="h-6 w-6" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => go(1)}
                                    className="absolute right-2 z-10 rounded-full bg-black/50 p-2 text-white"
                                    aria-label={t("articleDetails.gallery.next")}
                                >
                                    <ChevronRight className="h-6 w-6" />
                                </button>
                            </>
                        )}

                        {current?.type === "video" ? (
                            <video
                                key={current.id}
                                src={current.url}
                                poster={current.thumbnail_url || undefined}
                                controls
                                autoPlay
                                playsInline
                                className="max-h-[80vh] w-full"
                            />
                        ) : current ? (
                            <img
                                key={current.id}
                                src={current.url}
                                alt={current.caption || ""}
                                className="max-h-[80vh] w-full object-contain"
                            />
                        ) : null}
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 pb-3 text-xs text-white/80">
                        <span className="truncate">{current?.caption || ""}</span>
                        <span className="shrink-0 tabular-nums">
                            {(openAt ?? 0) + 1}/{items.length}
                        </span>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
