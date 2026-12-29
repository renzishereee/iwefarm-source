import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { X, Plus, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SavedAccount {
    id: string;
    name: string;
    email: string;
    phone?: string;
    token: string;
    avatar?: string;
    role?: string;
    createdAt: string;
}

interface MultiAccountCardsProps {
    onLogin: (account: SavedAccount) => void;
    onCreateAccount?: (accountData: { email: string; password: string }) => void;
    refreshTrigger?: number;
}

export default function MultiAccountCards({ onLogin, onCreateAccount, refreshTrigger }: MultiAccountCardsProps) {
    const { t } = useTranslation();
    const [accounts, setAccounts] = useState<SavedAccount[]>([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");

    useEffect(() => {
        const raw = localStorage.getItem("sam_ngoc_linh_saved_accounts");
        if (raw) {
            try {
                setAccounts(JSON.parse(raw));
            } catch (e) {
                console.error("Error parsing saved accounts:", e);
            }
        } else {
        }
    }, [refreshTrigger]);

    useEffect(() => {
        localStorage.setItem("sam_ngoc_linh_saved_accounts", JSON.stringify(accounts));
    }, [accounts]);

    function handleLoginWithAccount(account: SavedAccount) {
        onLogin(account);
        localStorage.setItem("sam_ngoc_linh_last_account", JSON.stringify(account));
    }

    function handleCreateAccount(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        if (!form.email.trim() || !form.password) {
            setError(t("multiAccount.validation.required"));
            return;
        }

        if (accounts.some((a) => a.email.toLowerCase() === form.email.toLowerCase())) {
            setError(t("multiAccount.validation.emailExists"));
            return;
        }

        setForm({ email: "", password: "" });
        setShowCreateForm(false);

        if (onCreateAccount) {
            onCreateAccount({
                email: form.email.trim().toLowerCase(),
                password: form.password,
            });
        }
    }

    function handleRemoveAccount(id: string) {
        setAccounts((prev) => prev.filter((a) => a.id !== id));
        const lastAccount = JSON.parse(localStorage.getItem("sam_ngoc_linh_last_account") || "null");
        if (lastAccount?.id === id) {
            localStorage.removeItem("sam_ngoc_linh_last_account");
        }
    }

    function resetForm() {
        setForm({ email: "", password: "" });
        setError("");
    }

    return (
        <div className="space-y-6">
            <div className="text-left">
                <h2 className="text-xl font-medium text-gray-900 mb-1">{t("multiAccount.recentLogins")}</h2>
                <p className="text-sm text-gray-600">{t("multiAccount.clickPictureOrAdd")}</p>
            </div>

            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-2 max-w-lg">
                {accounts.map((account) => (
                    <div key={account.id} className="relative group">
                        <div
                            onClick={() => handleLoginWithAccount(account)}
                            className="relative w-full aspect-square bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 overflow-hidden"
                        >
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveAccount(account.id);
                                }}
                                className="absolute top-1 right-1 w-6 h-6 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            >
                                <X className="h-3 w-3 text-gray-600" />
                            </button>

                            <div className="relative w-full h-full overflow-hidden">
                                {account.avatar ? (
                                    <img src={account.avatar} alt={account.name} className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-3xl font-bold bg-gray-200 text-gray-500">
                                        {account.name.charAt(0).toUpperCase()}
                                    </div>
                                )}

                                <div className="absolute inset-0 bg-black/20" />

                                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-2">
                                    <p className="text-sm font-semibold text-white text-center drop-shadow-lg truncate">{account.name}</p>
                                </div>

                            </div>
                        </div>
                    </div>
                ))}

                <div className="relative">
                    <div
                        onClick={() => setShowCreateForm(true)}
                        className="w-full aspect-square bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col items-center justify-center"
                    >
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-2">
                            <Plus className="h-6 w-6 text-blue-600" />
                        </div>
                        <p className="text-xs font-medium text-blue-600 text-center px-1">{t("multiAccount.addAccount")}</p>
                    </div>
                </div>
            </div>

            {showCreateForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-md bg-white">
                        <CardHeader className="text-center relative">
                            <button
                                onClick={() => setShowCreateForm(false)}
                                className="absolute right-4 top-4 w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center"
                            >
                                <X className="h-4 w-4 text-gray-600" />
                            </button>
                            <CardTitle className="text-lg font-medium">{t("multiAccount.createAccountTitle")}</CardTitle>
                            <CardDescription className="text-sm text-gray-600">{t("multiAccount.createAccountDesc")}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleCreateAccount} className="space-y-4">
                                <div className="space-y-2">
                                    <Input
                                        type="email"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                        placeholder="Email hoặc số điện thoại"
                                        className="h-12 text-base"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Input
                                        type="password"
                                        value={form.password}
                                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                                        placeholder="••••••••"
                                        className="h-12 text-base"
                                    />
                                    <p className="text-xs text-gray-500">{t("multiAccount.passwordNote")}</p>
                                </div>

                                {error && (
                                    <Alert variant="destructive">
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}

                                <div className="flex space-x-2 pt-4">
                                    <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white h-12 text-base font-medium">
                                        {t("multiAccount.create")}
                                    </Button>
                                    <Button type="button" variant="outline" onClick={resetForm} className="px-4 h-12">
                                        <RotateCcw className="h-4 w-4" />
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    );
}
