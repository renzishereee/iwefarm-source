import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { Gift, Leaf, Trees } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const DISMISS_KEY = "first_verified_free_tree_popup_dismissed_at_v2";
const DISMISS_TTL_MS = 60 * 1000;

export function FreeTreeCampaignPopup() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [dismissedAt, setDismissedAt] = useState(() => Number(localStorage.getItem(DISMISS_KEY) || 0));

    const { data } = useQuery({
        queryKey: ["campaigns", "first-verified-free-tree", user?.id],
        queryFn: apiClient.getFirstVerifiedFreeTreeCampaign,
        staleTime: 5 * 60 * 1000,
        retry: 1,
    });

    const campaign = data?.data;
    const needsIdentityVerification = campaign?.reason === "identity_not_verified";

    useEffect(() => {
        if (!campaign?.should_show_popup) return;
        if (open) return;

        const elapsed = dismissedAt ? Date.now() - dismissedAt : DISMISS_TTL_MS;
        const delay = dismissedAt && elapsed < DISMISS_TTL_MS
            ? DISMISS_TTL_MS - elapsed
            : 800;

        const timer = window.setTimeout(() => setOpen(true), delay);
        return () => window.clearTimeout(timer);
    }, [campaign?.should_show_popup, dismissedAt, open]);

    const closePopup = () => {
        const nextDismissedAt = Date.now();
        localStorage.setItem(DISMISS_KEY, String(nextDismissedAt));
        setDismissedAt(nextDismissedAt);
        setOpen(false);
    };

    const receiveTree = () => {
        const nextDismissedAt = Date.now();
        localStorage.setItem(DISMISS_KEY, String(nextDismissedAt));
        setDismissedAt(nextDismissedAt);
        setOpen(false);
        navigate(campaign?.cta_path || "/products?campaign=first-verified-free-tree");
    };

    if (!campaign?.should_show_popup) return null;

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => (nextOpen ? setOpen(true) : closePopup())}>
            <DialogContent className="max-w-[92vw] overflow-hidden rounded-xl border-0 p-0 sm:max-w-md">
                <div role="button" tabIndex={0} onClick={receiveTree} onKeyDown={(event) => event.key === "Enter" && receiveTree()} className="block w-full text-left">
                    <div className="bg-emerald-700 px-6 pb-5 pt-7 text-white">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
                                <Trees className="h-7 w-7" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-100">{t("freeTree.popup.badge")}</p>
                                <DialogTitle className="mt-1 text-2xl leading-tight text-white">{t("freeTree.popup.title")}</DialogTitle>
                            </div>
                        </div>
                        <DialogDescription className="text-base leading-6 text-emerald-50">
                            {t("freeTree.popup.description")}
                        </DialogDescription>
                    </div>
                    <div className="bg-white px-6 py-5">
                        <div className="mb-5 grid grid-cols-[auto_1fr] gap-3 rounded-lg bg-emerald-50 p-4 text-emerald-950">
                            <Gift className="mt-0.5 h-5 w-5 text-emerald-700" />
                            <div>
                                <p className="font-semibold">{t("freeTree.popup.giftHeadline")}</p>
                                <p className="mt-1 text-sm text-emerald-800">
                                    {needsIdentityVerification
                                        ? t("freeTree.popup.verifyHint")
                                        : t("freeTree.popup.claimHint")}
                                </p>
                            </div>
                            <Leaf className="mt-0.5 h-5 w-5 text-emerald-700" />
                            <p className="text-sm text-emerald-800">{t("freeTree.popup.remaining", { count: campaign.remaining_count })}</p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <Button type="button" className="flex-1 bg-emerald-700 hover:bg-emerald-800" onClick={receiveTree}>
                                {needsIdentityVerification ? t("freeTree.popup.verifyCta") : t("freeTree.popup.claimCta")}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="flex-1"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    closePopup();
                                }}
                            >
                                {t("freeTree.popup.later")}
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
