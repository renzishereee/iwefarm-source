import { ProductImage } from "@/components/cart/ProductImage";
import { productName } from "@/lib/productName";
import { formatPrice } from "@/utils/utils";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Leaf, Shield } from "lucide-react";

export const ProductSummaryItem = ({ item, showQuantity = true, compact = false }) => {
    const { t } = useTranslation();

    const careFeeOptions = item.care_fee_options ?? item.product?.fee_options?.care_fees ?? [];
    const insuranceFeeOptions = item.insurance_fee_options ?? item.product?.fee_options?.insurance_fees ?? [];

    const selectedCareFee = item.care_fee_option_id
        ? item.care_fee_option?.price ?? careFeeOptions.find((f) => f.id === item.care_fee_option_id)?.price ?? 0
        : 0;

    const selectedInsuranceFee = item.insurance_fee_option_id
        ? item.insurance_fee_option?.price ?? insuranceFeeOptions.find((f) => f.id === item.insurance_fee_option_id)?.price ?? 0
        : 0;

    const campaignDiscountAmount = Number(item.campaign_discount_amount || 0);
    const calculatedTotalItemPrice = (item.product.price + selectedCareFee + selectedInsuranceFee) * item.quantity;
    const totalItemPrice = Number(item.line_total ?? calculatedTotalItemPrice - campaignDiscountAmount);

    return (
        <div className={`flex items-start gap-${compact ? "2" : "4"} ${compact ? "p-2" : "p-4"} border rounded-lg`}>
            <ProductImage product={item.product} size={compact ? "sm" : "md"} />
            <div className="flex-1 space-y-2">
                <h4 className={`font-medium ${compact ? "text-sm" : ""}`}>
                    {item?.product?.tag && (
                        <span
                            className="text-xs font-normal mb-2 px-1 mr-1 text-white"
                            style={{ backgroundColor: item?.product?.color, borderRadius: "2px" }}
                        >
                            {item?.product?.tag}
                        </span>
                    )}
                    {productName(item?.product)}
                </h4>
                {showQuantity && (
                    <div className="text-sm text-muted-foreground space-y-1">
                        <p>
                            <span className="text-md font-bold text-primary">{formatPrice(item.product.price)}</span> × {item.quantity}
                        </p>

                        {(selectedCareFee > 0 || selectedInsuranceFee > 0) && (
                            <div className="space-y-1">
                                {selectedCareFee > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Badge variant="outline" className="text-xs">
                                            <Leaf className="h-3 w-3 mr-1" />
                                            Chăm sóc {item.care_fee_option?.years ?? careFeeOptions.find((f) => f.id === item.care_fee_option_id)?.years} năm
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
                                            Bảo hiểm{" "}
                                            {item.insurance_fee_option?.years ?? insuranceFeeOptions.find((f) => f.id === item.insurance_fee_option_id)?.years} năm
                                        </Badge>
                                        <span className="text-blue-600 font-medium">
                                            {formatPrice(selectedInsuranceFee)} × {item.quantity}
                                        </span>
                                    </div>
                                )}
                                {campaignDiscountAmount > 0 && (
                                    <div className="flex items-center gap-2 text-xs">
                                        <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                                            Ưu đãi tặng 1 cây
                                        </Badge>
                                        <span className="text-emerald-700 font-medium">-{formatPrice(campaignDiscountAmount)}</span>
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
