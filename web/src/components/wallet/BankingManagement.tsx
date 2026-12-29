import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Loader2, CreditCard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { BankingCard } from "./BankingCard";
import { bankingApi } from "@/lib/api";
import bankingDataset from "@/constants/datasetBanking.json";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useMutationHooks } from "@/hooks/useMutationHooks";

interface BankAccount {
    id: number;
    account_name: string;
    account_number: string;
    bank_name: string;
    user_id: number;
}

export default function BankingManagement() {
    const { toast } = useToast();
    const { t } = useTranslation();
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [formData, setFormData] = useState({
        account_name: "",
        account_number: "",
        bank_name: "",
        bank_code: "",
    });

    const { data: bankingData, isLoading } = useQuery({
        queryKey: ["bankings", user?.id],
        queryFn: () => bankingApi.getBankings(),
    });

    const createMutation = useMutationHooks(
        (data: { account_name: string; account_number: string; bank_name: string }) => bankingApi.createBanking(data),
        {
            onSuccess: () => {
                setIsDialogOpen(false);
                setFormData({ account_name: "", account_number: "", bank_name: "", bank_code: "" });
            },
            invalidateQueries: ["bankings"],
            showToast: true,
        }
    );

    const deleteMutation = useMutationHooks((id: number) => bankingApi.deleteBanking(id), {
        invalidateQueries: ["bankings"],
        showToast: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.account_name || !formData.account_number || !formData.bank_name) {
            toast({ title: "Vui lòng điền đầy đủ thông tin", variant: "destructive" });
            return;
        }
        createMutation.mutate(formData);
    };

    const handleBankSelect = (bankCode: string) => {
        const selectedBank = bankingDataset.find((b) => b.code === bankCode);
        if (selectedBank) {
            setFormData((prev) => ({
                ...prev,
                bank_name: selectedBank.shortName || selectedBank.name,
                bank_code: bankCode,
            }));
        } else {
            setFormData((prev) => ({ ...prev, bank_name: "", bank_code: "" }));
        }
    };

    const banks = bankingData?.data || [];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                        <CreditCard className="h-6 w-6" />
                        {t("wallet.banking.title")}
                    </h2>
                    <p className="text-muted-foreground mt-1">{t("wallet.banking.description")}</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="h-4 w-4 mr-2" />
                            {t("wallet.banking.addButton")}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>{t("wallet.banking.dialogTitle")}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label htmlFor="bank_name">{t("wallet.banking.form.bank")}</Label>
                                <Select onValueChange={handleBankSelect} value={formData.bank_code}>
                                    <SelectTrigger>
                                        <SelectValue placeholder={t("wallet.banking.form.selectBankPlaceholder")} />
                                    </SelectTrigger>
                                    <SelectContent className="max-h-[300px]">
                                        {bankingDataset.map((bank) => (
                                            <SelectItem key={bank.id} value={bank.code}>
                                                <div className="flex items-center gap-2">
                                                    <img src={bank.logo} alt={bank.shortName} className="w-16 h-16 object-contain" />
                                                    <span>{bank.shortName}</span>
                                                </div>
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="account_number">{t("wallet.banking.form.accountNumber")}</Label>
                                <Input
                                    id="account_number"
                                    placeholder={t("wallet.banking.form.accountNumberPlaceholder")}
                                    value={formData.account_number}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, account_number: e.target.value }))}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="account_name">{t("wallet.banking.form.accountName")}</Label>
                                <Input
                                    id="account_name"
                                    placeholder={t("wallet.banking.form.accountNamePlaceholder")}
                                    value={formData.account_name}
                                    onChange={(e) => {
                                        const cleaned = String(e.target.value).replace(/\d+/g, "").toUpperCase();
                                        setFormData((prev) => ({ ...prev, account_name: cleaned }));
                                    }}
                                    onPaste={(e: React.ClipboardEvent<HTMLInputElement>) => {
                                        const paste = e.clipboardData.getData("text");
                                        const cleaned = paste.replace(/\d+/g, "").toUpperCase();
                                        e.preventDefault();
                                        setFormData((prev) => ({ ...prev, account_name: cleaned }));
                                    }}
                                />
                            </div>

                            <div className="flex gap-2 pt-4">
                                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                                    {t("wallet.banking.cancel")}
                                </Button>
                                <Button type="submit" disabled={createMutation.isPending} className="flex-1">
                                    {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    {t("wallet.banking.add")}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : banks.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">{t("wallet.banking.empty.title")}</h3>
                    <p className="text-muted-foreground mb-4">{t("wallet.banking.empty.description")}</p>
                    <Button onClick={() => setIsDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        {t("wallet.banking.empty.addFirst")}
                    </Button>
                </div>
            ) : (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {banks.map((bank: BankAccount, index: number) => (
                        <motion.div key={bank.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                            <BankingCard
                                bank={bank}
                                banks={bankingDataset}
                                onDelete={() => {
                                    if (confirm(t("wallet.banking.confirmDelete"))) {
                                        deleteMutation.mutate(bank.id);
                                    }
                                }}
                            />
                        </motion.div>
                    ))}
                </motion.div>
            )}
        </div>
    );
}
