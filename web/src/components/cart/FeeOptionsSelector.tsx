import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatPrice } from "@/utils/utils";
import { Leaf, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";

interface FeeOption {
    id: number;
    age: number;
    fee_type: string;
    years: number;
    price: number;
    discount_percent: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

interface FeeOptionsProps {
    careFees?: FeeOption[];
    insuranceFees?: FeeOption[];
    selectedCareFeeId?: number | null;
    selectedInsuranceFeeId?: number | null;
    onCareFeeChange: (feeId: number | null) => void;
    onInsuranceFeeChange: (feeId: number | null) => void;
    compact?: boolean;
    disabled?: boolean;
}

export const FeeOptionsSelector = ({
    careFees = [],
    insuranceFees = [],
    selectedCareFeeId,
    selectedInsuranceFeeId,
    onCareFeeChange,
    onInsuranceFeeChange,
    compact = false,
    disabled = false,
}: FeeOptionsProps) => {
    const { t } = useTranslation();

    if (careFees.length === 0 && insuranceFees.length === 0) {
        return null;
    }

    const isCompact = !!compact;
    const labelClass = isCompact
        ? "font-medium text-muted-foreground flex items-center text-xs"
        : "font-medium text-muted-foreground flex items-center text-sm";
    const careIconClass = isCompact ? "mr-2 h-3 w-3" : "mr-2 h-4 w-4";
    const insuranceIconClass = isCompact ? "mr-2 h-3 w-3" : "mr-2 h-4 w-4";
    const selectTriggerClass = isCompact ? "h-8 text-xs" : "";
    const wrapperClass = isCompact ? "space-y-3 text-sm" : "grid grid-cols-1 md:grid-cols-2 gap-4";

    return (
        <div className={wrapperClass}>
            {!disabled && (
                <>
                    {careFees.length > 0 && (
                        <div className="space-y-2">
                            <label className={labelClass}>
                                <Leaf className={careIconClass} />
                                {t("product.feeOptions.carePackage")}
                            </label>
                            <Select
                                value={selectedCareFeeId?.toString() || "none"}
                                onValueChange={(value) => onCareFeeChange(value === "none" ? null : parseInt(value))}
                            >
                                <SelectTrigger className={selectTriggerClass}>
                                    <SelectValue placeholder={t("product.feeOptions.selectCare")} />
                                </SelectTrigger>
                                <SelectContent>
                                    {careFees.map((fee) => (
                                        <SelectItem key={fee.id} value={fee.id.toString()}>
                                            <div className="flex items-center justify-between w-full">
                                                <span>{t("product.feeOptions.years", { years: fee.years })}</span>
                                                <div className="flex items-center space-x-2 ml-4">
                                                    <span className="font-semibold text-green-600">{formatPrice(fee.price)}</span>
                                                    {parseFloat(fee.discount_percent) > 0 && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            -{fee.discount_percent}%
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {insuranceFees.length > 0 && (
                        <div className="space-y-2">
                            <label className={labelClass}>
                                <Shield className={insuranceIconClass} />
                                {t("product.feeOptions.insurancePackage")}
                            </label>
                            <Select
                                value={selectedInsuranceFeeId?.toString() || "none"}
                                onValueChange={(value) => onInsuranceFeeChange(value === "none" ? null : parseInt(value))}
                            >
                                <SelectTrigger className={selectTriggerClass}>
                                    <SelectValue placeholder={t("product.feeOptions.selectInsurance")} />
                                </SelectTrigger>
                                <SelectContent>
                                    {insuranceFees.map((fee) => (
                                        <SelectItem key={fee.id} value={fee.id.toString()}>
                                            <div className="flex items-center justify-between w-full">
                                                <span>{t("product.feeOptions.years", { years: fee.years })}</span>
                                                <div className="flex items-center space-x-2 ml-4">
                                                    <span className="font-semibold text-blue-600">{formatPrice(fee.price)}</span>
                                                    {parseFloat(fee.discount_percent) > 0 && (
                                                        <Badge variant="secondary" className="text-xs">
                                                            -{fee.discount_percent}%
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </>
            )}

            {disabled && !isCompact && (selectedCareFeeId || selectedInsuranceFeeId) && (
                <div className="md:col-span-2 mt-3 p-3 bg-muted/50 rounded-lg space-y-2">
                    <h6 className="font-medium text-sm">{t("product.feeOptions.selectedSummary")}</h6>
                    {selectedCareFeeId && (
                        <div className="flex justify-between text-sm">
                            <span>{t("product.feeOptions.careYears", { years: careFees.find((f) => f.id === selectedCareFeeId)?.years })}</span>
                            <span className="font-semibold text-green-600">
                                {formatPrice(careFees.find((f) => f.id === selectedCareFeeId)?.price || 0)}
                            </span>
                        </div>
                    )}
                    {selectedInsuranceFeeId && (
                        <div className="flex justify-between text-sm">
                            <span>
                                {t("product.feeOptions.insuranceYears", { years: insuranceFees.find((f) => f.id === selectedInsuranceFeeId)?.years })}
                            </span>
                            <span className="font-semibold text-blue-600">
                                {formatPrice(insuranceFees.find((f) => f.id === selectedInsuranceFeeId)?.price || 0)}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
