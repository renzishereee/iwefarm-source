import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { CalendarIcon, TrendingUp, TrendingDown } from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Legend
} from 'recharts';

interface RevenueData {
    year: number;
    month: number;
    day: number;
    revenue: number;
}

interface ChartData {
    name: string;
    revenue: number;
    date?: string;
}

const RevenueChart = () => {
    const { t } = useTranslation();
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
    const [chartType, setChartType] = useState<'monthly' | 'yearly'>('monthly');

    const { data: revenueData, isLoading, refetch } = useQuery<RevenueData[], Error>({
        queryKey: ['revenueChart', selectedYear, selectedMonth, chartType],
        queryFn: async () => {
            const response = await dashboardApi.getRevenueChart({
                year: selectedYear,
                month: chartType === 'monthly' ? selectedMonth : undefined,
                type: chartType
            });
            return response?.data || [];
        }
    });

    const processMonthlyData = (data: RevenueData[]): ChartData[] => {
        return data.map((item) => ({
            name: `${item.day}/${item.month}`,
            revenue: item.revenue,
            date: `${item.year}-${item.month.toString().padStart(2, '0')}-${item.day.toString().padStart(2, '0')}`
        }));
    };

    const processYearlyData = (data: RevenueData[]): ChartData[] => {
        const monthlyRevenue: { [key: number]: number } = {};

        data.forEach(item => {
            if (!monthlyRevenue[item.month]) {
                monthlyRevenue[item.month] = 0;
            }
            monthlyRevenue[item.month] += item.revenue;
        });

        const months = [
            t('dashboard.chart.months.january'), t('dashboard.chart.months.february'), t('dashboard.chart.months.march'),
            t('dashboard.chart.months.april'), t('dashboard.chart.months.may'), t('dashboard.chart.months.june'),
            t('dashboard.chart.months.july'), t('dashboard.chart.months.august'), t('dashboard.chart.months.september'),
            t('dashboard.chart.months.october'), t('dashboard.chart.months.november'), t('dashboard.chart.months.december')
        ];

        return months.map((monthName, index) => ({
            name: monthName,
            revenue: monthlyRevenue[index + 1] || 0,
            date: `${selectedYear}-${(index + 1).toString().padStart(2, '0')}`
        }));
    };

    const chartData = React.useMemo(() => {
        if (!revenueData || revenueData.length === 0) return [];

        return chartType === 'monthly'
            ? processMonthlyData(revenueData)
            : processYearlyData(revenueData);
    }, [revenueData, chartType]);

    const statistics = React.useMemo(() => {
        if (!chartData || chartData.length === 0) {
            return {
                total: 0,
                average: 0,
                highest: 0,
                lowest: 0,
                trend: 0
            };
        }

        const revenues = chartData.map(item => item.revenue);
        const total = revenues.reduce((sum, revenue) => sum + revenue, 0);
        const average = total / revenues.length;
        const highest = Math.max(...revenues);
        const lowest = Math.min(...revenues);

        const halfPoint = Math.floor(revenues.length / 2);
        const firstHalf = revenues.slice(0, halfPoint);
        const secondHalf = revenues.slice(halfPoint);
        const firstHalfAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
        const secondHalfAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
        const trend = ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100;

        return { total, average, highest, lowest, trend };
    }, [chartData]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    };

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-background p-3 rounded-lg shadow-lg border">
                    <p className="font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">
                        {t('dashboard.chart.tooltip.revenue')}: <span className="font-medium text-primary">{formatCurrency(payload[0].value)}</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    const yearOptions = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
    const monthOptions = [
        { value: 1, label: t('dashboard.chart.months.january') }, { value: 2, label: t('dashboard.chart.months.february') }, { value: 3, label: t('dashboard.chart.months.march') },
        { value: 4, label: t('dashboard.chart.months.april') }, { value: 5, label: t('dashboard.chart.months.may') }, { value: 6, label: t('dashboard.chart.months.june') },
        { value: 7, label: t('dashboard.chart.months.july') }, { value: 8, label: t('dashboard.chart.months.august') }, { value: 9, label: t('dashboard.chart.months.september') },
        { value: 10, label: t('dashboard.chart.months.october') }, { value: 11, label: t('dashboard.chart.months.november') }, { value: 12, label: t('dashboard.chart.months.december') }
    ];

    return (
        <Card className="card-nature">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        {t('dashboard.chart.title')}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                            <SelectTrigger className="w-[120px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {yearOptions.map(year => (
                                    <SelectItem key={year} value={year.toString()}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {chartType === 'monthly' && (
                            <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                                <SelectTrigger className="w-[120px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {monthOptions.map(month => (
                                        <SelectItem key={month.value} value={month.value.toString()}>
                                            {month.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}

                        <Button variant="outline" size="sm" onClick={() => refetch()}>
                            {t('dashboard.chart.refresh')}
                        </Button>
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                <Tabs value={chartType} onValueChange={(value) => setChartType(value as 'monthly' | 'yearly')}>
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="monthly">{t('dashboard.chart.tabs.dailyInMonth')}</TabsTrigger>
                        <TabsTrigger value="yearly">{t('dashboard.chart.tabs.monthlyInYear')}</TabsTrigger>
                    </TabsList>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-6">
                        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 p-5 rounded-xl border border-blue-200 dark:border-blue-800 shadow-sm hover:shadow-md transition-shadow">
                            <p className="text-xs font-semibold text-blue-600 dark:text-blue-300 uppercase tracking-wide">{t('dashboard.chart.stats.totalRevenue')}</p>
                            <p className="text-2xl font-bold text-blue-700 dark:text-blue-200 mt-2">{formatCurrency(statistics.total)}</p>
                        </div>
                        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 p-5 rounded-xl border border-green-200 dark:border-green-800 shadow-sm hover:shadow-md transition-shadow">
                            <p className="text-xs font-semibold text-green-600 dark:text-green-300 uppercase tracking-wide">{t('dashboard.chart.stats.average')}</p>
                            <p className="text-2xl font-bold text-green-700 dark:text-green-200 mt-2">{formatCurrency(statistics.average)}</p>
                        </div>
                        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 p-5 rounded-xl border border-purple-200 dark:border-purple-800 shadow-sm hover:shadow-md transition-shadow">
                            <p className="text-xs font-semibold text-purple-600 dark:text-purple-300 uppercase tracking-wide">{t('dashboard.chart.stats.highest')}</p>
                            <p className="text-2xl font-bold text-purple-700 dark:text-purple-200 mt-2">{formatCurrency(statistics.highest)}</p>
                        </div>
                    </div>

                    <TabsContent value="monthly" className="space-y-4">
                        <div>
                            <h3 className="text-lg font-semibold mb-4">
                                {t('dashboard.chart.dailyRevenueTitle', { month: selectedMonth, year: selectedYear })}
                            </h3>
                            {isLoading ? (
                                <div className="h-80 flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height={400}>
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis
                                            dataKey="name"
                                            tick={{ fontSize: 12 }}
                                            angle={-45}
                                            textAnchor="end"
                                            height={70}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 12 }}
                                            tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Line
                                            type="monotone"
                                            dataKey="revenue"
                                            stroke="#8884d8"
                                            strokeWidth={2}
                                            dot={{ fill: '#8884d8', strokeWidth: 2, r: 4 }}
                                            activeDot={{ r: 6, stroke: '#8884d8', strokeWidth: 2 }}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="yearly" className="space-y-4">
                        <div>
                            <h3 className="text-lg font-semibold mb-4">
                                {t('dashboard.chart.monthlyRevenueTitle', { year: selectedYear })}
                            </h3>
                            {isLoading ? (
                                <div className="h-80 flex items-center justify-center">
                                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height={400}>
                                    <BarChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis
                                            dataKey="name"
                                            tick={{ fontSize: 12 }}
                                            angle={-45}
                                            textAnchor="end"
                                            height={70}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 12 }}
                                            tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Bar
                                            dataKey="revenue"
                                            fill="#8884d8"
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
};

export default RevenueChart;
