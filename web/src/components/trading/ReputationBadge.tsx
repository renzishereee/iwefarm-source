import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";

export type ReputationSummary = {
    rating_avg?: number | null;
    rating_count?: number;
    success_rate?: number | null;
    completed?: number;
};

export default function ReputationBadge({
    rating,
    count,
    successRate,
    completed,
    size = "sm",
    showTrades = true,
}: {
    rating?: number | null;
    count?: number;
    successRate?: number | null;
    completed?: number;
    size?: "sm" | "md";
    showTrades?: boolean;
}) {
    const { t } = useTranslation();
    const hasRating = rating !== null && rating !== undefined && (count || 0) > 0;
    const textSize = size === "md" ? "text-sm" : "text-xs";
    const starSize = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

    return (
        <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${textSize}`}>
            {hasRating ? (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className={`${starSize} fill-amber-500 text-amber-500`} />
                    {Number(rating).toFixed(1)}
                    <span className="font-normal text-muted-foreground">({count})</span>
                </span>
            ) : (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Star className={starSize} />
                    {t("trading.reputation.noRating")}
                </span>
            )}

            {showTrades && successRate !== null && successRate !== undefined && (
                <span className="text-muted-foreground">
                    · {t("trading.reputation.successRate")}{" "}
                    <b className={successRate >= 90 ? "text-emerald-600" : successRate >= 70 ? "text-amber-600" : "text-red-600"}>
                        {successRate}%
                    </b>
                </span>
            )}
            {showTrades && (completed || 0) > 0 && (
                <span className="text-muted-foreground">· {t("trading.reputation.completedTrades", { count: completed })}</span>
            )}
        </div>
    );
}
