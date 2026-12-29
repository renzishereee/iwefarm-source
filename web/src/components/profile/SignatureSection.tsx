import { useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usersApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PenLine, Upload, Trash2, Save, Eraser, Loader2 } from "lucide-react";

export function SignatureSection() {
    const { t } = useTranslation();
    const { toast } = useToast();
    const qc = useQueryClient();

    const [mode, setMode] = useState<"draw" | "upload">("draw");
    const [uploaded, setUploaded] = useState<string | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const last = useRef<{ x: number; y: number } | null>(null);
    const hasDrawn = useRef(false);

    const { data, isLoading } = useQuery({
        queryKey: ["my-signature"],
        queryFn: () => usersApi.getSignature(),
    });
    const current: string | null = data?.data?.signature_image || null;

    const getCtx = () => {
        const c = canvasRef.current;
        const ctx = c?.getContext("2d");
        if (ctx) {
            ctx.lineWidth = 2.5;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.strokeStyle = "#111827";
        }
        return ctx;
    };
    const relPos = (e: React.PointerEvent) => {
        const c = canvasRef.current!;
        const r = c.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (c.width / r.width), y: (e.clientY - r.top) * (c.height / r.height) };
    };
    const onDown = (e: React.PointerEvent) => {
        if (mode !== "draw") return;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        drawing.current = true;
        last.current = relPos(e);
    };
    const onMove = (e: React.PointerEvent) => {
        if (!drawing.current) return;
        const ctx = getCtx();
        if (!ctx || !last.current) return;
        const p = relPos(e);
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        last.current = p;
        hasDrawn.current = true;
    };
    const onUp = () => {
        drawing.current = false;
        last.current = null;
    };
    const clearCanvas = () => {
        const c = canvasRef.current;
        const ctx = c?.getContext("2d");
        if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
        hasDrawn.current = false;
    };

    const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!/image\/(png|jpe?g)/.test(file.type)) {
            toast({ title: t("profile.signature.badType", "Chỉ nhận ảnh PNG hoặc JPEG"), variant: "destructive" });
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const maxW = 600;
                const scale = Math.min(1, maxW / img.width);
                const cv = document.createElement("canvas");
                cv.width = Math.round(img.width * scale);
                cv.height = Math.round(img.height * scale);
                cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
                setUploaded(cv.toDataURL("image/png"));
            };
            img.src = reader.result as string;
        };
        reader.readAsDataURL(file);
    };

    const saveMut = useMutation({
        mutationFn: (sig: string) => usersApi.updateSignature(sig),
        onSuccess: () => {
            toast({ title: t("profile.signature.saved", "Đã lưu chữ ký") });
            qc.invalidateQueries({ queryKey: ["my-signature"] });
            clearCanvas();
            setUploaded(null);
        },
        onError: (err: any) => {
            toast({ title: err?.response?.data?.message || t("profile.signature.saveErr", "Lỗi lưu chữ ký"), variant: "destructive" });
        },
    });
    const delMut = useMutation({
        mutationFn: () => usersApi.deleteSignature(),
        onSuccess: () => {
            toast({ title: t("profile.signature.deleted", "Đã xoá chữ ký") });
            qc.invalidateQueries({ queryKey: ["my-signature"] });
        },
    });

    const onSave = () => {
        let sig: string | null = null;
        if (mode === "draw") {
            if (!hasDrawn.current) {
                toast({ title: t("profile.signature.empty", "Chưa có nét ký nào"), variant: "destructive" });
                return;
            }
            sig = canvasRef.current!.toDataURL("image/png");
        } else {
            if (!uploaded) {
                toast({ title: t("profile.signature.noFile", "Chưa chọn ảnh chữ ký"), variant: "destructive" });
                return;
            }
            sig = uploaded;
        }
        saveMut.mutate(sig);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <PenLine className="h-4 w-4" /> {t("profile.signature.title", "Chữ ký điện tử")}
                </CardTitle>
                <CardDescription>
                    {t("profile.signature.desc", "Chữ ký của bạn sẽ được chèn vào ô Đại diện Bên A trên hợp đồng của những đơn hàng do bạn phụ trách.")}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading", "Đang tải...")}
                    </div>
                ) : (
                    <>
                        {current && (
                            <div className="rounded-md border p-3">
                                <div className="mb-1 text-xs text-muted-foreground">
                                    {t("profile.signature.current", "Chữ ký hiện tại")}
                                </div>
                                <img src={current} alt="signature" className="max-h-24 bg-white" />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="mt-2 text-destructive hover:text-destructive"
                                    onClick={() => delMut.mutate()}
                                    disabled={delMut.isPending}
                                >
                                    <Trash2 className="mr-1 h-3.5 w-3.5" /> {t("profile.signature.delete", "Xoá chữ ký")}
                                </Button>
                            </div>
                        )}

                        <div className="flex gap-2">
                            <Button type="button" size="sm" variant={mode === "draw" ? "default" : "outline"} onClick={() => setMode("draw")}>
                                <PenLine className="mr-1 h-3.5 w-3.5" /> {t("profile.signature.draw", "Vẽ tay")}
                            </Button>
                            <Button type="button" size="sm" variant={mode === "upload" ? "default" : "outline"} onClick={() => setMode("upload")}>
                                <Upload className="mr-1 h-3.5 w-3.5" /> {t("profile.signature.upload", "Tải ảnh")}
                            </Button>
                        </div>

                        {mode === "draw" ? (
                            <div>
                                <canvas
                                    ref={canvasRef}
                                    width={600}
                                    height={200}
                                    onPointerDown={onDown}
                                    onPointerMove={onMove}
                                    onPointerUp={onUp}
                                    onPointerLeave={onUp}
                                    className="w-full touch-none rounded-md border bg-white"
                                    style={{ aspectRatio: "3 / 1" }}
                                />
                                <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={clearCanvas}>
                                    <Eraser className="mr-1 h-3.5 w-3.5" /> {t("profile.signature.clear", "Xoá nét vẽ")}
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <input type="file" accept="image/png,image/jpeg" onChange={onFile} className="block w-full text-sm" />
                                {uploaded && <img src={uploaded} alt="preview" className="max-h-24 rounded-md border bg-white" />}
                            </div>
                        )}

                        <Button onClick={onSave} disabled={saveMut.isPending}>
                            {saveMut.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
                            {t("profile.signature.save", "Lưu chữ ký")}
                        </Button>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
