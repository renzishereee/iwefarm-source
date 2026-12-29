import { Badge } from '@/components/ui/badge';
import { CalendarDays, Images, Leaf, UserRound } from 'lucide-react';

export interface PlantCareHistoryItem {
    id: number | string;
    scope?: 'bed' | 'product' | string;
    title?: string;
    description?: string | null;
    care_date?: string | null;
    status?: string | null;
    note?: string | null;
    images?: string[] | null;
    creator_name?: string | null;
}

interface PlantCareHistoryListProps {
    histories?: PlantCareHistoryItem[] | null;
    compact?: boolean;
    limit?: number;
    emptyText?: string;
}

const formatCareDate = (value?: string | null) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    });
};

const getScopeLabel = (scope?: string) => (scope === 'product' ? 'Riêng cây' : 'Chung luống');

export const PlantCareHistoryList = ({
    histories,
    compact = false,
    limit,
    emptyText = 'Chưa có lịch sử chăm sóc',
}: PlantCareHistoryListProps) => {
    const items = Array.isArray(histories) ? histories.slice(0, limit || histories.length) : [];

    if (!items.length) {
        return (
            <div className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                {emptyText}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {items.map((item) => {
                const images = Array.isArray(item.images) ? item.images.filter(Boolean) : [];
                const careDate = formatCareDate(item.care_date);

                return (
                    <div key={item.id} className="rounded-md border bg-muted/20 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Leaf className="h-4 w-4 text-green-600" />
                                    <h4 className="font-medium leading-snug">{item.title || 'Cập nhật chăm sóc'}</h4>
                                    <Badge variant={item.scope === 'product' ? 'default' : 'secondary'} className="text-[11px]">
                                        {getScopeLabel(item.scope)}
                                    </Badge>
                                    {item.status && <Badge variant="outline" className="text-[11px]">{item.status}</Badge>}
                                </div>
                                {!compact && item.description && (
                                    <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{item.description}</p>
                                )}
                                {!compact && item.note && (
                                    <p className="mt-2 whitespace-pre-line text-xs text-muted-foreground">Ghi chú: {item.note}</p>
                                )}
                            </div>
                            <div className="flex flex-col items-end gap-1 text-xs text-muted-foreground">
                                {careDate && (
                                    <span className="flex items-center gap-1">
                                        <CalendarDays className="h-3.5 w-3.5" />
                                        {careDate}
                                    </span>
                                )}
                                {item.creator_name && (
                                    <span className="flex items-center gap-1">
                                        <UserRound className="h-3.5 w-3.5" />
                                        {item.creator_name}
                                    </span>
                                )}
                            </div>
                        </div>
                        {!compact && images.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                                {images.slice(0, 4).map((image, index) => (
                                    <img
                                        key={`${item.id}-image-${index}`}
                                        src={image}
                                        alt={`${item.title || 'Lịch sử chăm sóc'} ${index + 1}`}
                                        className="h-16 w-16 rounded border object-cover"
                                    />
                                ))}
                                {images.length > 4 && (
                                    <div className="flex h-16 w-16 items-center justify-center rounded border bg-background text-xs text-muted-foreground">
                                        <Images className="mr-1 h-3.5 w-3.5" />+{images.length - 4}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default PlantCareHistoryList;
