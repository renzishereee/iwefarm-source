import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { AgentRole } from "@/lib/api";

export const AGENT_ROLE_ORDER: AgentRole[] = ["tong_dai_ly", "dai_ly", "ctv", "customer"];

export const roleBadgeClass: Record<AgentRole, string> = {
    tong_dai_ly: "bg-amber-100 text-amber-800 border-amber-300",
    dai_ly: "bg-emerald-100 text-emerald-800 border-emerald-300",
    ctv: "bg-sky-100 text-sky-800 border-sky-300",
    customer: "bg-gray-100 text-gray-700 border-gray-300",
};

export const useMoney = () => {
    const { i18n } = useTranslation();
    return useCallback(
        (v: number) =>
            new Intl.NumberFormat(i18n.language === "en" ? "en-US" : "vi-VN").format(
                Math.round(v || 0),
            ) + "₫",
        [i18n.language],
    );
};

export const initials = (name: string) =>
    (name || "?")
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((s) => s[0])
        .join("")
        .toUpperCase();

export const todayISO = () => new Date().toISOString().slice(0, 10);
