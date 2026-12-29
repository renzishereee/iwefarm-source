import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { dashboardApi } from '@/lib/api';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePickerWithRange } from '@/components/ui/date-range-picker';
import RevenueChart from './RevenueChart';
import CommissionStats from './CommissionStats';
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TreePine,
  MapPin,
  Star,
  CheckCircle,
  Calendar,
  Activity,
  Filter
} from 'lucide-react';
import { DateRange } from 'react-day-picker';

const DashboardOverview = () => {
  const { user } = useAuth();
  const isProvider = user?.role === 'provider';
  const isManager = user?.role === 'manager';
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(currentYear, 0, 1),
    to: new Date(currentYear, 11, 31)
  });
  const [periodType, setPeriodType] = useState<string>('month');
  const [showFilters, setShowFilters] = useState(false);

  const { data: overviewData, isLoading } = useQuery<any, Error>({
    queryKey: ['dashboardOverview', user?.role, dateRange, periodType],
    queryFn: async () => {
      const params: any = {
        periodType: periodType
      };

      if (dateRange?.from) {
        params.startDate = dateRange.from.toISOString().split('T')[0];
      }
      if (dateRange?.to) {
        params.endDate = dateRange.to.toISOString().split('T')[0];
      }

      const res: any = await dashboardApi.getOverview(params);
      return res?.data || res;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
  });



  const stats = React.useMemo(() => {
    if (!overviewData) {
      return {
        totalUsers: 0,
        totalProducts: 0,
        activeProducts: 0,
        totalOrders: 0,
        totalRevenue: 0,
        totalGardens: 0,
        totalSoldProduct: 0,
        totalSoldGinseng: 0,
        usersThisWeek: 0,
        productsThisWeek: 0,
        ordersThisWeek: 0,
      };
    }

    const data = overviewData as any;
    return {
      totalUsers: data.totalUsers || 0,
      totalProducts: data.totalProducts || 0,
      activeProducts: data.activeProducts || 0,
      totalOrders: data.totalOrders || 0,
      totalRevenue: data.totalRevenue || 0,
      totalGardens: data.totalGardens || 0,
      totalSoldProduct: data.totalSoldProduct || 0,
      totalSoldGinseng: data.totalSoldGinseng || 0,
      usersThisWeek: data.usersThisWeek || 0,
      productsThisWeek: data.productsThisWeek || 0,
      ordersThisWeek: data.ordersThisWeek || 0,
    };
  }, [overviewData]);



  const formatCurrency = (amount: number | null | undefined) => {
    const numericAmount = Number(amount);
    const validAmount = Number.isFinite(numericAmount) ? numericAmount : 0;

    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(validAmount);
  };

  const formatDateRange = () => {
    if (!dateRange?.from || !dateRange?.to) return 'Chưa chọn';

    const fromDate = dateRange.from.toLocaleDateString('vi-VN');
    const toDate = dateRange.to.toLocaleDateString('vi-VN');

    return `${fromDate} - ${toDate}`;
  };

  const StatCard = ({
    title,
    value,
    icon: Icon,
    description,
    trend
  }: {
    title: string;
    value: string | number;
    icon: any;
    description?: string;
    trend?: string;
  }) => (
    <Card className="card-nature hover:shadow-nature-lg transition-smooth">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-5 w-5 text-muted-foreground" />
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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{t('dashboard.title', 'Dashboard')}</h1>
          <p className="text-muted-foreground">
            {t('dashboard.welcome', 'Welcome back')}, {user?.full_name}
          </p>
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

  if (isProvider) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{t('dashboard.overview.providerTitle')}</h1>
          <p className="text-muted-foreground">
            {t('dashboard.welcome', 'Welcome back')}, {user?.full_name}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Link to="/dashboard/my-products">
            <StatCard title={t('dashboard.overview.gardenProducts')} value={stats.totalProducts.toLocaleString('vi-VN')} icon={Package} description={t('dashboard.overview.pendingProductsCount', { count: (overviewData as any)?.pendingProducts || 0 })} />
          </Link>
          <StatCard title={t('dashboard.overview.processedProducts')} value={((overviewData as any)?.totalProcessedProducts || 0).toLocaleString('vi-VN')} icon={Package} description={t('dashboard.overview.providerProductsDesc')} />
          <Link to="/dashboard/my-gardens">
            <StatCard title={t('dashboard.overview.myGardensTitle')} value={stats.totalGardens.toLocaleString('vi-VN')} icon={MapPin} description={t('dashboard.overview.bedsManagedCount', { count: (overviewData as any)?.totalBeds || 0 })} />
          </Link>
          <Link to="/dashboard/orders">
            <StatCard title={t('dashboard.overview.relatedOrders')} value={stats.totalOrders.toLocaleString('vi-VN')} icon={ShoppingCart} description={t('dashboard.overview.relatedOrdersDesc')} />
          </Link>
          <StatCard title={t('dashboard.overview.revenueTitle')} value={formatCurrency(stats.totalRevenue)} icon={DollarSign} description={t('dashboard.overview.paidOrdersRevenueDesc')} />
        </div>
      </div>
    );
  }

  if (isManager) {
    const customers = (overviewData as any)?.customers || [];
    const customerTree = (overviewData as any)?.customerTree || [];
    const renderTree = (nodes: any[], level = 0): React.ReactNode =>
      nodes.map((customer: any) => (
        <div key={customer.id}>
          <div className="flex items-center justify-between rounded-lg border px-3 py-2" style={{ marginLeft: level * 16 }}>
            <span className="font-medium">{customer.full_name || t('dashboard.overview.customerNumberFallback', { id: customer.id })}</span>
            <Badge variant="outline">F{customer.level}</Badge>
          </div>
          {customer.children?.length > 0 && renderTree(customer.children, level + 1)}
        </div>
      ));

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{t('dashboard.overview.managerTitle')}</h1>
          <p className="text-muted-foreground">{t('dashboard.welcome', 'Welcome back')}, {user?.full_name}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard title={t('dashboard.overview.customersInSystem')} value={((overviewData as any)?.totalCustomers || 0).toLocaleString('vi-VN')} icon={Users} description={t('dashboard.overview.directReferralsCount', { count: (overviewData as any)?.directCustomers || 0 })} />
          <StatCard title={t('dashboard.overview.totalOrdersTitle')} value={stats.totalOrders.toLocaleString('vi-VN')} icon={ShoppingCart} description={t('dashboard.overview.allDownlineOrdersDesc')} />
          <StatCard title={t('dashboard.overview.totalRevenueTitle')} value={formatCurrency(stats.totalRevenue)} icon={DollarSign} description={t('dashboard.overview.paidOrdersRevenueDesc')} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>{t('dashboard.overview.customerTreeTitle')}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {customerTree.length ? renderTree(customerTree) : <p className="text-sm text-muted-foreground">{t('dashboard.overview.noCustomersYet')}</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{t('dashboard.overview.agentCustomerListTitle')}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {customers.length ? customers.map((customer: any) => (
                <div key={customer.id} className="flex items-center justify-between rounded-lg border px-3 py-2">
                  <div>
                    <p className="font-medium">{customer.full_name || t('dashboard.overview.customerNumberFallback', { id: customer.id })}</p>
                  </div>
                  <Badge variant="outline">F{customer.level}</Badge>
                </div>
              )) : <p className="text-sm text-muted-foreground">{t('dashboard.overview.noCustomersYet')}</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('dashboard.title', 'Dashboard')}</h1>
          <p className="text-muted-foreground">
            {t('dashboard.welcome', 'Welcome back')}, {user?.full_name}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            {t('dashboard.overview.filtersButton')}
          </Button>
          <Badge variant="outline" className="bg-gradient-primary text-primary-foreground border-0">
            <Star className="h-3 w-3 mr-1" />
            {user?.role === 'admin' ? t('dashboard.roles.admin', 'Admin') : t('dashboard.roles.provider', 'Provider')}
          </Badge>
        </div>
      </div>

      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t('dashboard.overview.statsFiltersTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">{t('dashboard.overview.dateRangeLabel')}</label>
                <DatePickerWithRange
                  date={dateRange}
                  onDateChange={setDateRange}
                  placeholder={t('dashboard.overview.dateRangePlaceholder')}
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">{t('dashboard.overview.statTypeLabel')}</label>
                <Select value={periodType} onValueChange={setPeriodType}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('dashboard.overview.statTypePlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day">{t('dashboard.overview.byDay')}</SelectItem>
                    <SelectItem value="week">{t('dashboard.overview.byWeek')}</SelectItem>
                    <SelectItem value="month">{t('dashboard.overview.byMonth')}</SelectItem>
                    <SelectItem value="year">{t('dashboard.overview.byYear')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">{t('dashboard.overview.quickPreset')}</label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const today = new Date();
                      setDateRange({
                        from: new Date(today.getFullYear(), today.getMonth(), 1),
                        to: new Date(today.getFullYear(), today.getMonth() + 1, 0)
                      });
                      setPeriodType('day');
                    }}
                  >
                    {t('dashboard.overview.thisMonth')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const today = new Date();
                      setDateRange({
                        from: new Date(today.getFullYear(), 0, 1),
                        to: new Date(today.getFullYear(), 11, 31)
                      });
                      setPeriodType('month');
                    }}
                  >
                    {t('dashboard.overview.thisYear')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDateRange({
                        from: new Date(currentYear, 0, 1),
                        to: new Date(currentYear, 11, 31)
                      });
                      setPeriodType('month');
                    }}
                  >
                    {t('dashboard.overview.reset')}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

     

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {user?.role === 'admin' && (
          <StatCard
            title={t('dashboard.stats.totalUsers')}
            value={stats.totalUsers.toLocaleString('vi-VN')}
            icon={Users}
            description={t('dashboard.stats.registeredCustomers')}
            trend={stats.usersThisWeek > 0 ? t('dashboard.stats.thisWeek', { count: stats.usersThisWeek }) : undefined}
          />
        )}

        <StatCard
          title={user?.role === 'admin' ? t('dashboard.stats.totalProducts') : t('dashboard.stats.myProducts')}
          value={stats.totalProducts.toLocaleString('vi-VN')}
          icon={Package}
          description={t('dashboard.overview.activeProductsCount', { count: stats.activeProducts })}
          trend={stats.productsThisWeek > 0 ? t('dashboard.stats.thisWeek', { count: stats.productsThisWeek }) : undefined}
        />

        <StatCard
          title={t('dashboard.overview.totalOrdersTitle')}
          value={stats.totalOrders.toLocaleString('vi-VN')}
          icon={ShoppingCart}
          description={t('dashboard.overview.totalOrdersProcessedDesc')}
          trend={stats.ordersThisWeek > 0 ? t('dashboard.stats.thisWeek', { count: stats.ordersThisWeek }) : undefined}
        />

        <StatCard
          title={t('dashboard.overview.revenueTitle')}
          value={formatCurrency(stats.totalRevenue)}
          icon={DollarSign}
          description={t('dashboard.overview.totalRevenueTitle')}
        />

        <StatCard
          title={user?.role === 'admin' ? t('dashboard.stats.totalGardens') : t('dashboard.stats.myGardens')}
          value={stats.totalGardens.toLocaleString('vi-VN')}
          icon={MapPin}
          description={t('dashboard.stats.gardensActive')}
        />

        <StatCard
          title={t('dashboard.overview.soldPlantsTitle')}
          value={stats.totalSoldProduct.toLocaleString('vi-VN')}
          icon={CheckCircle}
          description={t('dashboard.overview.totalSoldPlantsDesc')}
        />

        <StatCard
          title={t('dashboard.overview.soldGinsengProductsTitle')}
          value={stats.totalSoldGinseng.toLocaleString('vi-VN')}
          icon={TreePine}
          description={t('dashboard.overview.soldGinsengProductsDesc')}
        />

        <StatCard
          title={t('dashboard.overview.weeklyActivityTitle')}
          value={stats.usersThisWeek + stats.productsThisWeek + stats.ordersThisWeek}
          icon={Activity}
          description={t('dashboard.overview.weeklyActivityDesc', {
            users: stats.usersThisWeek,
            products: stats.productsThisWeek,
            orders: stats.ordersThisWeek,
          })}
        />
      </div>

      <Card className="card-nature">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-600" />
              {t('dashboard.overview.weeklyStatsCardTitle')}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{stats.usersThisWeek}</div>
              <p className="text-sm text-muted-foreground">{t('dashboard.overview.newUsersLabel')}</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats.productsThisWeek}</div>
              <p className="text-sm text-muted-foreground">{t('dashboard.overview.newProductsLabel')}</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{stats.ordersThisWeek}</div>
              <p className="text-sm text-muted-foreground">{t('dashboard.overview.newOrdersLabel')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <CommissionStats />

      <RevenueChart />

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="card-nature">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              {t('dashboard.recentActivities.title')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {((overviewData as any)?.recentActivities || []).length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4">
                  <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  {t('dashboard.overview.noActivityYet')}
                </div>
              ) : (
                ((overviewData as any)?.recentActivities || []).map((act: any, idx: number) => (
                  <div key={idx} className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${act.type === 'order' ? 'bg-green-100' :
                      act.type === 'product' ? 'bg-blue-100' :
                        'bg-purple-100'
                      }`}>
                      {act.type === 'order' ? (
                        <ShoppingCart className="h-4 w-4 text-green-600" />
                      ) : act.type === 'product' ? (
                        <Package className="h-4 w-4 text-blue-600" />
                      ) : (
                        <Users className="h-4 w-4 text-purple-600" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{act.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(act.time).toLocaleString('vi-VN')}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="card-nature">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600" />
              {t('dashboard.overview.bestSellingProductsTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(((overviewData as any)?.bestSellingProducts || []) as any[]).length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4">
                  <TreePine className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  {t('dashboard.bestSellers.noData')}
                </div>
              ) : (
                ((overviewData as any)?.bestSellingProducts || []).map((p: any, idx: number) => (
                  <div key={p.id} className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <TreePine className="h-5 w-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t('dashboard.overview.soldRankLine', { sold: p.sold, rank: p.rank })}
                      </p>
                    </div>
                    <Badge
                      variant={idx === 0 ? 'default' : idx === 1 ? 'secondary' : 'outline'}
                      className={idx === 0 ? 'bg-gold text-white' : ''}
                    >
                      #{p.rank}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default DashboardOverview;
