import SmartPagination from "@/components/ui/smart-pagination";
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rankConditionsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Crown, TrendingUp, Users, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import ConditionUpLevelAction from './ConditionUpLevelAction';

export default function ConditionUpLevelPage() {
    const { t } = useTranslation();
    const [isActionOpen, setIsActionOpen] = useState(false);
    const [editingCondition, setEditingCondition] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);

    const { toast } = useToast();
    const queryClient = useQueryClient();

    const { data: conditionsData, isLoading } = useQuery({
        queryKey: ['rank-conditions', currentPage, itemsPerPage],
        queryFn: async () => await rankConditionsApi.getAllRankConditions({
            page: currentPage,
            limit: itemsPerPage
        }),
    });

    const conditions = conditionsData?.data || [];
    const pagination = conditionsData?.pagination || {
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
        itemsPerPage: 10
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    };

    const handleEdit = (condition: any) => {
        setEditingCondition(condition);
        setIsActionOpen(true);
    };

    const handleActionClose = () => {
        setIsActionOpen(false);
        setEditingCondition(null);
    };

    const handleCreate = () => {
        setEditingCondition(null);
        setIsActionOpen(true);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <Crown className="h-8 w-8 text-yellow-600" />
                        {t('admin.rankConditions.title')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t('admin.rankConditions.description')}
                    </p>
                </div>
                <Button onClick={handleCreate} className="bg-gradient-primary">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('admin.rankConditions.add')}
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Target className="h-5 w-5" />
                        {t('admin.rankConditions.listTitle')}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : (
                        <>
                            <div className="hidden md:block rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[80px]">{t('admin.rankConditions.table.rank')}</TableHead>
                                            <TableHead>{t('admin.rankConditions.table.personalSales')}</TableHead>
                                            <TableHead>{t('admin.rankConditions.table.f1Count')}</TableHead>
                                            <TableHead>{t('admin.rankConditions.table.f1Level')}</TableHead>
                                            <TableHead className="w-[100px]">{t('admin.rankConditions.table.actions')}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {conditions.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                                                    {t('admin.rankConditions.empty')}
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {conditions.map((condition: any) => (
                                            <TableRow key={condition.id}>
                                                <TableCell>
                                                    <Badge variant="outline" className="font-bold">
                                                        Cấp {condition.rank}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        <TrendingUp className="h-4 w-4 text-green-600" />
                                                        <span className="font-medium text-green-600">
                                                            {formatCurrency(condition.required_personal_sales)}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        <Users className="h-4 w-4 text-purple-600" />
                                                        <span className="font-medium">
                                                            {condition.required_f1_count} người
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="secondary">
                                                        Cấp {condition.required_f1_level}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleEdit(condition)}
                                                        >
                                                            <Edit className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            <div className="md:hidden space-y-4">
                                {conditions.map((condition: any) => (
                                    <Card key={condition.id}>
                                        <CardContent className="pt-4">
                                            <div className="flex items-center justify-between mb-3">
                                                <Badge className="font-bold">
                                                    Cấp {condition.rank}
                                                </Badge>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleEdit(condition)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                            <div className="space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Doanh số cá nhân:</span>
                                                    <span className="font-medium text-green-600">
                                                        {formatCurrency(condition.required_personal_sales)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Doanh số team:</span>
                                                    <span className="font-medium text-blue-600">
                                                        {condition.required_team_sales ? formatCurrency(condition.required_team_sales) : 'Không yêu cầu'}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">F1 yêu cầu:</span>
                                                    <span className="font-medium">{condition.required_f1_count} người</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Cấp F1:</span>
                                                    <Badge variant="secondary">Cấp {condition.required_f1_level}</Badge>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </>
                    )}

                    {pagination.totalPages > 1 && (
                        <div className="flex justify-center mt-6">
              <SmartPagination
                currentPage={currentPage}
                totalPages={pagination.totalPages}
                onPageChange={setCurrentPage}
                size="sm"
              />
            </div>
                    )}
                </CardContent>
            </Card>

            <ConditionUpLevelAction
                open={isActionOpen}
                onOpenChange={handleActionClose}
                editingCondition={editingCondition}
                onSaved={() => {
                    queryClient.invalidateQueries({ queryKey: ['rank-conditions'] });
                    handleActionClose();
                }}
            />
        </div>
    );
}