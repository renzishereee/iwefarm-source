import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { usersApi, walletApi, walletsApi, notificationsApi } from "@/lib/api";
import { formatPoint, formatPrice } from "@/utils/utils";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowUp, ArrowUpToLine, CreditCard, DollarSign, Plus, Search, Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PaymentInstructionsModal from "./PaymentInstructionsModal";
import { usePinVerification } from "@/hooks/usePinVerification";
import { PinVerification } from "@/components/security/PinVerification";
import { useSettings } from "@/contexts/SettingsContext";
import usePinGuard from "@/components/security/usePinGuard";

const BalanceCard = () => {
    const { user, isAuthenticated } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { requestPin, pinDialog } = usePinGuard();
    const { getSettingValue } = useSettings();

    const { isVerificationOpen, requirePin, handleVerificationSuccess, handleVerificationCancel } = usePinVerification();

    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
    const [depositAmount, setDepositAmount] = useState("");
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [transactionData, setTransactionData] = useState(null);

    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [transferAmount, setTransferAmount] = useState("");
    const [transferKeyword, setTransferKeyword] = useState("");
    const [transferDescription, setTransferDescription] = useState("");
    const [selectedUser, setSelectedUser] = useState<{ id: number; email: string; name: string } | null>(null);
    const [isSearchingManually, setIsSearchingManually] = useState(false);

    const suggestedAmounts = [100000, 200000, 500000, 1000000, 2000000, 5000000];

    const { data: balanceData } = useQuery({
        queryKey: ["wallet-balance", user?.id],
        queryFn: async () => {
            const response = await walletApi.getBalance();
            return response.data;
        },
        enabled: isAuthenticated,
    });

    const {
        data: searchUsersData,
        isLoading: isSearchingUsers,
        refetch: searchUsers,
    } = useQuery({
        queryKey: ["search-users", transferKeyword],
        queryFn: () => usersApi.searchUsers({ keyword: transferKeyword }),
        enabled: false,
    });

    const depositMutation = useMutationHooks((amount: number) => walletsApi.postTopupRequest(amount), {
        onSuccess: (response) => {
            setDepositAmount("");
            setIsDepositModalOpen(false);
            setTransactionData(response.data);
            setIsPaymentModalOpen(true);
        },
        invalidateQueries: ["wallet-balance", "my-transactions"],
        showToast: true,
    });

    const transferMutation = useMutationHooks(
        (data: { to_user_id: number; amount: number; description: string; pin?: string }) =>
            walletsApi.transferToUser(data.to_user_id, data.amount, data.description, data.pin),
        {
            onSuccess: async (response, variables) => {
                try {
                    const recipientUser = selectedUser;
                    if (recipientUser) {
                        const notificationTitle = t("notifications.moneyTransfer.title");
                        const notificationBody = t("notifications.moneyTransfer.body", {
                            senderName: user?.full_name || user?.email,
                            amount: formatPoint(variables.amount),
                        });

                        await notificationsApi.sendToUser({
                            user_id: variables.to_user_id,
                            title: notificationTitle,
                            body: notificationBody,
                            data: {
                                type: "money_transfer",
                                amount: variables.amount,
                                from_user_id: user?.id,
                                description: variables.description,
                            },
                        });

                        console.log("Money transfer notification sent successfully");
                    }
                } catch (notificationError) {
                    console.error("Failed to send money transfer notification:", notificationError);
                }

                setTransferAmount("");
                setTransferKeyword("");
                setTransferDescription("");
                setSelectedUser(null);
                setIsTransferModalOpen(false);
                toast({
                    title: t("wallet.transfer.success.title"),
                    description: t("wallet.transfer.success.description"),
                });
            },
            invalidateQueries: ["wallet-balance", "my-transactions"],
            showToast: true,
        }
    );

    const handleDeposit = () => {
        const amount = parseFloat(depositAmount);
        if (!amount || amount <= 0) {
            toast({
                title: t("wallet.transfer.validation.invalidAmount"),
                description: t("wallet.transfer.validation.invalidAmountDesc"),
                variant: "destructive",
            });
            return;
        }

        if (amount < 10000) {
            toast({
                title: t("wallet.deposit.validation.minAmount"),
                description: t("wallet.deposit.validation.minAmountDesc"),
                variant: "destructive",
            });
            return;
        }

        depositMutation.mutate(amount);
    };

    const handleTransfer = async () => {
        {
            if (!selectedUser) {
                toast({
                    title: t("wallet.transfer.validation.selectUser"),
                    description: t("wallet.transfer.validation.selectUserDesc"),
                    variant: "destructive",
                });
                return;
            }

            const amount = parseFloat(transferAmount);
            if (!amount || amount <= 0) {
                toast({
                    title: t("wallet.transfer.validation.invalidAmount"),
                    description: t("wallet.transfer.validation.invalidAmountDesc"),
                    variant: "destructive",
                });
                return;
            }

            if (amount < 1000) {
                toast({
                    title: t("wallet.transfer.validation.minTransfer"),
                    description: t("wallet.transfer.validation.minTransferDesc"),
                    variant: "destructive",
                });
                return;
            }

            if (amount > (balanceData?.balance || 0)) {
                toast({
                    title: t("wallet.transfer.validation.insufficientBalance"),
                    description: t("wallet.transfer.validation.insufficientBalanceDesc"),
                    variant: "destructive",
                });
                return;
            }

            const pin = await requestPin();
            if (pin === null) return;
            transferMutation.mutate({
                to_user_id: selectedUser.id,
                amount: amount,
                description: transferDescription || t("wallet.transfer.defaultDescription", { email: selectedUser.email }),
                ...(pin ? { pin } : {}),
            });
        }
    };

    const handleUserSelect = (user: { id: number; email: string; name: string }) => {
        setSelectedUser(user);
        setTransferKeyword(user.email || "");
    };

    const handleSearchUser = async () => {
        if ((transferKeyword || "").trim().length > 0) {
            setIsSearchingManually(true);
            try {
                await searchUsers();
            } catch (error) {
                console.error("Search failed:", error);
            } finally {
                setIsSearchingManually(false);
            }
        }
    };

    const handleEmailKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSearchUser();
        }
    };

    return (
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <Card className="bg-gradient-primary text-primary-foreground">
                <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                            <DollarSign className="h-5 w-5" />
                            {t("wallet.balanceCard.balance")}
                        </span>
                        {getSettingValue("transfer_money") == "true" && (
                            <Button variant="secondary" className="w-min-[100px]" onClick={() => setIsTransferModalOpen(true)}>
                                <ArrowUp className="h-4 w-2 mr-2" />
                                {t("wallet.balanceCard.transfer")}
                            </Button>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-3xl font-bold mb-4">{formatPoint(balanceData?.balance || 0)}</div>
                    <Dialog open={isDepositModalOpen} onOpenChange={setIsDepositModalOpen}>
                        <div className="grid grid-cols-2 gap-2">
                        </div>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>{t("wallet.balanceCard.depositTitle")}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-sm font-medium mb-2 block">{t("wallet.balanceCard.quickSelect")}</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {suggestedAmounts.map((amount) => (
                                            <Button
                                                key={amount}
                                                variant={depositAmount === amount.toString() ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => setDepositAmount(amount.toString())}
                                                className="h-10"
                                            >
                                                {formatPoint(amount)}
                                            </Button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="text-sm font-medium">{t("wallet.balanceCard.otherAmount")}</label>
                                    <Input
                                        type="number"
                                        placeholder={t("wallet.balanceCard.amountPlaceholder")}
                                        value={depositAmount}
                                        onChange={(e) => setDepositAmount(e.target.value)}
                                        className="mt-1"
                                        min="10000"
                                    />
                                    <p className="text-xs text-muted-foreground mt-1">{t("wallet.balanceCard.minDeposit")}</p>
                                </div>

                                {depositAmount && (
                                    <div className="p-3 bg-muted/50 rounded-lg">
                                        <p className="text-sm font-medium">
                                            {t("wallet.balanceCard.depositAmount")}:{" "}
                                            <span className="text-primary">{formatPoint(Number(depositAmount))}</span>
                                        </p>
                                    </div>
                                )}

                                <div className="flex gap-2 pt-4">
                                    <Button onClick={handleDeposit} className="flex-1" disabled={depositMutation.isPending || !depositAmount}>
                                        {depositMutation.isPending ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                {t("wallet.balanceCard.processing")}
                                            </>
                                        ) : (
                                            <>
                                                <CreditCard className="h-4 w-4 mr-2" />
                                                {t("wallet.balanceCard.deposit")}
                                            </>
                                        )}
                                    </Button>
                                    <Button variant="outline" onClick={() => setIsDepositModalOpen(false)} className="flex-1">
                                        {t("wallet.balanceCard.cancel")}
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    <Dialog open={isTransferModalOpen} onOpenChange={setIsTransferModalOpen}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>{t("wallet.balanceCard.transferTitle")}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div className="p-3 bg-muted/50 rounded-lg">
                                    <p className="text-sm font-medium">
                                        {t("wallet.balanceCard.currentBalance")}:{" "}
                                        <span className="text-primary">{formatPoint(balanceData?.balance || 0)}</span>
                                    </p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium">{t("wallet.balanceCard.emailAndPhoneLabel")}</label>
                                    <div className="flex gap-2 mt-1">
                                        <Input
                                            type="email"
                                            placeholder={t("wallet.balanceCard.emailAndPhonePlaceholder")}
                                            value={transferKeyword}
                                            onChange={(e) => {
                                                setTransferKeyword(e.target.value);
                                                setSelectedUser(null);
                                            }}
                                            onKeyPress={handleEmailKeyPress}
                                            className="flex-1"
                                        />
                                        <Button
                                            type="button"
                                            onClick={handleSearchUser}
                                            disabled={!(transferKeyword || "").trim() || isSearchingUsers || isSearchingManually}
                                            className="px-3"
                                        >
                                            {isSearchingUsers || isSearchingManually ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            ) : (
                                                <Search className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </div>

                                    {isSearchingUsers && (transferKeyword || "").length > 2 && (
                                        <div className="mt-2 p-2 border rounded-lg">
                                            <div className="flex items-center gap-2">
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                                                <span className="text-sm text-muted-foreground">{t("wallet.balanceCard.searching")}</span>
                                            </div>
                                        </div>
                                    )}

                                    {searchUsersData?.data && !selectedUser && (
                                        <div className="mt-2 border rounded-lg max-h-40 overflow-y-auto">
                                            {searchUsersData.data.id !== user?.id && (
                                                <div
                                                    className="p-3 hover:bg-muted/50 cursor-pointer border-b last:border-b-0"
                                                    onClick={() =>
                                                        handleUserSelect({
                                                            id: searchUsersData.data.id,
                                                            email: searchUsersData.data.email,
                                                            name: searchUsersData.data.full_name || searchUsersData.data.email,
                                                        })
                                                    }
                                                >
                                                    <div className="font-medium">{searchUsersData.data.full_name || searchUsersData.data.email}</div>
                                                    <div className="text-sm text-muted-foreground">{searchUsersData.data.email}</div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {(transferKeyword || "").length > 0 && !searchUsersData?.data && !isSearchingUsers && !isSearchingManually && (
                                        <div className="mt-2 p-2 border rounded-lg text-center text-sm text-muted-foreground">
                                            {t("wallet.balanceCard.notFound")}
                                        </div>
                                    )}
                                </div>

                                {selectedUser && (
                                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <div className="font-medium text-green-800">{selectedUser.name || selectedUser.email}</div>
                                                <div className="text-sm text-green-600">{selectedUser.email}</div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedUser(null);
                                                    setTransferKeyword("");
                                                }}
                                            >
                                                ✕
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="text-sm font-medium">{t("wallet.balanceCard.transferAmountLabel")}</label>
                                    <Input
                                        type="number"
                                        placeholder={t("wallet.balanceCard.amountPlaceholder")}
                                        value={transferAmount}
                                        onChange={(e) => setTransferAmount(e.target.value)}
                                        className="mt-1"
                                        min="1000"
                                        max={balanceData?.balance || 0}
                                    />
                                    <p className="text-xs text-muted-foreground mt-1">{t("wallet.balanceCard.minTransfer")}</p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium">{t("wallet.balanceCard.noteLabel")}</label>
                                    <Input
                                        placeholder={t("wallet.balanceCard.notePlaceholder")}
                                        value={transferDescription}
                                        onChange={(e) => setTransferDescription(e.target.value)}
                                        className="mt-1"
                                    />
                                </div>

                                {transferAmount && selectedUser && (
                                    <div className="p-3 bg-muted/50 rounded-lg">
                                        <p className="text-sm font-medium mb-1">{t("wallet.balanceCard.transferSummary")}</p>
                                        <p className="text-sm">
                                            {t("wallet.balanceCard.receiver")}:{" "}
                                            <span className="font-medium">{selectedUser.name || selectedUser.email}</span>
                                        </p>
                                        <p className="text-sm">
                                            {t("wallet.balanceCard.amount")}:{" "}
                                            <span className="text-primary font-medium">{formatPoint(Number(transferAmount))}</span>
                                        </p>
                                        <p className="text-sm">
                                            {t("wallet.balanceCard.balanceAfter")}:{" "}
                                            <span className="font-medium">{formatPoint((balanceData?.balance || 0) - Number(transferAmount))}</span>
                                        </p>
                                    </div>
                                )}

                                <div className="flex gap-2 pt-4">
                                    <Button
                                        onClick={handleTransfer}
                                        className="flex-1"
                                        disabled={transferMutation.isPending || !selectedUser || !transferAmount}
                                    >
                                        {transferMutation.isPending ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                {t("wallet.balanceCard.transferring")}
                                            </>
                                        ) : (
                                            <>
                                                <Send className="h-4 w-4 mr-2" />
                                                {t("wallet.balanceCard.transfer")}
                                            </>
                                        )}
                                    </Button>
                                    <Button variant="outline" onClick={() => setIsTransferModalOpen(false)} className="flex-1">
                                        {t("wallet.balanceCard.cancel")}
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>

                    <PaymentInstructionsModal isOpen={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen} transactionData={transactionData} />

                    <PinVerification
                        isOpen={isVerificationOpen}
                        onOpenChange={handleVerificationCancel}
                        onSuccess={handleVerificationSuccess}
                        title={t("security.pin.verification.transferMoney")}
                        description={t("security.pin.verification.transferMoneyDesc")}
                    />
                </CardContent>
            </Card>
            {pinDialog}
        </motion.div>
    );
};

export default BalanceCard;
