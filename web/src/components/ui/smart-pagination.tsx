import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export interface SmartPaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems?: number;
    itemsPerPage?: number;
    onPageChange: (page: number) => void;
    showInfo?: boolean;
    showNumbers?: boolean;
    maxVisiblePages?: number;
    className?: string;
    size?: "sm" | "default" | "lg";
    showPrevNext?: boolean;
    showFirstLast?: boolean;
}

const SmartPagination: React.FC<SmartPaginationProps> = ({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    showInfo = true,
    showNumbers = true,
    maxVisiblePages = 5,
    className,
    size = "default",
    showPrevNext = true,
    showFirstLast = false,
}) => {
    const { t } = useTranslation();

    const generatePageNumbers = () => {
        const pages: (number | string)[] = [];

        if (totalPages <= maxVisiblePages) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            pages.push(1);

            let startPage = Math.max(2, currentPage - Math.floor(maxVisiblePages / 2));
            const endPage = Math.min(totalPages - 1, startPage + maxVisiblePages - 3);

            if (endPage === totalPages - 1) {
                startPage = Math.max(2, endPage - maxVisiblePages + 3);
            }

            if (startPage > 2) {
                pages.push("...");
            }

            for (let i = startPage; i <= endPage; i++) {
                pages.push(i);
            }

            if (endPage < totalPages - 1) {
                pages.push("...");
            }

            if (totalPages > 1) {
                pages.push(totalPages);
            }
        }

        return pages;
    };

    const getSizeClasses = () => {
        switch (size) {
            case "sm":
                return "h-8 w-8 text-xs";
            case "lg":
                return "h-12 w-12 text-base";
            default:
                return "h-10 w-10 text-sm";
        }
    };

    const getButtonSize = () => {
        switch (size) {
            case "sm":
                return "sm" as const;
            case "lg":
                return "lg" as const;
            default:
                return "default" as const;
        }
    };

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages && page !== currentPage) {
            onPageChange(page);
        }
    };

    const getInfoText = () => {
        if (totalItems && itemsPerPage) {
            const from = (currentPage - 1) * itemsPerPage + 1;
            const to = Math.min(currentPage * itemsPerPage, totalItems);
            return t("common.pagination.showingItems", { from, to, total: totalItems }) || `Showing ${from}-${to} of ${totalItems} items`;
        }
        return t("common.pagination.pageOf", { current: currentPage, total: totalPages }) || `Page ${currentPage} of ${totalPages}`;
    };

    if (totalPages <= 1 && (!showInfo || !totalItems)) {
        return null;
    }

    if (totalPages <= 1) {
        return showInfo && totalItems ? (
            <div className={cn("text-center text-sm text-muted-foreground", className)}>
                {itemsPerPage && totalItems > itemsPerPage
                    ? t("common.pagination.totalItems", { total: totalItems }) || `${totalItems} items`
                    : `${totalItems} ${totalItems === 1 ? "item" : "items"}`}
            </div>
        ) : null;
    }

    return (
        <div className={cn("flex flex-col items-center gap-3", className)}>
            <div className="flex items-center gap-1">
                {showFirstLast && currentPage > 1 && (
                    <Button variant="outline" size={getButtonSize()} onClick={() => handlePageChange(1)} className="flex items-center gap-1">
                        {t("common.pagination.first") || "First"}
                    </Button>
                )}

                {showPrevNext && (
                    <Button
                        variant="outline"
                        size={getButtonSize()}
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="flex items-center gap-1"
                    >
                        <ChevronLeft className={cn("h-4 w-4", size === "sm" && "h-3 w-3", size === "lg" && "h-5 w-5")} />
                    </Button>
                )}

                {showNumbers && (
                    <div className="flex items-center gap-1">
                        {generatePageNumbers().map((page, index) => (
                            <React.Fragment key={`page-${index}`}>
                                {page === "..." ? (
                                    <div className={cn("flex items-center justify-center", getSizeClasses())}>
                                        <MoreHorizontal className="h-4 w-4" />
                                    </div>
                                ) : (
                                    <Button
                                        variant={currentPage === page ? "default" : "outline"}
                                        size={getButtonSize()}
                                        onClick={() => handlePageChange(page as number)}
                                        className={getSizeClasses()}
                                    >
                                        {page}
                                    </Button>
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                )}

                {showPrevNext && (
                    <Button
                        variant="outline"
                        size={getButtonSize()}
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="flex items-center gap-1"
                    >
                        <ChevronRight className={cn("h-4 w-4", size === "sm" && "h-3 w-3", size === "lg" && "h-5 w-5")} />
                    </Button>
                )}

                {showFirstLast && currentPage < totalPages && (
                    <Button variant="outline" size={getButtonSize()} onClick={() => handlePageChange(totalPages)} className="flex items-center gap-1">
                        {t("common.pagination.last") || "Last"}
                    </Button>
                )}
            </div>

        </div>
    );
};

export default SmartPagination;
