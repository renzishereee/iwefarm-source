import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import purify from "../lib/sanitize";
import i18n from "@/i18n";

const SettingsContext = createContext<{
    settings: any[];
    isLoading: boolean;
    getSettingValue: (key: string, defaultValue?: string) => string;
    getSettingDescription: (key: string, defaultValue?: string) => string;
} | null>(null);

export const SettingsProvider = ({ children }) => {
    const { data: settings = [], isPending: isLoading } = useQuery({
        queryKey: ["settings"],
        queryFn: apiClient.getPublicSettings,
        select: (res) => res.data,
        staleTime: 5 * 60 * 1000,
        retry: 2,
    });

    const getSettingValue = (key: string, defaultValue = "") => {
        if (!Array.isArray(settings)) return purify(defaultValue);
        if (i18n.language?.toLowerCase().startsWith("en")) {
            const en = settings.find((s) => s.key === `${key}_en`);
            const enVal = en?.value?.trim();
            if (enVal) return purify(enVal);
        }
        const found = settings.find((s) => s.key === key);
        return purify(found?.value?.trim() || defaultValue);
    };

    const pickDesc = (s: any) => {
        const d = s?.description ?? s?.desc ?? s?.note ?? "";
        return typeof d === "string" ? d.trim() : "";
    };
    const getSettingDescription = (key: string, defaultValue = "") => {
        if (!Array.isArray(settings)) return purify(defaultValue);
        if (i18n.language?.toLowerCase().startsWith("en")) {
            const en = settings.find((s) => s.key === `${key}_en`);
            const enDesc = pickDesc(en);
            if (enDesc) return purify(enDesc);
        }
        const found = settings.find((s) => s.key === key);
        return purify(pickDesc(found) || defaultValue);
    };

    return <SettingsContext.Provider value={{ settings, isLoading, getSettingValue, getSettingDescription }}>{children}</SettingsContext.Provider>;
};

export const useSettings = () => {
    const context = useContext(SettingsContext);
    if (!context) {
        throw new Error("useSettings must be used within a SettingsProvider");
    }
    return context;
};
