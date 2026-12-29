import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Lock, Shield, Key, AlertCircle, CheckCircle, Settings, Trash2, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { pinApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { ForgotPinDialog } from "./ForgotPinDialog";
import { useMutationHooks } from "@/hooks/useMutationHooks";

export const PinManagementSection = () => {
    const pinLength = 4;
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [activeTab, setActiveTab] = useState<string>("setup");

    const [setupPin, setSetupPin] = useState("");
    const [setupConfirmPin, setSetupConfirmPin] = useState("");
    const [setupError, setSetupError] = useState("");
    const [showSetupPin, setShowSetupPin] = useState(false);
    const [showSetupConfirmPin, setShowSetupConfirmPin] = useState(false);

    const [currentPin, setCurrentPin] = useState("");
    const [newPin, setNewPin] = useState("");
    const [confirmNewPin, setConfirmNewPin] = useState("");
    const [changeError, setChangeError] = useState("");
    const [showCurrentPin, setShowCurrentPin] = useState(false);
    const [showNewPin, setShowNewPin] = useState(false);
    const [showConfirmNewPin, setShowConfirmNewPin] = useState(false);

    const [removePin, setRemovePin] = useState("");
    const [removeError, setRemoveError] = useState("");
    const [showRemovePin, setShowRemovePin] = useState(false);
    const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);

    const [togglePin, setTogglePin] = useState("");
    const [toggleError, setToggleError] = useState("");
    const [showTogglePin, setShowTogglePin] = useState(false);
    const [isToggleDialogOpen, setIsToggleDialogOpen] = useState(false);

    const [isForgotPinOpen, setIsForgotPinOpen] = useState(false);

    const { data: pinStatus, isLoading } = useQuery({
        queryKey: ["pin-status"],
        queryFn: pinApi.getPinStatus,
    });

    useEffect(() => {
        if (pinStatus?.data?.has_pin && activeTab === "setup") {
            setActiveTab("change");
        }
    }, [pinStatus?.data?.has_pin, activeTab]);

    const pinData = pinStatus?.data;

    const setupPinMutation = useMutation({
        mutationFn: ({ pin, confirmPin }: { pin: string; confirmPin: string }) => pinApi.setupPin(pin, confirmPin),
        onSuccess: () => {
            setSetupPin("");
            setSetupConfirmPin("");
            setSetupError("");
            queryClient.invalidateQueries({ queryKey: ["pin-status"] });
            toast({
                title: t("common.success"),
                description: t("security.pin.success.setup"),
            });
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            setSetupError(err.response?.data?.error || t("common.errorMessage"));
        },
    });

    const changePinMutation = useMutation({
        mutationFn: ({ currentPin, newPin, confirmNewPin }: { currentPin: string; newPin: string; confirmNewPin: string }) =>
            pinApi.changePin(currentPin, newPin, confirmNewPin),
        onSuccess: () => {
            setCurrentPin("");
            setNewPin("");
            setConfirmNewPin("");
            setChangeError("");
            toast({
                title: t("common.success"),
                description: t("security.pin.success.change"),
            });
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            setChangeError(err.response?.data?.error || t("common.errorMessage"));
        },
    });

    const togglePinMutation = useMutationHooks(({ pinEnabled, pin }: { pinEnabled: boolean; pin?: string }) => pinApi.togglePin(pinEnabled, pin), {
        onSuccess: (data) => {
            setTogglePin("");
            setToggleError("");
            setIsToggleDialogOpen(false);
            queryClient.invalidateQueries({ queryKey: ["pin-status"] });
            toast({
                title: t("common.success"),
                description: data.message || t("security.pin.success.toggle"),
            });
        },
        onError: (error: unknown) => {
            const err = error as { response?: { data?: { error?: string } } };
            setToggleError(err.response?.data?.error || t("common.errorMessage"));
        },
    });

    const removePinMutation = useMutationHooks((pin: string) => pinApi.removePin(pin), {
        onSuccess: () => {
            setRemovePin("");
            setRemoveError("");
            setIsRemoveDialogOpen(false);
            setActiveTab("setup");
        },
        invalidateQueries: ["pin-status"],
        showToast: true,
    });

    const handleSetupPin = (e: React.FormEvent) => {
        e.preventDefault();
        if (setupPin !== setupConfirmPin) {
            setSetupError(t("security.pin.errors.pinMismatch"));
            return;
        }
        if (setupPin.length !== pinLength) {
            setSetupError(t("security.pin.errors.invalidLength"));
            return;
        }
        setupPinMutation.mutate({ pin: setupPin, confirmPin: setupConfirmPin });
    };

    const handleChangePin = (e: React.FormEvent) => {
        e.preventDefault();
        if (newPin !== confirmNewPin) {
            setChangeError(t("security.pin.errors.newPinMismatch"));
            return;
        }
        if (newPin.length !== pinLength) {
            setChangeError(t("security.pin.errors.invalidNewLength"));
            return;
        }
        changePinMutation.mutate({ currentPin, newPin, confirmNewPin });
    };

    const handleTogglePin = (enabled: boolean) => {
        if (!enabled && pinData?.pin_enabled) {
            setIsToggleDialogOpen(true);
        } else if (enabled && pinData?.has_pin) {
            togglePinMutation.mutate({ pinEnabled: true });
        }
    };

    const handleConfirmToggle = () => {
        if (togglePin.length !== pinLength) {
            setToggleError(t("security.pin.errors.invalidLength"));
            return;
        }
        togglePinMutation.mutate({ pinEnabled: false, pin: togglePin });
    };

    const handleRemovePin = () => {
        if (removePin.length !== pinLength) {
            setRemoveError(t("security.pin.errors.invalidLength"));
            return;
        }
        removePinMutation.mutate(removePin);
    };

    const getSecurityLevelBadge = (level: string) => {
        switch (level) {
            case "high":
                return <Badge className="bg-green-500">{t("security.pin.management.high")}</Badge>;
            case "medium":
                return <Badge variant="secondary">{t("security.pin.management.medium")}</Badge>;
            case "low":
                return <Badge variant="destructive">{t("security.pin.management.low")}</Badge>;
            default:
                return <Badge variant="outline">{t("common.unknown")}</Badge>;
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardContent className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
                    <p>{t("common.loading")}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        {t("security.pin.management.status")}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <span className="text-sm font-medium">{t("security.pin.management.hasPinSetup")}:</span>
                            {pinData?.has_pin ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertCircle className="h-5 w-5 text-red-500" />}
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <span className="text-sm font-medium">{t("security.pin.management.pinEnabled")}:</span>
                            {pinData?.pin_enabled ? (
                                <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                                <AlertCircle className="h-5 w-5 text-red-500" />
                            )}
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-lg">
                            <span className="text-sm font-medium">{t("security.pin.management.securityLevel")}:</span>
                            {getSecurityLevelBadge(pinData?.security_level || "low")}
                        </div>
                    </div>

                    {pinData?.has_pin && (
                        <div className="mt-4 flex items-center justify-between p-3 bg-muted rounded-lg">
                            <div>
                                <span className="text-sm font-medium">{t("security.pin.management.pinEnabled")}</span>
                                <p className="text-xs text-muted-foreground">{t("security.pin.management.toggleDescription")}</p>
                            </div>
                            <Switch
                                checked={pinData?.pin_enabled || false}
                                onCheckedChange={handleTogglePin}
                                disabled={togglePinMutation.isPending}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>

            <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue={!pinData?.has_pin ? "setup" : "change"} className="space-y-6">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="setup" disabled={pinData?.has_pin}>
                        {t("security.pin.management.setupTab")}
                    </TabsTrigger>
                    <TabsTrigger value="change" disabled={!pinData?.has_pin}>
                        {t("security.pin.management.changeTab")}
                    </TabsTrigger>
                    <TabsTrigger value="manage" disabled={!pinData?.has_pin}>
                        {t("security.pin.management.manageTab")}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="setup">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Key className="h-5 w-5" />
                                {t("security.pin.management.setupTitle")}
                            </CardTitle>
                            <CardDescription>{t("security.pin.management.setupDescription")}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSetupPin} className="space-y-4">
                                <div>
                                    <Label htmlFor="setup-pin">{t("security.pin.management.pinLabel")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="setup-pin"
                                            type={showSetupPin ? "text" : "password"}
                                            value={setupPin}
                                            onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                            placeholder="••••"
                                            maxLength={pinLength}
                                            className="text-center text-2xl tracking-widest pr-10"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowSetupPin(!showSetupPin)}
                                        >
                                            {showSetupPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="setup-confirm-pin">{t("security.pin.management.confirmPinLabel")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="setup-confirm-pin"
                                            type={showSetupConfirmPin ? "text" : "password"}
                                            value={setupConfirmPin}
                                            onChange={(e) => setSetupConfirmPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                            placeholder="••••"
                                            maxLength={pinLength}
                                            className="text-center text-2xl tracking-widest pr-10"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowSetupConfirmPin(!showSetupConfirmPin)}
                                        >
                                            {showSetupConfirmPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>

                                {setupError && (
                                    <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>{setupError}</AlertDescription>
                                    </Alert>
                                )}

                                <div className="bg-blue-50 p-4 rounded-lg">
                                    <h4 className="font-medium text-blue-900 mb-2">{t("security.pin.management.notes.title")}</h4>
                                    <ul className="text-sm text-blue-800 space-y-1">
                                        <li>{t("security.pin.management.notes.digits")}</li>
                                        <li>{t("security.pin.management.notes.sequence")}</li>
                                        <li>{t("security.pin.management.notes.personal")}</li>
                                        <li>{t("security.pin.management.notes.remember")}</li>
                                    </ul>
                                </div>

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={setupPin.length !== pinLength || setupConfirmPin.length !== pinLength || setupPinMutation.isPending}
                                >
                                    {setupPinMutation.isPending ? t("security.pin.management.settingUp") : t("security.pin.management.setupButton")}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="change">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Settings className="h-5 w-5" />
                                {t("security.pin.management.changeTab")}
                            </CardTitle>
                            <CardDescription>{t("security.pin.management.changeTab")}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleChangePin} className="space-y-4">
                                <div>
                                    <Label htmlFor="current-pin">{t("security.pin.management.currentPinLabel")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="current-pin"
                                            type={showCurrentPin ? "text" : "password"}
                                            value={currentPin}
                                            onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                            placeholder="••••"
                                            maxLength={pinLength}
                                            className="text-center text-2xl tracking-widest pr-10"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowCurrentPin(!showCurrentPin)}
                                        >
                                            {showCurrentPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                    <div className="flex justify-end mt-1">
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            onClick={() => setIsForgotPinOpen(true)}
                                            className="text-sm text-primary hover:underline p-0 h-auto"
                                        >
                                            {t("security.pin.management.forgotPin")}
                                        </Button>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="new-pin">{t("security.pin.management.newPinLabel")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="new-pin"
                                            type={showNewPin ? "text" : "password"}
                                            value={newPin}
                                            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                            placeholder="••••"
                                            maxLength={pinLength}
                                            className="text-center text-2xl tracking-widest pr-10"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowNewPin(!showNewPin)}
                                        >
                                            {showNewPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>

                                <div>
                                    <Label htmlFor="confirm-new-pin">{t("security.pin.management.confirmNewPinLabel")}</Label>
                                    <div className="relative">
                                        <Input
                                            id="confirm-new-pin"
                                            type={showConfirmNewPin ? "text" : "password"}
                                            value={confirmNewPin}
                                            onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                            placeholder="••••"
                                            maxLength={pinLength}
                                            className="text-center text-2xl tracking-widest pr-10"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowConfirmNewPin(!showConfirmNewPin)}
                                        >
                                            {showConfirmNewPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>

                                {changeError && (
                                    <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>{changeError}</AlertDescription>
                                    </Alert>
                                )}

                                <Button
                                    type="submit"
                                    className="w-full"
                                    disabled={
                                        currentPin.length !== pinLength ||
                                        newPin.length !== pinLength ||
                                        confirmNewPin.length !== pinLength ||
                                        changePinMutation.isPending
                                    }
                                >
                                    {changePinMutation.isPending ? t("security.pin.management.changing") : t("security.pin.management.changeButton")}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="manage">
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Shield className="h-5 w-5" />
                                    {t("security.pin.management.whenNeeded")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="p-4 border rounded-lg text-center">
                                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <span className="text-2xl">💰</span>
                                        </div>
                                        <h4 className="font-medium mb-1">{t("security.pin.management.transfer")}</h4>
                                        <p className="text-sm text-muted-foreground">{t("security.pin.management.transferDesc")}</p>
                                    </div>
                                    <div className="p-4 border rounded-lg text-center">
                                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <span className="text-2xl">🌱</span>
                                        </div>
                                        <h4 className="font-medium mb-1">{t("security.pin.management.transferPlant")}</h4>
                                        <p className="text-sm text-muted-foreground">{t("security.pin.management.transferPlantDesc")}</p>
                                    </div>
                                    <div className="p-4 border rounded-lg text-center">
                                        <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                            <span className="text-2xl">🛒</span>
                                        </div>
                                        <h4 className="font-medium mb-1">{t("security.pin.management.purchase")}</h4>
                                        <p className="text-sm text-muted-foreground">{t("security.pin.management.purchaseDesc")}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-red-200">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-red-600">
                                    <AlertCircle className="h-5 w-5" />
                                    {t("security.pin.management.dangerZone")}
                                </CardTitle>
                                <CardDescription>{t("security.pin.management.dangerDesc")}</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg">
                                    <div>
                                        <h4 className="font-medium text-red-800">{t("security.pin.management.removePin")}</h4>
                                        <p className="text-sm text-red-600">{t("security.pin.management.removePinDesc")}</p>
                                    </div>
                                    <Dialog open={isRemoveDialogOpen} onOpenChange={setIsRemoveDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button variant="destructive" size="sm">
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                {t("security.pin.management.removePin")}
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle className="flex items-center gap-2 text-red-600">
                                                    <AlertCircle className="h-5 w-5" />
                                                    {t("security.pin.management.confirmRemove")}
                                                </DialogTitle>
                                                <DialogDescription>{t("security.pin.management.confirmRemoveDesc")}</DialogDescription>
                                            </DialogHeader>
                                            <div className="space-y-4">
                                                <div>
                                                    <Label htmlFor="remove-pin">{t("security.pin.management.currentPinLabel")}</Label>
                                                    <div className="relative">
                                                        <Input
                                                            id="remove-pin"
                                                            type={showRemovePin ? "text" : "password"}
                                                            value={removePin}
                                                            onChange={(e) => setRemovePin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                                            placeholder="••••"
                                                            maxLength={pinLength}
                                                            className="text-center text-2xl tracking-widest pr-10"
                                                        />
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="sm"
                                                            className="absolute right-0 top-0 h-full px-3"
                                                            onClick={() => setShowRemovePin(!showRemovePin)}
                                                        >
                                                            {showRemovePin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                        </Button>
                                                    </div>
                                                </div>

                                                {removeError && (
                                                    <Alert variant="destructive">
                                                        <AlertCircle className="h-4 w-4" />
                                                        <AlertDescription>{removeError}</AlertDescription>
                                                    </Alert>
                                                )}

                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        className="flex-1"
                                                        onClick={() => {
                                                            setIsRemoveDialogOpen(false);
                                                            setRemovePin("");
                                                            setRemoveError("");
                                                        }}
                                                    >
                                                        {t("common.cancel")}
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        className="flex-1"
                                                        onClick={handleRemovePin}
                                                        disabled={removePin.length !== 6 || removePinMutation.isPending}
                                                    >
                                                        {removePinMutation.isPending
                                                            ? t("security.pin.management.removing")
                                                            : t("security.pin.management.removePin")}
                                                    </Button>
                                                </div>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>
            </Tabs>

            <Dialog open={isToggleDialogOpen} onOpenChange={setIsToggleDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Lock className="h-5 w-5" />
                            {t("security.pin.management.disablePin")}
                        </DialogTitle>
                        <DialogDescription>{t("security.pin.management.disableDesc")}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="toggle-pin">{t("security.pin.management.currentPinLabel")}</Label>
                            <div className="relative">
                                <Input
                                    id="toggle-pin"
                                    type={showTogglePin ? "text" : "password"}
                                    value={togglePin}
                                    onChange={(e) => setTogglePin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                                    placeholder="••••"
                                    maxLength={pinLength}
                                    className="text-center text-2xl tracking-widest pr-10"
                                />
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-full px-3"
                                    onClick={() => setShowTogglePin(!showTogglePin)}
                                >
                                    {showTogglePin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        {toggleError && (
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{toggleError}</AlertDescription>
                            </Alert>
                        )}

                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => {
                                    setIsToggleDialogOpen(false);
                                    setTogglePin("");
                                    setToggleError("");
                                }}
                            >
                                {t("common.cancel")}
                            </Button>
                            <Button
                                className="flex-1"
                                onClick={handleConfirmToggle}
                                disabled={togglePin.length !== pinLength || togglePinMutation.isPending}
                            >
                                {togglePinMutation.isPending ? t("security.pin.management.disabling") : t("security.pin.management.disablePin")}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            <ForgotPinDialog open={isForgotPinOpen} onOpenChange={setIsForgotPinOpen} />
        </div>
    );
};
