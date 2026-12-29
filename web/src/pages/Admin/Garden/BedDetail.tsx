import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bedsApi, cellsApi, gardensApi, plantCareHistoryApi } from '@/lib/api';
import purify from '../../../lib/sanitize';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import CellAction from './CellAction';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import JSZip from 'jszip';
import { Download, ListChecks, Loader2, Plus } from 'lucide-react';
import { PlantCareHistoryList } from '@/components/plants/PlantCareHistoryList';
import BedImagesManager from '@/components/admin/BedImagesManager';

export default function BedDetail() {
    const { gardenId, bedId } = useParams();
    const id = Number(bedId);
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const navigate = useNavigate();
    const { t } = useTranslation();

    const [selectedCell, setSelectedCell] = useState<any>(null);
    const [cellDetailOpen, setCellDetailOpen] = useState(false);
    const [isDownloadingQr, setIsDownloadingQr] = useState(false);
    const [careDialogOpen, setCareDialogOpen] = useState(false);
    const [careForm, setCareForm] = useState({
        title: '',
        description: '',
        care_date: new Date().toISOString().slice(0, 10),
        status: '',
        note: '',
    });

    const { data, isLoading } = useQuery({
        queryKey: ['bed', id],
        queryFn: async () => bedsApi.getBed(id),
        enabled: id > 0,
    });

    const bed: any = data?.data;
    const currentGardenId = Number(gardenId || bed?.garden_id || 0);

    const { data: careHistoryData, isLoading: isLoadingCareHistories } = useQuery({
        queryKey: ['bed-care-histories', id],
        queryFn: async () => plantCareHistoryApi.getByBed(id),
        enabled: id > 0,
    });

    const careHistories = Array.isArray(careHistoryData?.data) ? careHistoryData.data : [];

    const { data: gardenData } = useQuery({
        queryKey: ['garden', currentGardenId],
        queryFn: async () => gardensApi.getGarden(currentGardenId),
        enabled: currentGardenId > 0,
    });

    const garden: any = gardenData?.data || gardenData;
    const currentGardenName = garden?.name || bed?.garden_name || bed?.garden?.name;

    const [rows, setRows] = useState<number>(bed?.rows || 1);
    const column = bed?.column || 1;
    const rowCount = Math.ceil((bed?.number_cell || bed?.total_cells || 0) / column);
    const [columns, setColumns] = useState<number>(column);
    const [gridDialogOpen, setGridDialogOpen] = useState(false);
    React.useEffect(() => {
        setRows(bed?.rows || 1);
        setColumns(column);
    }, [bed?.rows, column]);

    const numberToExcelCoords = (num: number, columns: number) => {
        if (!num || num < 1 || !columns || columns < 1) return `${num}`;

        const row = Math.ceil(num / columns);
        const col = ((num - 1) % columns);

        const colLetter = String.fromCharCode(65 + col);

        return `${colLetter}${row}`;
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('vi-VN');
    };

    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString('vi-VN');
    };

    const sanitizeZipPathPart = (value: string) =>
        String(value || '')
            .replace(/[\\/:*?"<>|]+/g, '-')
            .replace(/\s+/g, ' ')
            .trim();

    const sanitizeQrImageFileName = (value: string) =>
        String(value || 'qr')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9._-]+/g, '-')
            .replace(/^-+|-+$/g, '');

    const removeVietnameseTones = (value: string) =>
        String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'D');

    const getInitialCode = (value: string) => {
        const normalized = removeVietnameseTones(value);
        const words = normalized.match(/[a-zA-Z0-9]+/g) || [];
        const code = words
            .map(word => (/^\d+$/.test(word) ? word : word[0]))
            .join('')
            .toUpperCase();
        return code || 'CS';
    };

    const getTwoDigitBirthYear = (value?: string | null) => {
        const parsedDate = value ? new Date(value) : null;
        const year = parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate.getFullYear()
            : new Date().getFullYear();
        return String(year).slice(-2);
    };

    const getBedNumberForQrCode = () => {
        const source = String(bed?.name || bedId || '1');
        const numberPart = source.match(/\d+/)?.[0] || source;
        return String(numberPart).padStart(2, '0');
    };

    const getQrPosition = (cellNumber: number) => {
        const rowNumber = Math.ceil(cellNumber / Math.max(columns || 1, 1));
        const colIndex = ((cellNumber - 1) % Math.max(columns || 1, 1)) + 1;
        const columnLetter = String.fromCharCode(64 + (colIndex > 0 && colIndex <= 26 ? colIndex : 1));
        return `${rowNumber}${columnLetter}`;
    };

    const getGeneratedCellCode = (cell: any, product?: any) => {
        const birthYear = getTwoDigitBirthYear(product?.birth_date || bed?.birth_date);
        const nameSource = currentGardenName || bed?.garden_name || bed?.garden?.name || product?.garden_name || product?.name || bed?.plant || bed?.name || 'Cây Sâm';
        const nameCode = getInitialCode(nameSource);
        const bedNumber = getBedNumberForQrCode();
        const position = getQrPosition(Number(cell?.number || 1));
        return `${birthYear}.${nameCode}.${bedNumber}.${position}`;
    };

    const getProductDetailUrl = (product: any) => {
        const origin = window.location.origin;
        if (product?.code) {
            return `${origin}/products/${encodeURIComponent(String(product.code))}/code`;
        }

        const slugOrId = product?.slug || product?.id;
        return slugOrId ? `${origin}/products/${encodeURIComponent(String(slugOrId))}` : '';
    };

    const loadImage = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = src;
        });

    const getQrFileName = (code: string) => {
        const rawName = code || 'qr';
        return `${sanitizeQrImageFileName(String(rawName))}.png`;
    };

    const getBedQrZipFolderName = (count: number) => {
        const bedName = sanitizeZipPathPart(String(bed?.name || bedId || 'luong'));
        const gardenName = sanitizeZipPathPart(String(currentGardenName || ''))
            .toLocaleLowerCase('vi-VN')
            .replace(/\bi\b/g, '1')
            .replace(/\bii\b/g, '2')
            .replace(/\biii\b/g, '3')
            .replace(/\biv\b/g, '4')
            .replace(/\bv\b/g, '5');
        const prefix = bedName.toLowerCase().startsWith('luong') ? bedName : `Luong ${bedName}`;
        return `${[prefix, gardenName].filter(Boolean).join(' ')} -${count}-qrs`;
    };

    const getBedQrZipFileName = (count: number) => {
        return `${getBedQrZipFolderName(count)}.zip`;
    };

    const buildCellQrEntry = (cell: any, product?: any) => {
        const cellNumber = Number(cell?.number || product?.cell_number || 1);
        const enrichedProduct = product ? {
            ...product,
            garden_name: product?.garden_name || currentGardenName,
            bed_name: product?.bed_name || bed?.name,
            cell_number: cellNumber,
            cell_coordinates: numberToExcelCoords(cellNumber, columns),
        } : null;
        const code = getGeneratedCellCode({ ...cell, number: cellNumber }, enrichedProduct);
        const url = enrichedProduct?.code
            ? getProductDetailUrl(enrichedProduct)
            : `${window.location.origin}/products/${encodeURIComponent(code)}/code`;

        return {
            cell: { ...cell, number: cellNumber },
            product: enrichedProduct,
            code,
            url,
        };
    };

    const collectBedQrEntries = () => {
        return normalizedCells.map((cell: any, index: number) => {
            const cellWithNumber = { ...cell, number: cell?.number || index + 1 };
            const firstProduct = Array.isArray(cellWithNumber?.products) && cellWithNumber.products.length > 0
                ? cellWithNumber.products[0]
                : null;
            return buildCellQrEntry(cellWithNumber, firstProduct || undefined);
        });
    };

    const createQrItems = async (entries: any[]) => {
        return Promise.all(entries.map(async (entry) => {
            const url = entry.url;
            const qr = await QRCode.toDataURL(url, {
                width: 300,
                margin: 2,
                color: { dark: '#10b981', light: '#ffffff' },
            });
            return { entry, url, qrImage: await loadImage(qr) };
        }));
    };

    const downloadBlob = (blob: Blob, fileName: string) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
    };

    const createSingleQrBlob = async (entry: any) => {
        const [{ entry: qrEntry, qrImage }] = await createQrItems([entry]);
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 350;

        const context = canvas.getContext('2d');
        if (!context) throw new Error('Không thể tạo ảnh QR.');

        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.drawImage(qrImage, 25, 12, 270, 270);

        context.textAlign = 'center';
        context.fillStyle = '#111111';
        context.font = '700 22px Arial';
        context.fillText(qrEntry.code || '-', 160, 325);

        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Không thể xuất ảnh QR.');
        return blob;
    };

    const downloadSingleProductQr = async (entry: any) => {
        if (!entry?.url) {
            toast({
                title: 'Không có QR để tải',
                description: 'Ô này chưa có dữ liệu để tạo QR.',
                variant: 'destructive',
            });
            return;
        }

        setIsDownloadingQr(true);
        try {
            const blob = await createSingleQrBlob(entry);
            const fileName = getQrFileName(entry.code);
            downloadBlob(blob, fileName);
            toast({ title: 'Đã tải QR', description: fileName });
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error?.message || 'Không thể tải QR.',
                variant: 'destructive',
            });
        } finally {
            setIsDownloadingQr(false);
        }
    };

    const downloadSeparateQrCodes = async () => {
        const entries = collectBedQrEntries();
        if (!entries.length) {
            toast({
                title: 'Không có QR để tải',
                description: 'Luống này chưa có danh sách ô để tạo QR.',
                variant: 'destructive',
            });
            return;
        }

        setIsDownloadingQr(true);
        try {
            const zip = new JSZip();
            const folderName = getBedQrZipFolderName(entries.length);
            const folder = zip.folder(folderName) || zip;
            for (const entry of entries) {
                const blob = await createSingleQrBlob(entry);
                folder.file(getQrFileName(entry.code), blob);
            }

            const zipBlob = await zip.generateAsync({ type: 'blob' });
            const zipFileName = getBedQrZipFileName(entries.length);
            downloadBlob(zipBlob, zipFileName);

            toast({
                title: 'Đã tải QR theo luống',
                description: `${zipFileName} gồm ${entries.length} ảnh QR riêng.`,
            });
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error?.message || 'Không thể tạo file zip QR.',
                variant: 'destructive',
            });
        } finally {
            setIsDownloadingQr(false);
        }
    };

    const getCellOwner = (cell: any) => {
        if (cell?.products && Array.isArray(cell.products) && cell.products.length > 0) {
            const firstProduct = cell.products[0];
            return firstProduct.user_full_name || firstProduct.user?.full_name || 'Unknown';
        }
        return null;
    };

    const updateBedMut = useMutation({
        mutationFn: async (vals: { rows: number; columns: number }) => {
            const number_cell = vals.rows * vals.columns;
            return bedsApi.updateBed(bed.id, { rows: vals.rows, column: vals.columns, number_cell });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['bed', id] });
            queryClient.invalidateQueries({ queryKey: ['beds'] });
            toast({ title: t('admin.beds.cells.gridUpdateSuccess') });
            setGridDialogOpen(false);
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('common.error');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const createCareHistoryMut = useMutation({
        mutationFn: async () => plantCareHistoryApi.create({
            scope: 'bed',
            bed_id: id,
            title: careForm.title.trim(),
            description: careForm.description.trim() || undefined,
            care_date: careForm.care_date,
            status: careForm.status.trim() || undefined,
            note: careForm.note.trim() || undefined,
        }),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['bed-care-histories', id] });
            toast({ title: res?.message || 'Đã thêm lịch sử chăm sóc' });
            setCareDialogOpen(false);
            setCareForm({
                title: '',
                description: '',
                care_date: new Date().toISOString().slice(0, 10),
                status: '',
                note: '',
            });
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || 'Không thể thêm lịch sử chăm sóc';
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    const updateCareFormField = (field: keyof typeof careForm, value: string) => {
        setCareForm(prev => ({ ...prev, [field]: value }));
    };

    const submitCareHistory = () => {
        if (!careForm.title.trim()) {
            toast({ title: 'Thiếu thông tin', description: 'Vui lòng nhập tiêu đề chăm sóc', variant: 'destructive' });
            return;
        }
        createCareHistoryMut.mutate();
    };

    const normalizedCells = React.useMemo(() => {
        const raw = bed?.cells;
        const total = bed?.number_cell || bed?.total_cells || (Array.isArray(raw) ? raw.length : 0) || 0;
        const slots: any[] = Array.from({ length: Math.max(0, total) }).map((_, idx) => ({ number: idx + 1 }));

        const placeCell = (c: any) => {
            const num = c && (c.number || c.number === 0 ? Number(c.number) : undefined);
            if (typeof num === 'number' && !Number.isNaN(num) && num >= 1 && num <= total) {
                slots[num - 1] = { ...slots[num - 1], ...c };
            } else {
                const idx = slots.findIndex(s => !s || !s.id);
                if (idx >= 0) slots[idx] = { ...slots[idx], ...c };
            }
        };

        if (Array.isArray(raw)) {
            raw.forEach(placeCell);
            return slots;
        }

        if (typeof raw === 'string') {
            try {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    parsed.forEach(placeCell);
                    return slots;
                }
            } catch (e) {
            }
        }

        return slots;
    }, [bed]);

    const bulkSchema = z.object({
        count: z.preprocess((v) => Number(v), z.number().min(1, t('admin.beds.bulk.validation.count'))),
    });

    const bulkForm = useForm<any>({ resolver: zodResolver(bulkSchema as any), defaultValues: { count: 1 } });

    const bulkMut = useMutation({
        mutationFn: async (vals: any) => {
            const count = Number(vals.count) || 0;
            return cellsApi.createCellsForBed({ bed_id: id, count });
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ['bed', id] });
            queryClient.invalidateQueries({ queryKey: ['beds'] });
            const msg = res?.data?.message || res?.message;
            toast({ title: msg || t('admin.beds.bulk.createSuccess') });
            bulkForm.reset();
        },
        onError: (err: any) => {
            const msg = err?.response?.data?.message || err?.message || t('admin.beds.bulk.createError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        },
    });

    if (isLoading) return <div>{t('common.loading')}</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">{bed?.name || t('admin.beds.defaultName', { id })}</h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" disabled={isDownloadingQr || !bed} onClick={downloadSeparateQrCodes}>
                        {isDownloadingQr ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        Tải QR luồng
                    </Button>
                    <Button variant="ghost" onClick={() => navigate(-1)}>{t('common.back')}</Button>
                </div>
            </div>

            {Number.isFinite(id) && id > 0 && <BedImagesManager bedId={id} />}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-700">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-1">Tổng số ô</p>
                            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{bed?.number_cell || bed?.total_cells || 0}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-700">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-1">Ô đã bán</p>
                            <p className="text-3xl font-bold text-green-600 dark:text-green-400">{bed?.sold_cells || 0}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-700">
                    <CardContent className="pt-6">
                        <div className="text-center">
                            <p className="text-sm text-muted-foreground mb-1">Ô chưa bán</p>
                            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{bed?.unsold_cells || 0}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card className="mb-4">
                <CardHeader>
                    <CardTitle>{t('admin.beds.cells.gridSizeTitle')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-4 items-end">
                        <div>
                            <label className="block text-sm mb-1">{t('admin.beds.cells.rows')}</label>
                            <Input
                                type="number"
                                min={1}
                                value={rowCount}
                                readOnly
                                className="w-24 bg-gray-100 cursor-not-allowed"
                            />
                        </div>
                        <div>
                            <label className="block text-sm mb-1">{t('admin.beds.cells.columns')}</label>
                            <Input
                                type="number"
                                min={1}
                                value={columns}
                                onChange={e => setColumns(Math.max(1, Number(e.target.value)))}
                                className="w-24"
                            />
                        </div>
                        <Dialog open={gridDialogOpen} onOpenChange={setGridDialogOpen}>
                            <DialogTrigger asChild>
                                <Button disabled={updateBedMut.isPending}>
                                    {t('admin.beds.cells.saveGrid')}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm">
                                <DialogHeader>
                                    <DialogTitle>{t('admin.beds.cells.confirmGridUpdate')}</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                    <p>{t('admin.beds.cells.confirmGridUpdateMessage', { rows: rowCount, columns })}</p>
                                    <div className="flex justify-end space-x-2">
                                        <Button variant="outline" onClick={() => setGridDialogOpen(false)}>
                                            {t('common.cancel')}
                                        </Button>
                                        <Button onClick={() => updateBedMut.mutate({ rows: rowCount, columns })} disabled={updateBedMut.isPending}>
                                            {updateBedMut.isPending ? t('common.loading') : t('common.confirm')}
                                        </Button>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <ListChecks className="h-5 w-5 text-green-600" />
                            Lịch sử chăm sóc luống
                        </CardTitle>
                        <Dialog open={careDialogOpen} onOpenChange={setCareDialogOpen}>
                            <DialogTrigger asChild>
                                <Button size="sm">
                                    <Plus className="mr-2 h-4 w-4" />
                                    Thêm lịch sử chung
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-lg">
                                <DialogHeader>
                                    <DialogTitle>Thêm lịch sử chăm sóc chung cho luống</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-4">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5 sm:col-span-2">
                                            <label className="text-sm font-medium">Tiêu đề</label>
                                            <Input
                                                value={careForm.title}
                                                onChange={e => updateCareFormField('title', e.target.value)}
                                                placeholder="Ví dụ: Bón phân hữu cơ"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium">Ngày chăm sóc</label>
                                            <Input
                                                type="date"
                                                value={careForm.care_date}
                                                onChange={e => updateCareFormField('care_date', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-sm font-medium">Trạng thái</label>
                                            <Input
                                                value={careForm.status}
                                                onChange={e => updateCareFormField('status', e.target.value)}
                                                placeholder="Ví dụ: Tốt"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Chi tiết chăm sóc</label>
                                        <Textarea
                                            value={careForm.description}
                                            onChange={e => updateCareFormField('description', e.target.value)}
                                            placeholder="Nhập nội dung chăm sóc đã thực hiện cho cả luống"
                                            rows={4}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-sm font-medium">Ghi chú</label>
                                        <Textarea
                                            value={careForm.note}
                                            onChange={e => updateCareFormField('note', e.target.value)}
                                            placeholder="Ghi chú nội bộ nếu có"
                                            rows={2}
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <Button variant="outline" onClick={() => setCareDialogOpen(false)}>Hủy</Button>
                                        <Button onClick={submitCareHistory} disabled={createCareHistoryMut.isPending}>
                                            {createCareHistoryMut.isPending ? 'Đang lưu...' : 'Lưu lịch sử'}
                                        </Button>
                                    </div>
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoadingCareHistories ? (
                        <div className="text-sm text-muted-foreground">{t('common.loading')}</div>
                    ) : (
                        <PlantCareHistoryList histories={careHistories} emptyText="Chưa có lịch sử chăm sóc cho luống này" />
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>{t('admin.beds.cells.title')}</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {Array.isArray(normalizedCells) && normalizedCells.length > 0 ? (
                            (() => {
                                const total = normalizedCells.length;
                                const numRows = rowCount;
                                const numCols = columns > 0 ? columns : 1;
                                const grid: any[][] = [];
                                for (let r = 0; r < numRows; r++) {
                                    grid[r] = [];
                                    for (let c = 0; c < numCols; c++) {
                                        const idx = r * numCols + c;
                                        if (idx < total) grid[r][c] = normalizedCells[idx];
                                    }
                                }
                                return (
                                    <div
                                        className="gap-1 sm:gap-2"
                                        style={{
                                            display: 'grid',
                                            gridTemplateRows: `repeat(${numRows}, minmax(0, 1fr))`,
                                            gridTemplateColumns: `repeat(${numCols}, minmax(0, 1fr))`,
                                        }}
                                    >
                                        {grid.flat().map((c: any, i: number) => {
                                            const slotNumber = c?.number ?? (i + 1);
                                            const firstProduct = Array.isArray(c?.products) && c.products.length > 0 ? c.products[0] : null;
                                            const ownerName = getCellOwner(c);
                                            const excelCoords = numberToExcelCoords(slotNumber, columns);

                                            const trigger = firstProduct ? (
                                                <div className="p-1 sm:p-2 border rounded w-full text-left flex flex-col sm:flex-row items-start sm:items-center space-y-1 sm:space-y-0 sm:space-x-2 bg-green-50 border-green-200 hover:bg-green-100 transition-colors cursor-pointer min-h-[60px] sm:min-h-[80px]">
                                                    <div className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 overflow-hidden rounded bg-muted">
                                                        {firstProduct.images && firstProduct.images.length > 0 ? (
                                                            <img src={firstProduct.images[0]} alt={firstProduct.name} className="h-full w-full object-cover" />
                                                        ) : (
                                                            <div className="h-full w-full flex items-center justify-center text-muted-foreground text-xs">-</div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1 min-w-0 w-full">
                                                        <div className="font-medium text-xs sm:text-sm truncate" title={ownerName || firstProduct.name}>
                                                            {ownerName || firstProduct.name}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">{excelCoords}</div>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button className="p-1 sm:p-2 border rounded w-full text-left bg-gray-50 border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer min-h-[60px] sm:min-h-[80px] flex flex-col justify-center">
                                                    <div className="font-medium text-xs sm:text-sm">{excelCoords}</div>
                                                    <div className="text-xs text-muted-foreground truncate">{c?.plant ? c.plant : t('admin.beds.cells.cellDefault', { num: slotNumber })}</div>
                                                </button>
                                            );

                                            const clonedTrigger = React.cloneElement(trigger as any, {
                                                'data-cell-number': slotNumber,
                                                className: [
                                                    (trigger as any).props?.className || '',
                                                    firstProduct ? 'bg-green-50 border-green-300' : ''
                                                ].join(' ').trim(),
                                                onClick: (e: React.MouseEvent) => {
                                                    if (e.ctrlKey || e.shiftKey || e.altKey) {
                                                        e.stopPropagation();
                                                        return;
                                                    }

                                                    e.preventDefault();
                                                    e.stopPropagation();

                                                    if (firstProduct) {
                                                        const productWithLocation = {
                                                            ...firstProduct,
                                                            garden_name: firstProduct?.garden_name || currentGardenName,
                                                            bed_name: firstProduct?.bed_name || bed?.name,
                                                            cell_number: slotNumber,
                                                            cell_coordinates: excelCoords,
                                                        };
                                                        const cellInfo = {
                                                            cellNumber: slotNumber,
                                                            coordinates: excelCoords,
                                                            owner: ownerName,
                                                            product: productWithLocation,
                                                            qrEntry: buildCellQrEntry({ ...c, number: slotNumber }, productWithLocation),
                                                            cellData: c
                                                        };
                                                        setSelectedCell(cellInfo);
                                                        setCellDetailOpen(true);
                                                    } else {
                                                        const cellInfo = {
                                                            cellNumber: slotNumber,
                                                            coordinates: excelCoords,
                                                            isEmpty: true,
                                                            qrEntry: buildCellQrEntry({ ...c, number: slotNumber }),
                                                            cellData: c
                                                        };
                                                        setSelectedCell(cellInfo);
                                                        setCellDetailOpen(true);
                                                    }
                                                }
                                            });

                                            return (
                                                <CellAction
                                                    key={`cell-num-${slotNumber}`}
                                                    trigger={clonedTrigger}
                                                    cell={c && c.id ? c : undefined}
                                                    beds={bed ? [{ id: bed.id, name: bed.name, garden_id: bed.garden_id }] : []}
                                                    onDone={() => {
                                                        queryClient.invalidateQueries({ queryKey: ['bed', id] });
                                                        queryClient.invalidateQueries({ queryKey: ['beds'] });
                                                        toast({ title: t('admin.beds.cells.cellUpdateSuccess') });
                                                    }}
                                                />
                                            );
                                        })}
                                    </div>
                                );
                            })()
                        ) : (
                            <div className="text-muted-foreground">{t('admin.beds.noCells')}</div>
                        )}

                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" className="ml-2">{t('admin.beds.addCell')}</Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm">
                                <DialogHeader>
                                    <DialogTitle>{t('admin.beds.addCellTitle')}</DialogTitle>
                                </DialogHeader>
                                <Form {...bulkForm}>
                                    <form onSubmit={bulkForm.handleSubmit((v) => bulkMut.mutate(v))} className="space-y-4">
                                        <FormField control={bulkForm.control} name="count" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>{t('admin.beds.bulk.label.count')}</FormLabel>
                                                <FormControl>
                                                    <Input type="number" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )} />

                                        <div className="flex justify-end">
                                            <Button type="submit">{t('admin.beds.bulk.create')}</Button>
                                        </div>
                                    </form>
                                </Form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </CardContent>
            </Card>

            <Dialog open={cellDetailOpen} onOpenChange={setCellDetailOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between gap-3">
                            <DialogTitle>
                                Thông tin chi tiết ô {selectedCell?.coordinates}
                            </DialogTitle>
                            {selectedCell && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => downloadSingleProductQr(selectedCell.qrEntry)}
                                    disabled={isDownloadingQr}
                                >
                                    {isDownloadingQr ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                                    Tải QR ô này
                                </Button>
                            )}
                        </div>
                    </DialogHeader>

                    {selectedCell && (
                        <div className="space-y-6">
                            {selectedCell.isEmpty ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    <div className="text-lg font-medium">Ô trống</div>
                                    <div className="text-sm">Chưa có sản phẩm nào được trồng trong ô này</div>
                                </div>
                            ) : (
                                <>
                                    {selectedCell.product?.images && selectedCell.product.images.length > 0 && (
                                        <div className="space-y-2">
                                            <h3 className="font-semibold">Hình ảnh sản phẩm</h3>
                                            <div className="grid grid-cols-2 gap-2">
                                                {selectedCell.product.images.map((image: string, index: number) => (
                                                    <img
                                                        key={`img-${index}`}
                                                        src={image}
                                                        alt={`${selectedCell.product.name} ${index + 1}`}
                                                        className="w-full h-32 object-cover rounded border"
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="font-semibold text-sm">Tên sản phẩm:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.product?.name || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Chủ sở hữu:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.owner || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Giá bán:</label>
                                            <p className="text-sm text-muted-foreground font-medium text-green-600">
                                                {selectedCell.product?.price ? formatCurrency(selectedCell.product.price) : 'N/A'}
                                            </p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Tuổi:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.product?.age || 'N/A'} tuổi</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Trạng thái:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.product?.status || 'N/A'}</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Ngày sinh:</label>
                                            <p className="text-sm text-muted-foreground">
                                                {selectedCell.product?.birth_date ? formatDate(selectedCell.product.birth_date) : 'N/A'}
                                            </p>
                                        </div>
                                    </div>

                                    {selectedCell.product?.description && (
                                        <div>
                                            <label className="font-semibold text-sm">Mô tả:</label>
                                            <div
                                                className="text-sm text-muted-foreground mt-1 prose prose-sm dark:prose-invert max-w-none"
                                                dangerouslySetInnerHTML={{ __html: purify(selectedCell.product.description) }}
                                            />
                                        </div>
                                    )}

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="font-semibold text-sm">Giá nhập:</label>
                                            <p className="text-sm text-muted-foreground">
                                                {selectedCell.product?.import_price ? formatCurrency(selectedCell.product.import_price) : 'N/A'}
                                            </p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Hoa hồng:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.product?.commission_percent || 0}%</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Số lượng tồn:</label>
                                            <p className="text-sm text-muted-foreground">{selectedCell.product?.stock || 0}</p>
                                        </div>
                                        <div>
                                            <label className="font-semibold text-sm">Trạng thái hoạt động:</label>
                                            <p className={`text-sm font-medium ${selectedCell.product?.is_active ? 'text-green-600' : 'text-red-600'}`}>
                                                {selectedCell.product?.is_active ? 'Hoạt động' : 'Không hoạt động'}
                                            </p>
                                        </div>
                                    </div>

                                    {(selectedCell.product?.camera_url || selectedCell.product?.camera_username) && (
                                        <div className="space-y-2">
                                            <h3 className="font-semibold">Thông tin camera</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="font-semibold text-sm">URL Camera:</label>
                                                    <p className="text-sm text-muted-foreground break-all">
                                                        {selectedCell.product?.camera_url || 'N/A'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <label className="font-semibold text-sm">Username:</label>
                                                    <p className="text-sm text-muted-foreground">{selectedCell.product?.camera_username || 'N/A'}</p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="border-t pt-4">
                                        <h3 className="font-semibold mb-2">Thông tin hệ thống</h3>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <label className="font-semibold text-sm">ID Sản phẩm:</label>
                                                <p className="text-muted-foreground">#{selectedCell.product?.id}</p>
                                            </div>
                                            <div>
                                                <label className="font-semibold text-sm">ID Ô:</label>
                                                <p className="text-muted-foreground">#{selectedCell.product?.cell_id}</p>
                                            </div>
                                            <div>
                                                <label className="font-semibold text-sm">Ngày tạo:</label>
                                                <p className="text-muted-foreground">
                                                    {selectedCell.product?.created_at ? formatDateTime(selectedCell.product.created_at) : 'N/A'}
                                                </p>
                                            </div>
                                            <div>
                                                <label className="font-semibold text-sm">Cập nhật lần cuối:</label>
                                                <p className="text-muted-foreground">
                                                    {selectedCell.product?.updated_at ? formatDateTime(selectedCell.product.updated_at) : 'N/A'}
                                                </p>
                                            </div>
                                            <div>
                                                <label className="font-semibold text-sm">Slug:</label>
                                                <p className="text-muted-foreground">{selectedCell.product?.slug || 'N/A'}</p>
                                            </div>
                                            <div>
                                                <label className="font-semibold text-sm">Loại:</label>
                                                <p className="text-muted-foreground">{selectedCell.product?.type || 'N/A'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
