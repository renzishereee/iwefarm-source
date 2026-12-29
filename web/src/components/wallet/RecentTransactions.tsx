import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { transactionsApi } from "@/lib/api";
import { formatDateTime, formatPrice, formatPoint } from "@/utils/utils";
import { useInfiniteQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { CreditCard, History, Package, Plus, Loader2, Star, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const RecentTransactions = () => {
    const { t } = useTranslation();
    const { isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const scrollElementRef = useRef<HTMLDivElement>(null);

    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
        queryKey: ["my-transactions", user?.id],
        queryFn: ({ pageParam = 1 }) => transactionsApi.getMyTransactions({ page: pageParam, limit: 5 }),
        getNextPageParam: (lastPage) => {
            const { currentPage, totalPages } = lastPage.data.pagination;
            return currentPage < totalPages ? currentPage + 1 : undefined;
        },
        enabled: isAuthenticated,
        initialPageParam: 1,
    });

    const allTransactions = data?.pages.flatMap((page) => page.data.transactions) || [];

    useEffect(() => {
        const scrollElement = scrollElementRef.current;
        if (!scrollElement) return;

        const handleScroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = scrollElement;
            const threshold = 50;

            if (scrollHeight - scrollTop - clientHeight < threshold && hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        };

        scrollElement.addEventListener("scroll", handleScroll);
        return () => scrollElement.removeEventListener("scroll", handleScroll);
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    return (
        <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.2 }}>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        {t("wallet.recentTransactions.title")}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div
                        ref={scrollElementRef}
                        className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-rounded scrollbar-thumb-zinc-300 scrollbar-track-zinc-100 hover:scrollbar-thumb-zinc-400 transition-colors"
                        style={{ scrollbarWidth: "thin" }}
                    >
                        {isLoading ? (
                            <div className="text-center py-6">
                                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-2" />
                                <p className="text-sm text-muted-foreground">{t("wallet.recentTransactions.loading")}</p>
                            </div>
                        ) : allTransactions.length > 0 ? (
                            <>
                                {allTransactions
                                    .filter((transaction) => {
                                        if (transaction.type === "transfer_in" || transaction.type === "transfer_out") {
                                            return transaction.status !== "pending" && transaction.status !== "rejected";
                                        }
                                        return true;
                                    })
                                    .map((transaction) => (
                                        <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
                                            <div className="flex items-center gap-3">
                                                <div>
                                                    <p className="text-sm font-medium">{transaction?.note}</p>
                                                    <p className="text-xs text-muted-foreground">{formatDateTime(transaction.created_at)}</p>
                                                </div>
                                            </div>
                                            <div className="text-right min-w-[120px]">
                                                <p
                                                    className={`font-semibold text-xs  ${
                                                        transaction.type === "topup" ||
                                                        transaction.type === "transfer_in" ||
                                                        transaction.type === "commission"
                                                            ? "text-green-600"
                                                            : "text-red-600"
                                                    }`}
                                                >
                                                    {transaction.type === "topup" ||
                                                    transaction.type === "transfer_in" ||
                                                    transaction.type === "commission"
                                                        ? "+"
                                                        : "-"}
                                                    {formatPoint(Math.abs(transaction.amount))}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    <span
                                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                                            transaction.status === "completed" || transaction.status === "approved"
                                                                ? "bg-green-100 text-green-700"
                                                                : transaction.status === "pending"
                                                                ? "bg-yellow-100 text-yellow-700"
                                                                : transaction.status === "rejected"
                                                                ? "bg-red-100 text-red-700"
                                                                : "bg-gray-100 text-gray-700"
                                                        }`}
                                                    >
                                                        {transaction.status === "completed"
                                                            ? t("wallet.recentTransactions.completed")
                                                            : transaction.status === "approved"
                                                            ? t("wallet.recentTransactions.approved")
                                                            : transaction.status === "pending"
                                                            ? t("wallet.recentTransactions.pending")
                                                            : transaction.status === "rejected"
                                                            ? t("wallet.recentTransactions.rejected")
                                                            : t("wallet.recentTransactions.unknown")}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    ))}

                                {isFetchingNextPage && (
                                    <div className="text-center py-3">
                                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mx-auto mb-1" />
                                        <p className="text-xs text-muted-foreground">{t("wallet.recentTransactions.loading")}</p>
                                    </div>
                                )}

                                {!hasNextPage && allTransactions.length > 5 && (
                                    <div className="text-center py-3">
                                        <p className="text-xs text-muted-foreground">{t("wallet.recentTransactions.end")}</p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="text-center py-6">
                                <History className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                                <p className="text-sm text-muted-foreground">{t("wallet.recentTransactions.empty")}</p>
                            </div>
                        )}

                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default RecentTransactions;
