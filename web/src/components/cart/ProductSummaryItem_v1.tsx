import { ProductImage } from "@/components/cart/ProductImage";
import { formatPrice } from "@/utils/utils";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Leaf, Shield } from "lucide-react";

export const ProductSummaryItem = ({ item, showQuantity = true, compact = false }) => {
    const pro = item?.product?.product;
    const inventory = item.product;

    const { t } = useTranslation();

    const selectedCareFee = item.care_fee_option_id ? item.care_fee_options?.find((f) => f.id === item.care_fee_option_id)?.price || 0 : 0;

    const selectedInsuranceFee = item.insurance_fee_option_id
        ? item.insurance_fee_options?.find((f) => f.id === item.insurance_fee_option_id)?.price || 0
        : 0;

    const totalItemPrice = (inventory.price + selectedCareFee + selectedInsuranceFee) * item.quantity;

    return (
        <div className={`flex items-start gap-${compact ? "2" : "4"} ${compact ? "p-2" : "p-4"} border rounded-lg`}>
            <ProductImage product={pro} size={compact ? "sm" : "md"} />
            <div className="flex-1 space-y-2">
                <h4 className={`font-medium ${compact ? "text-sm" : ""}`}>{pro?.name}</h4>
                {showQuantity && (
                    <div className="text-sm text-muted-foreground space-y-1">
                        <p>
                            {formatPrice(inventory.price)} × {item.quantity}
                        </p>

                        {(selectedCareFee > 0 || selectedInsuranceFee > 0) && (
                            <div className="space-y-1">
                                {selectedCareFee > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Badge variant="outline" className="text-xs">
                                            <Leaf className="h-3 w-3 mr-1" />
                                            Chăm sóc {item.care_fee_options?.find((f) => f.id === item.care_fee_option_id)?.years} năm
                                        </Badge>
                                        <span className="text-green-600 font-medium">
                                            {formatPrice(selectedCareFee)} × {item.quantity}
                                        </span>
                                    </div>
                                )}
                                {selectedInsuranceFee > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Badge variant="outline" className="text-xs">
                                            <Shield className="h-3 w-3 mr-1" />
                                            Bảo hiểm {item.insurance_fee_options?.find((f) => f.id === item.insurance_fee_option_id)?.years} năm
                                        </Badge>
                                        <span className="text-blue-600 font-medium">
                                            {formatPrice(selectedInsuranceFee)} × {item.quantity}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
            <div className="text-right">
                <p className={`font-semibold ${compact ? "text-sm" : ""} text-primary`}>{formatPrice(totalItemPrice)}</p>
            </div>
        </div>
    );
};
