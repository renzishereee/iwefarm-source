import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { DownloadCloud, Share2 } from "lucide-react";
import { useTranslation } from "react-i18next";
const QrCard = ({ qr, name, slug }) => {
    const { t } = useTranslation();
    const { toast } = useToast();

    const base64ToBlob = (dataURL: string) => {
        const parts = dataURL.split(",");
        const mime = parts[0].match(/:(.*?);/)?.[1] || "image/png";
        if (!parts[1]) {
            throw new Error("Invalid QR image data");
        }
        const bstr = atob(parts[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
        }
        return new Blob([u8arr], { type: mime });
    };

    const handleDownloadQR = () => {
        if (!qr) return;
        try {
            const a = document.createElement("a");
            a.href = qr;
            const filename = `${slug || name}-qr.png`;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            toast({ title: t("product.qrDownloadSuccess") || "Đã tải QR" });
        } catch (e) {
            toast({ title: t("product.qrDownloadError") || "Lỗi tải QR", variant: "destructive" });
        }
    };

    const handleShareQR = async () => {
        if (!qr) return;
        try {
            if (qr.startsWith("data:image")) {
                const blob = base64ToBlob(qr);
                const file = new File([blob], `${slug || "qr"}.png`, { type: blob.type });
                if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
                    await (navigator as any).share({ files: [file], title: name, text: name });
                    return;
                }
            }

            if (navigator.share) {
                await navigator.share({ title: name, text: name, url: window.location.href });
                return;
            }

            await navigator.clipboard.writeText(window.location.href);
            toast({ title: t("product.shareSuccessTitle"), description: t("product.shareSuccessDesc") });
        } catch (err) {
            toast({ title: t("product.shareErrorTitle"), description: t("product.shareErrorDesc"), variant: "destructive" });
        }
    };

    if (!qr) {
        return (
            <Card className="p-0">
                <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">{t("product.qrUnavailable") || "Chưa có mã QR cho sản phẩm này"}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="p-0">
            <CardContent className="flex flex-col md:flex-row items-center gap-4 p-0">
                <div className="flex-shrink-0">
                    <img src={qr} alt={`${name} QR`} className="w-40 h-40 object-contain bg-white p-2 rounded-md" />
                </div>
                <div className="flex-1 space-y-2">
                    <p className="text-sm text-muted-foreground">{t("product.qrDesc") || "Mã QR xác thực sản phẩm"}</p>
                    <div className="flex items-center gap-2">
                        <Button size="sm" variant="secondary" onClick={handleShareQR} className="flex items-center gap-2">
                            <Share2 className="h-4 w-4" />
                            {t("product.share") || "Chia sẻ"}
                        </Button>
                        <Button size="sm" onClick={handleDownloadQR} className="flex items-center gap-2">
                            <DownloadCloud className="h-4 w-4" />
                            {t("product.downloadQr") || "Tải QR"}
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default QrCard;
