import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { rankTreeApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Plus, Minus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { formatPrice } from '@/utils/utils';
import { useTranslation } from 'react-i18next';

function hexToRgba(hex: string, alpha = 0.2) {
    try {
        const h = hex.replace('#', '');
        const bigint = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch (e) {
        return `rgba(229,231,235, ${alpha})`;
    }
}

export default function RankTreePage() {
    const { t } = useTranslation();
    const { data, isLoading, isError } = useQuery({ queryKey: ['rank-tree'], queryFn: () => rankTreeApi.getTree() });

    const [openRanks, setOpenRanks] = useState<Record<number, boolean>>({});

    const tree: any[] = data?.data || [];

    const sorted = [...tree].sort((a: any, b: any) => b.rank.level - a.rank.level);

    const maxLevel = sorted.length ? Math.max(...sorted.map((g: any) => g.rank.level)) : 0;

    const toggleRank = (rankId: number) => setOpenRanks(s => ({ ...s, [rankId]: !s[rankId] }));

    const content = isLoading ? (
        <div className="py-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
    ) : isError ? (
        <div className="py-8 text-center text-destructive">{t('admin.rankTree.loadError')}</div>
    ) : (
        <div className="flex flex-col space-y-2">
            {sorted.map((group: any) => {
                const indent = (maxLevel - group.rank.level) * 18;
                const open = !!openRanks[group.rank.id];
                return (
                    <div key={group.rank.id} style={{ marginLeft: indent }}>
                        <div className="flex items-center justify-between rounded-full px-4 py-2 shadow-sm transition hover:shadow-md cursor-pointer" style={{ backgroundColor: hexToRgba(group.rank.color || '#E5E7EB', 0.18) }} onClick={() => toggleRank(group.rank.id)}>
                            <div className="flex items-center gap-3">
                                <div className="text-sm font-semibold">Bậc {group.rank.level}:</div>
                                <div className="text-sm">{group.rank.name}</div>
                                <div className="text-sm text-muted-foreground">• {group.rank.users_count} người</div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="text-sm font-medium">{formatPrice(group.rank.total_revenue || 0)}</div>
                                <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); toggleRank(group.rank.id); }}>
                                    {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                </Button>
                            </div>
                        </div>

                        {open && (
                            <div className="mt-2 flex flex-col space-y-2">
                                {group.users && group.users.length > 0 ? (
                                    group.users.map((u: any) => (
                                        <PillRow key={u.id} user={u} rank={group.rank} />
                                    ))
                                ) : (
                                    <div className="flex items-center justify-between rounded-full px-4 py-2 shadow-sm" style={{ backgroundColor: hexToRgba(group.rank.color || '#E5E7EB', 0.12) }}>
                                        <div className="text-sm text-muted-foreground">{t('admin.rankTree.noPeople')}</div>
                                        <div className="text-sm font-medium">{formatPrice(group.rank.total_revenue || 0)}</div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">{t('admin.rankTree.title')}</h1>
                <p className="text-sm text-muted-foreground">{t('admin.rankTree.description')}</p>
            </div>
            {content}
        </div>
    );
}

function PillRow({ user, rank, level = 0 }: { user: any; rank: any; level?: number }) {
    const [open, setOpen] = useState(false);
    const { t } = useTranslation();
    const [openDialog, setOpenDialog] = useState(false);
    const queryClient = useQueryClient();
    const bg = rank?.color || '#E5E7EB';

    const style = { backgroundColor: hexToRgba(bg, 0.18) } as React.CSSProperties;

    const indent = level * 18;

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [accumulated, setAccumulated] = useState<any[]>([]);
    const [isDownlineLoading, setIsDownlineLoading] = useState(false);
    const [isDownlineError, setIsDownlineError] = useState(false);
    const [lastFetchedLength, setLastFetchedLength] = useState<number | null>(null);
    const [hasFetched, setHasFetched] = useState(false);

    const localChildren: any[] = (user as any).children ?? (user as any).direct_referrals ?? [];

    const fetchPage = async (p: number) => {
        setIsDownlineLoading(true);
        setIsDownlineError(false);
        try {
            const res = await rankTreeApi.getUserDownline(user.id, { page: p, limit: pageSize });
            const arr: any[] = (res as any)?.data?.downline_tree ?? [];
            setLastFetchedLength(arr.length);
            return arr;
        } catch (e) {
            setIsDownlineError(true);
            return [];
        } finally {
            setIsDownlineLoading(false);
        }
    };

    React.useEffect(() => {
        if ((open || openDialog) && !hasFetched) {
            (async () => {
                const arr = await fetchPage(1);
                if (arr && arr.length > 0) setAccumulated(arr);
                else setAccumulated(localChildren);
                setPage(1);
                setHasFetched(true);
            })();
        }
    }, [open, openDialog]);

    const children: any[] = accumulated;

    const loadMore = async () => {
        const next = page + 1;
        const arr = await fetchPage(next);
        if (arr && arr.length > 0) {
            setAccumulated(prev => [...prev, ...arr]);
            setPage(next);
        }
    };

    return (
        <div style={{ marginLeft: indent }}>
            <div className="flex items-center justify-between rounded-full px-4 py-2 shadow-sm transition hover:shadow-md cursor-pointer" style={style}>
                <div className="flex items-center gap-3">
                    <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                        <DialogTrigger asChild>
                            <button className="flex items-center gap-3 focus:outline-none">
                                <div className="text-sm font-semibold">{t('admin.rankTree.rankLabel', { level: rank.level })}</div>
                                <div className="text-sm">{user.full_name} </div>
                            </button>
                        </DialogTrigger>

                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{user.full_name}</DialogTitle>
                            </DialogHeader>
                            <div className="mt-4 space-y-2">
                                {isDownlineLoading ? (
                                    <div className="text-sm text-muted-foreground">{t('admin.rankTree.loading')}</div>
                                ) : isDownlineError ? (
                                    <div className="text-sm text-destructive">{t('admin.rankTree.loadError')}</div>
                                ) : children && children.length > 0 ? (
                                    <>
                                        {children.map((d: any) => (
                                            <div key={d.id} className="flex items-center justify-between rounded px-4 py-2 bg-muted">
                                                <div className="text-sm font-medium">{d.full_name}</div>
                                                <div className="text-sm font-medium">{formatPrice(d.total_revenue || 0)}</div>
                                            </div>
                                        ))}

                                        {!isDownlineLoading && lastFetchedLength === pageSize && (
                                            <div className="pt-2">
                                                <Button size="sm" onClick={loadMore}>{t('admin.rankTree.loadMore')}</Button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="text-sm text-muted-foreground">{t('admin.rankTree.noPeople')}</div>
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-sm font-medium">{formatPrice(user.total_revenue || 0)}</div>
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setOpen((s) => !s); }}>
                        {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            {open && (
                <div className="mt-2 space-y-2">
                    {isDownlineLoading ? (
                        <div className="text-sm text-muted-foreground">Đang tải...</div>
                    ) : isDownlineError ? (
                        <div className="text-sm text-destructive">Lỗi khi tải dữ liệu</div>
                    ) : children && children.length > 0 ? (
                        children.map((d: any) => (
                            <PillRow key={d.id} user={d} rank={d.rank ?? rank} level={level + 1} />
                        ))
                    ) : (
                        <div className="text-sm text-muted-foreground">Không có người</div>
                    )}
                </div>
            )}
        </div>
    );
}
