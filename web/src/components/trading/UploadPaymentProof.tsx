import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { tradingFloorApi } from "@/lib/api";
import { CheckCircle2, Copy, Loader2, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import bankingDataset from "@/constants/datasetBanking.json";
import { formatPrice } from "@/utils/utils";

interface UploadPaymentProofProps {
    open: boolean;
    onClose: () => void;
    trading_id: number;
    bankingInfo: {
        id: number;
        account_name: string;
        account_number: string;
        bank_name: string;
        user_id: number;
    };
    totalAmount: number;
}

export default function UploadPaymentProof({ open, onClose, trading_id, bankingInfo, totalAmount }: UploadPaymentProofProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [paymentProof, setPaymentProof] = useState<File | null>(null);

    const uploadMutation = useMutationHooks((data: FormData) => tradingFloorApi.uploadPaymentProof(data), {
        onSuccess: () => {
            setPaymentProof(null);
            onClose();
        },
        invalidateQueries: ["sell-orders-market", "my-tradings"],
        showToast: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!paymentProof) {
            toast({
                title: t("wallet.trading.payment.missingProof"),
                variant: "destructive",
            });
            return;
        }

        const formData = new FormData();
        formData.append("payment_proof", paymentProof);
        formData.append("trading_id", trading_id.toString());

        uploadMutation.mutate(formData);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: t("wallet.trading.payment.copied"),
        });
    };

    const bankInfo = bankingDataset.find((b) => b.shortName === bankingInfo.bank_name || b.name === bankingInfo.bank_name);

    return (
        <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Upload className="h-5 w-5 text-emerald-600" />
                        {t("wallet.trading.payment.title")}
                    </DialogTitle>
                    <DialogDescription>{t("wallet.trading.payment.description")}</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="p-4 rounded-lg bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 space-y-3">
                        <div className="flex items-center gap-2 mb-2">
                            {bankInfo?.logo && <img src={bankInfo.logo} alt={bankingInfo.bank_name} className="w-8 h-8 object-contain" />}
                            <h3 className="font-bold text-emerald-900">{bankingInfo.bank_name}</h3>
                        </div>

                        <div className="space-y-2">
                            <div>
                                <Label className="text-xs text-emerald-700">{t("wallet.trading.payment.accountName")}</Label>
                                <div className="flex items-center justify-between bg-white/60 p-2 rounded">
                                    <p className="font-semibold text-sm">{bankingInfo.account_name}</p>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6"
                                        onClick={() => copyToClipboard(bankingInfo.account_name)}
                                    >
                                        <Copy className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>

                            <div>
                                <Label className="text-xs text-emerald-700">{t("wallet.trading.payment.accountNumber")}</Label>
                                <div className="flex items-center justify-between bg-white/60 p-2 rounded">
                                    <p className="font-bold text-sm tracking-wider">{bankingInfo.account_number}</p>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-6"
                                        onClick={() => copyToClipboard(bankingInfo.account_number)}
                                    >
                                        <Copy className="h-3 w-3" />
                                    </Button>
                                </div>
                            </div>

                            <div>
                                <Label className="text-xs text-emerald-700">{t("wallet.trading.payment.amount")}</Label>
                                <div className="bg-white/60 p-2 rounded">
                                    <p className="font-bold text-sm text-emerald-700">{formatPrice(totalAmount)}</p>
                                </div>
                            </div>
                        </div>

                        <p className="text-xs text-emerald-600 italic">{t("wallet.trading.payment.transferNote")}</p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="payment_proof">{t("wallet.trading.payment.uploadProof")}</Label>
                        <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors">
                            <input
                                id="payment_proof"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => setPaymentProof(e.target.files?.[0] || null)}
                            />
                            <label htmlFor="payment_proof" className="cursor-pointer">
                                {paymentProof ? (
                                    <div className="space-y-2">
                                        <CheckCircle2 className="h-12 w-12 mx-auto text-green-600" />
                                        <p className="text-sm text-green-600 font-medium">{paymentProof.name}</p>
                                        <p className="text-xs text-muted-foreground">{(paymentProof.size / 1024 / 1024).toFixed(2)} MB</p>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                                        <p className="font-medium">{t("wallet.trading.payment.selectImage")}</p>
                                        <p className="text-xs text-muted-foreground">{t("wallet.trading.payment.supportedFormats")}</p>
                                    </div>
                                )}
                            </label>
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={onClose} className="flex-1" disabled={uploadMutation.isPending}>
                            {t("wallet.trading.payment.cancel")}
                        </Button>
                        <Button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700" disabled={uploadMutation.isPending}>
                            {uploadMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            {t("wallet.trading.payment.submit")}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
