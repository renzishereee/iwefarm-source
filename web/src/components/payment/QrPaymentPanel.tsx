import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/utils/utils";
import { Copy, QrCode, ExternalLink } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useTranslation } from "react-i18next";

type QrPaymentData = {
    vietqrLink?: string;
    bank_code?: string;
    bank_account?: string;
    bank_account_name?: string;
    amount?: number | string;
    description?: string;
    sepayCheckoutUrl?: string;
};

type QrPaymentPanelProps = {
    data: QrPaymentData;
    className?: string;
    note?: string;
};

const fixMojibake = (value?: string | null) => {
    if (!value || !/[ÃÂáºá»]/.test(value)) return value || "";

    try {
        const bytes = Uint8Array.from(value, (char) => char.charCodeAt(0) & 0xff);
        return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    } catch {
        return value;
    }
};

const copyText = (text: string | number | undefined, message: string, toast: ReturnType<typeof useToast>["toast"]) => {
    const value = text?.toString() || "";
    if (!value) return;

    navigator.clipboard.writeText(value);
    toast({ title: message });
};

export function QrPaymentPanel({ data, className = "", note }: QrPaymentPanelProps) {
    const { toast } = useToast();
    const { getSettingValue } = useSettings();
    const { t } = useTranslation();

    if (data.sepayCheckoutUrl) {
        return (
            <div className={`space-y-4 ${className}`}>
                <div className="rounded-lg border bg-muted/30 p-6 text-center">
                    <h4 className="font-semibold mb-2">{t("qrPayment.onlineTitle")}</h4>
                    <p className="text-sm text-muted-foreground mb-4">
                        {t("qrPayment.onlineDesc")}
                    </p>
                    <Button
                        onClick={() => window.open(data.sepayCheckoutUrl, '_blank')}
                        className="w-full bg-gradient-primary hover:shadow-nature-lg text-white font-medium flex items-center justify-center gap-2"
                    >
                        <ExternalLink className="h-4 w-4" />
                        {t("qrPayment.onlineButton")}
                    </Button>
                </div>
            </div>
        );
    }

    const bankCode = fixMojibake(data.bank_code);
    const bankAccount = fixMojibake(data.bank_account);
    const bankAccountName = fixMojibake(data.bank_account_name);
    const description = fixMojibake(data.description);
    const amount = Number(data.amount || 0);

    return (
        <div className={`space-y-4 ${className}`}>
            <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-5">
                <div className="flex justify-center">
                    <div className="bg-white p-3 rounded-lg border shadow-sm">
                        {data.vietqrLink ? (
                            <img src={data.vietqrLink} alt={t("qrPayment.qrAlt")} className="w-56 h-56 object-contain" />
                        ) : (
                            <div className="w-56 h-56 flex items-center justify-center rounded-md bg-muted text-muted-foreground">
                                <QrCode className="h-12 w-12" />
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-col justify-between rounded-lg border bg-muted/30 p-4">
                    <div>
                        <h4 className="font-semibold mb-3">{t("qrPayment.transferInfo")}</h4>
                        <div className="divide-y">
                            <PaymentRow label={t("qrPayment.bank")} value={bankCode} />
                            <PaymentRow label={t("qrPayment.accountNumber")} value={bankAccount} monospace onCopy={() => copyText(bankAccount, t("qrPayment.copiedAccountNumber"), toast)} />
                            <PaymentRow label={t("qrPayment.accountHolder")} value={bankAccountName} />
                            <PaymentRow label={t("qrPayment.amount")} value={formatPrice(amount)} strong onCopy={() => copyText(amount, t("qrPayment.copiedAmount"), toast)} />
                            <PaymentRow label={t("qrPayment.transferContent")} value={description} monospace onCopy={() => copyText(description, t("qrPayment.copiedContent"), toast)} />
                        </div>
                    </div>
                </div>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {note || getSettingValue("payment_qr_note", t("qrPayment.note"))}
            </div>
        </div>
    );
}

function PaymentRow({ label, value, monospace, strong, onCopy }: { label: string; value: string; monospace?: boolean; strong?: boolean; onCopy?: () => void }) {
    return (
        <div className="grid grid-cols-[120px_1fr_auto] items-center gap-3 py-2">
            <span className="text-sm text-muted-foreground">{label}</span>
            <span className={`break-words text-sm ${monospace ? "font-mono" : ""} ${strong ? "font-semibold text-primary" : ""}`}>{value || "-"}</span>
            {onCopy ? (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCopy}>
                    <Copy className="h-4 w-4" />
                </Button>
            ) : (
                <span />
            )}
        </div>
    );
}
