import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProductGinsengCardSkeleton() {
    return (
        <Card className="overflow-hidden hover:shadow-lg transition-shadow">
            <CardContent className="p-0">
                <Skeleton className="aspect-square w-full rounded-none" />

                <div className="p-3 space-y-3">
                    <Skeleton className="h-4 w-3/4" />

                    <div className="space-y-2 pt-2">
                        <Skeleton className="h-5 w-2/3" />
                    </div>

                    <div className="pt-2 space-y-2">
                        <Skeleton className="h-9 w-full" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
