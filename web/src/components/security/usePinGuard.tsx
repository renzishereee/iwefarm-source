import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { pinApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function usePinGuard() {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [pin, setPin] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [checking, setChecking] = useState(false);
    const resolver = useRef<((value: string | null) => void) | null>(null);

    const { data: status } = useQuery({
        queryKey: ["pin-status"],
        queryFn: () => pinApi.getPinStatus(),
        staleTime: 60 * 1000,
        retry: false,
    });

    const pinEnabled = Boolean(
        (status?.data?.pin_enabled ?? status?.data?.pinEnabled) && (status?.data?.has_pin ?? status?.data?.hasPin),
    );

    const requestPin = useCallback(async (): Promise<string | null> => {
        if (!pinEnabled) return "";
        setPin("");
        setError(null);
        setOpen(true);
        return new Promise<string | null>((resolve) => {
            resolver.current = resolve;
        });
    }, [pinEnabled]);

    const finish = (value: string | null) => {
        resolver.current?.(value);
        resolver.current = null;
        setOpen(false);
        setPin("");
        setError(null);
    };

    const submit = async () => {
        if (!/^\d{4}$/.test(pin)) {
            setError(t("security.pinGuard.formatError"));
            return;
        }
        setChecking(true);
        try {
            const res = await pinApi.verifyPin(pin);
            if (res?.success === false) {
                setError(res?.message || res?.error || t("security.pinGuard.wrongPin"));
                return;
            }
            finish(pin);
        } catch (e: any) {
            setError(e?.response?.data?.error || e?.response?.data?.message || t("security.pinGuard.wrongPin"));
        } finally {
            setChecking(false);
        }
    };

    const pinDialog = (
        <Dialog open={open} onOpenChange={(v) => !v && finish(null)}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <KeyRound className="h-5 w-5 text-emerald-600" />
                        {t("security.pinGuard.title")}
                    </DialogTitle>
                    <DialogDescription>{t("security.pinGuard.description")}</DialogDescription>
                </DialogHeader>
                <Input
                    autoFocus
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => {
                        setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                        setError(null);
                    }}
                    onKeyDown={(e) => e.key === "Enter" && submit()}
                    placeholder="••••"
                    className="text-center text-2xl tracking-[0.6em]"
                />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <DialogFooter>
                    <Button variant="outline" onClick={() => finish(null)} disabled={checking}>
                        {t("common.cancel")}
                    </Button>
                    <Button onClick={submit} disabled={checking || pin.length !== 4} className="bg-emerald-600 hover:bg-emerald-700">
                        {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {t("security.pinGuard.confirm")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );

    return { requestPin, pinDialog, pinEnabled };
}

export default usePinGuard;
