import { Badge } from "@/components/ui/badge";
import { productName } from "@/lib/productName";
import { TransferHistoryItem } from "@/types/api";
import { motion } from "framer-motion";
import { ArrowRight, TreePine, User } from "lucide-react";
import { useTranslation } from "react-i18next";

const TransferHistoryCard = ({ item }: { item: TransferHistoryItem }) => {
    const { t } = useTranslation();
    return (
        <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="border rounded-lg p-3 md:p-4 hover:shadow-lg transition-shadow space-y-3 md:space-y-4"
        >
            <div className="block md:hidden space-y-3">
                <div className="flex items-start gap-3">
                    {item.Product ? (
                        <img
                            src={item.Product?.images[0]}
                            alt={item.Product?.name}
                            className="aspect-square w-16 h-16 object-cover border rounded-lg flex-shrink-0"
                        />
                    ) : (
                        <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                            <TreePine className="h-6 w-6 text-white" />
                        </div>
                    )}

                    <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm leading-tight line-clamp-2">{productName(item.Product)}</h4>
                        <p className="text-xs text-muted-foreground">
                            {t("wallet.myPlantsList.transferHistory")} #{item.id}
                        </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                        <Badge variant={item.transferred_at ? "default" : "secondary"} className="text-xs">
                            {item.transferred_at ? t("wallet.myPlantsList.completed") : t("wallet.myPlantsList.pending")}
                        </Badge>
                        {item.transferred_at && <p className="text-xs text-muted-foreground">{new Date(item.transferred_at).toLocaleDateString()}</p>}
                    </div>
                </div>

                <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                        <User className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium">{t("wallet.myPlantsList.from")}:</span>
                        <span className="truncate">{item.fromUser?.full_name || item.fromUser?.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <User className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium">{t("wallet.myPlantsList.to")}:</span>
                        <span className="truncate">{item.toUser?.full_name || item.toUser?.email}</span>
                    </div>
                </div>
            </div>

            <div className="hidden md:flex items-start justify-between">
                <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                        {item.Product ? (
                            <img
                                src={item.Product?.images[0]}
                                alt={item.Product?.name}
                                className="aspect-square w-20 h-20 object-cover border rounded-lg flex-shrink-0"
                            />
                        ) : (
                            <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                                <TreePine className="h-8 w-8 text-white" />
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-lg">{productName(item.Product)}</h4>
                            <p className="text-sm text-muted-foreground">
                                {t("wallet.myPlantsList.transferHistory")} #{item.id}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{t("wallet.myPlantsList.from")}:</span>
                            <span>{item.fromUser?.full_name || item.fromUser?.email}</span>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{t("wallet.myPlantsList.to")}:</span>
                            <span>{item.toUser?.full_name || item.toUser?.email}</span>
                        </div>
                    </div>
                </div>

                <div className="text-right">
                    <Badge variant={item.transferred_at ? "default" : "secondary"}>
                        {item.transferred_at ? t("wallet.myPlantsList.completed") : t("wallet.myPlantsList.pending")}
                    </Badge>
                    {item.transferred_at && (
                        <p className="text-xs text-muted-foreground mt-1">{new Date(item.transferred_at).toLocaleDateString()}</p>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default TransferHistoryCard;
