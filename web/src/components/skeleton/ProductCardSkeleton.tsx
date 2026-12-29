import React from "react";
import { Skeleton } from "../ui/skeleton";

const ProductCardSkeleton = (i) => {
    return (
        <div key={i} className="h-full flex flex-col">
            <div className="aspect-square relative overflow-hidden rounded-t-lg">
                <Skeleton className="w-full h-full bg-gradient-to-r from-muted/80 to-muted/60" />
            </div>
            <div className="flex-1 flex flex-col">
                <div className="p-3">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <div className="flex items-center justify-between mb-2">
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-10 w-full mt-4" />
                </div>
            </div>
        </div>
    );
};

export default ProductCardSkeleton;
