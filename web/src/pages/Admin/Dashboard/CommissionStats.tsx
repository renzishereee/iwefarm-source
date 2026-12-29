import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { commissionApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    Users,
    DollarSign,
    TrendingUp,
    Calendar,
    BarChart3
} from 'lucide-react';

type CommissionStats = {
    total_transactions: number;
    total_amount: number;
    avg_amount: number;
};

const CommissionStats = () => {
    const { user } = useAuth();
    const { t } = useTranslation();

    const { data: commissionStats, isLoading } = useQuery({
        queryKey: ['commission-dashboard-stats'],
        queryFn: async () => {
            return await commissionApi.getCommissionDashboard({});
        },
        enabled: user?.role === 'admin',
    });

    const commissionStatsData = React.useMemo(() => {
        const stats = commissionStats?.data?.overview;
        const topReceivers = commissionStats?.data?.top_receivers || [];
        const topGenerators = commissionStats?.data?.top_generators || [];

        return {
            totalTransactions: stats?.total_transactions,
            totalAmount: stats?.total_amount,
            avgAmount: stats?.avg_amount,
            topReceiversCount: topReceivers.length,
            topGeneratorsCount: topGenerators.length,
        };
    }, [commissionStats]);

    const formatCurrency = (amount: number | string | null | undefined) => {
        let validAmount = 0;
        if (typeof amount === 'number') {
            validAmount = !isNaN(amount) ? amount : 0;
        } else if (typeof amount === 'string') {
            validAmount = !isNaN(parseFloat(amount)) ? parseFloat(amount) : 0;
        }

        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(validAmount);
    };

    const formatNumber = (num: number | string | null | undefined) => {
        let validNum = 0;
        if (typeof num === 'number') {
            validNum = !isNaN(num) ? num : 0;
        } else if (typeof num === 'string') {
            validNum = !isNaN(parseFloat(num)) ? Math.floor(parseFloat(num)) : 0;
        }
        return validNum.toLocaleString('vi-VN');
    };

    const StatCard = ({
        title,
        value,
        icon: Icon,
        description,
        trend,
        color = "text-muted-foreground"
    }: {
        title: string;
        value: string | number;
        icon: any;
        description?: string;
        trend?: string;
        color?: string;
    }) => (
        <Card className="card-nature hover:shadow-nature-lg transition-smooth">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className={`h-5 w-5 ${color}`} />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                {description && (
                    <p className="text-xs text-muted-foreground mt-1">{description}</p>
                )}
                {trend && (
                    <div className="flex items-center mt-2">
                        <TrendingUp className="h-3 w-3 text-success mr-1" />
                        <span className="text-xs text-success">{trend}</span>
                    </div>
                )}
            </CardContent>
        </Card>
    );

    if (user?.role !== 'admin') {
        return null;
    }

    if (isLoading) {
        return (
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <DollarSign className="h-6 w-6 text-green-600" />
                    <h2 className="text-2xl font-bold">{t('dashboard.commission.title')}</h2>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader>
                                <div className="h-4 bg-muted rounded w-3/4"></div>
                            </CardHeader>
                            <CardContent>
                                <div className="h-8 bg-muted rounded w-1/2 mb-2"></div>
                                <div className="h-3 bg-muted rounded w-full"></div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2">
                <DollarSign className="h-6 w-6 text-green-600" />
                <h2 className="text-2xl font-bold">Thống kê hoa hồng</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    title={t('dashboard.commission.totalCommission')}
                    value={formatCurrency(commissionStatsData.totalAmount)}
                    icon={DollarSign}
                    description={t('dashboard.commission.totalCommissionDesc')}
                    color="text-green-600"
                />

                <StatCard
                    title={t('dashboard.commission.totalTransactions')}
                    value={formatNumber(commissionStatsData.totalTransactions)}
                    icon={BarChart3}
                    description={t('dashboard.commission.totalTransactionsDesc')}
                    color="text-blue-600"
                />

                <StatCard
                    title={t('dashboard.commission.avgCommission')}
                    value={formatCurrency(commissionStatsData.avgAmount)}
                    icon={TrendingUp}
                    description={t('dashboard.commission.perTransaction')}
                    color="text-purple-600"
                />

                <StatCard
                    title={t('dashboard.commission.topReceivers')}
                    value={formatNumber(commissionStatsData.topReceiversCount)}
                    icon={Users}
                    description={t('dashboard.commission.topReceiversDesc')}
                    color="text-orange-600"
                />
            </div>

            <div className="grid gap-6 md:grid-cols-2">

            </div>

            <Card className="card-nature">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-purple-600" />
                        {t('dashboard.commission.summaryTitle')}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                        <div className="text-center p-4 bg-green-50 rounded-lg">
                            <div className="text-2xl font-bold text-green-600">
                                {commissionStatsData.totalTransactions > 0
                                    ? formatCurrency(commissionStatsData.totalAmount / commissionStatsData.totalTransactions)
                                    : '0 VND'
                                }
                            </div>
                            <p className="text-sm text-muted-foreground">{t('dashboard.commission.avgCommissionPerTransaction')}</p>
                        </div>
                        <div className="text-center p-4 bg-blue-50 rounded-lg">
                            <div className="text-2xl font-bold text-blue-600">
                                {formatNumber(commissionStatsData.topReceiversCount)}
                            </div>
                            <p className="text-sm text-muted-foreground">{t('dashboard.commission.commissionReceivers')}</p>
                        </div>
                        <div className="text-center p-4 bg-purple-50 rounded-lg">
                            <div className="text-2xl font-bold text-purple-600">
                                {formatNumber(commissionStatsData.topGeneratorsCount)}
                            </div>
                            <p className="text-sm text-muted-foreground">{t('dashboard.commission.commissionGenerators')}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default CommissionStats;