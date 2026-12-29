import { bankGradients } from "@/constants/Bank";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { Copy } from "lucide-react";
import { motion } from "framer-motion";

interface BankAccount {
    id?: number;
    account_name: string;
    account_number: string;
    bank_name: string;
    bank_code?: string;
    bank_logo?: string;
}

interface BankInfo {
    id: number;
    name: string;
    code: string;
    bin: string;
    shortName: string;
    short_name: string;
    logo: string;
}

interface BankCardProps {
    bank: BankAccount;
    onDelete?: () => void;
    banks?: BankInfo[];
}

export function BankingCard({ bank, onDelete, banks }: BankCardProps) {
    const { toast } = useToast();
    const { t } = useTranslation();

    const formatAccountNumber = (num?: string) => {
        if (!num) return "---- ---- ---- ----";
        return (
            String(num)
                .replace(/\D/g, "")
                .match(/.{1,4}/g)
                ?.join(" ") || ""
        );
    };

    const resolvedCode = (() => {
        if (bank.bank_code) return String(bank.bank_code).toUpperCase();
        const name = (bank.bank_name || "").toLowerCase();
        if (!name && !banks) return undefined;

        const matched = (banks || []).find((b) => {
            if (!b) return false;
            const short = (b.shortName || b.short_name || "").toLowerCase();
            const full = (b.name || "").toLowerCase();
            const code = (b.code || "").toLowerCase();
            return (
                short === name ||
                full === name ||
                code === name ||
                short.includes(name) ||
                full.includes(name) ||
                name.includes(short) ||
                name.includes(code)
            );
        });
        if (matched) return String(matched.code).toUpperCase();

        for (const key of Object.keys(bankGradients)) {
            if (key === "default") continue;
            if (name.includes(key.toLowerCase())) return key;
        }

        return undefined;
    })();

    const gradient = resolvedCode ? bankGradients[resolvedCode] || bankGradients.default : bankGradients.default;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className={`relative w-full max-w-[400px] aspect-[1.586/1] rounded-2xl shadow-2xl p-5 text-white ${gradient} overflow-hidden`}
        >
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-white rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
            </div>

            <div className="relative h-full flex flex-col">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3 min-w-0">
                        {bank.bank_logo ? (
                            <div className="w-12 h-12 bg-white rounded-lg p-1.5 shadow-md flex items-center justify-center shrink-0">
                                <img src={bank.bank_logo} alt={bank.bank_name} className="w-full h-full object-contain" />
                            </div>
                        ) : (
                            <div className="w-12 h-12 bg-white/20 rounded-lg shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                            <div className="text-xs opacity-80 mb-0.5">{t("wallet.banking.card.bankNameLabel")}</div>
                            <div className="text-base font-bold truncate">{bank.bank_name || t("wallet.banking.card.unknownBank")}</div>
                        </div>
                    </div>
                </div>

                <div className="flex-1 justify-between flex">
                    <div className="w-12 h-10 rounded bg-gradient-to-br from-yellow-200 to-yellow-400 shadow-lg mt-2" />
                    <div className="text-lg font-bold opacity-40">VISA</div>
                </div>

                <div>
                    <div className="space-y-0.5 mb-2">
                        {" "}
                        <div className="text-xs opacity-80">{t("wallet.banking.card.cardNumber")}</div>
                        <div className="text-lg md:text-xl font-mono tracking-wider">{formatAccountNumber(bank.account_number)}</div>
                    </div>

                    <div className="flex justify-between items-end gap-4">
                        <div className="flex-1 min-w-0">
                            <div className="text-xs opacity-80">{t("wallet.banking.card.cardHolder")}</div>
                            <div className="font-semibold text-base truncate">{bank.account_name || t("wallet.banking.card.na")}</div>
                        </div>
                        <div className="flex gap-2 items-center shrink-0">
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 text-white hover:bg-white/20 text-xs"
                                onClick={async () => {
                                    try {
                                        await navigator.clipboard.writeText(bank.account_number || "");
                                        toast({ title: t("wallet.banking.card.copiedAccount") });
                                    } catch {
                                        toast({ title: t("wallet.banking.card.copyFailed"), variant: "destructive" });
                                    }
                                }}
                            >
                                <Copy className="h-3 w-3 mr-1.5" /> Copy
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
