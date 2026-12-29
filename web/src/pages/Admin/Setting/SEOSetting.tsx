import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Edit2, Trash2, Search, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SeoSetting, ApiResponse } from '@/types/api';
import SeoSettingAction from './SeoSettingAction';

export default function SEOSetting() {
    const { t } = useTranslation();
    const [search, setSearch] = useState('');
    const [isActionDialogOpen, setIsActionDialogOpen] = useState(false);
    const [actionInitialMode, setActionInitialMode] = useState<'actions' | 'create'>('actions');
    const [selectedSeo, setSelectedSeo] = useState<SeoSetting | null>(null);

    const { data: seoData, isLoading, refetch } = useQuery({
        queryKey: ['seo-settings', search],
        queryFn: async () => {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/seo-settings${search ? `?search=${search}` : ''}`);
            if (!response.ok) throw new Error('Failed to fetch SEO settings');
            return response.json() as Promise<ApiResponse<SeoSetting[]>>;
        }
    });

    const seoSettings = seoData?.data || [];

    const handleEdit = (seo: SeoSetting) => {
        setSelectedSeo(seo);
        setActionInitialMode('actions');
        setIsActionDialogOpen(true);
    };

    const handleDelete = (seo: SeoSetting) => {
        if (confirm(t('admin.seo.confirmDelete'))) {
            fetch(`${import.meta.env.VITE_API_URL}/seo-settings/${seo.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
                },
            })
                .then(response => {
                    if (response.ok) {
                        refetch();
                    } else {
                        throw new Error('Failed to delete');
                    }
                })
                .catch(error => {
                    console.error('Delete error:', error);
                });
        }
    };

    const handleActionSuccess = () => {
        refetch();
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        <Globe className="inline-block mr-2 h-8 w-8" />
                        {t('admin.seo.title')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t('admin.seo.description')}
                    </p>
                </div>
                <Button onClick={() => { setActionInitialMode('create'); setIsActionDialogOpen(true); }}>
                    <Plus className="h-4 w-4 mr-2" />
                    {t('admin.seo.addNew')}
                </Button>
            </div>

            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t('admin.seo.searchPlaceholder')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.seo.settings')}</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : seoSettings.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <Globe className="h-12 w-12 mx-auto mb-4 opacity-50" />
                            <p className="text-lg font-medium">{t('admin.seo.noSettings')}</p>
                            <p className="text-sm">{t('admin.seo.noSettingsDesc')}</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>{t('admin.seo.page')}</TableHead>
                                    <TableHead>{t('admin.seo.pageTitle')}</TableHead>
                                    <TableHead>{t('admin.seo.metaDescription')}</TableHead>
                                    <TableHead>{t('admin.seo.metaKeywords')}</TableHead>
                                    <TableHead className="w-[100px]">{t('common.actions')}</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {seoSettings.map((seo) => (
                                    <TableRow key={seo.id}>
                                        <TableCell>
                                            <Badge variant="outline">{seo.page}</Badge>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {seo.title || '-'}
                                        </TableCell>
                                        <TableCell className="max-w-xs truncate">
                                            {seo.meta_description || '-'}
                                        </TableCell>
                                        <TableCell className="max-w-xs truncate">
                                            {seo.meta_keywords || '-'}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center space-x-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleEdit(seo)}
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDelete(seo)}
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            <SeoSettingAction
                open={isActionDialogOpen}
                onOpenChange={(open) => {
                    setIsActionDialogOpen(open);
                    if (!open) setSelectedSeo(null);
                    if (!open) setActionInitialMode('actions');
                }}
                selectedSeo={selectedSeo}
                initialMode={actionInitialMode}
                onSuccess={handleActionSuccess}
            />
        </div>
    );
}
