import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useCallback } from "react";
import { Card, CardContent } from "./card";

interface InfiniteScrollListProps<T> {
    queryKey: (string | number | boolean | null | undefined)[];
    queryFn: ({ pageParam }: { pageParam: number }) => Promise<{
        data: T[];
        pagination: {
            currentPage: number;
            totalPages: number;
        };
    }>;

    renderItem: (item: T, index: number) => React.ReactNode;
    getItemKey: (item: T, index: number) => string | number;

    gridClassName?: string;
    loadThreshold?: number;

    loadingComponent?: React.ReactNode;
    loadingMoreComponent?: React.ReactNode;
    emptyStateComponent?: React.ReactNode;

    staleTime?: number;
    enabled?: boolean;
}

export default function InfiniteScrollList<T>({
    queryKey,
    queryFn,
    renderItem,
    getItemKey,
    gridClassName = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8",
    loadThreshold = 2000,
    loadingComponent,
    loadingMoreComponent,
    emptyStateComponent,
    staleTime = 5 * 60 * 1000,
    enabled = true,
}: InfiniteScrollListProps<T>) {
    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } = useInfiniteQuery({
        queryKey,
        queryFn: async ({ pageParam = 1 }) => {
            const response = await queryFn({ pageParam: pageParam as number });
            return response;
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage) => {
            const { pagination } = lastPage;
            return pagination.currentPage < pagination.totalPages ? pagination.currentPage + 1 : undefined;
        },
        staleTime,
        enabled,
    });

    const items: T[] = data?.pages?.flatMap((page) => page.data) || [];

    const handleScroll = useCallback(() => {
        if (
            window.innerHeight + document.documentElement.scrollTop >= document.documentElement.offsetHeight - loadThreshold &&
            hasNextPage &&
            !isFetchingNextPage
        ) {
            fetchNextPage();
        }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage, loadThreshold]);

    useEffect(() => {
        if (enabled) {
            window.addEventListener("scroll", handleScroll);
            return () => window.removeEventListener("scroll", handleScroll);
        }
    }, [handleScroll, enabled]);

    if (isError) {
        return (
            <Card className="text-center py-16">
                <CardContent>
                    <div className="text-red-500 mb-4">
                        <svg className="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                            />
                        </svg>
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Có lỗi xảy ra</h3>
                    <p className="text-muted-foreground">{error?.message || "Không thể tải dữ liệu"}</p>
                </CardContent>
            </Card>
        );
    }

    if (isLoading) {
        return (
            loadingComponent || (
                <div className="flex justify-center py-16">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            )
        );
    }

    if (items.length === 0) {
        return (
            emptyStateComponent || (
                <Card className="text-center py-16">
                    <CardContent>
                        <div className="text-muted-foreground mb-4">
                            <svg className="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                            </svg>
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Không tìm thấy dữ liệu</h3>
                        <p className="text-muted-foreground">Hiện tại chưa có dữ liệu để hiển thị</p>
                    </CardContent>
                </Card>
            )
        );
    }

    return (
        <>
            <div className={gridClassName}>
                {items.map((item, index) => (
                    <div key={getItemKey(item, index)}>{renderItem(item, index)}</div>
                ))}
            </div>

            {isFetchingNextPage &&
                (loadingMoreComponent || (
                    <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ))}
        </>
    );
}
