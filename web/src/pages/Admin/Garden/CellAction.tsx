import React from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { cellsApi } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';

type Props = {
    trigger?: React.ReactNode;
    cell?: any;
    beds?: any[];
    onDone?: () => void;
};

export default function CellAction({ trigger, cell, beds = [], onDone }: Props) {
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const { t } = useTranslation();
    const [open, setOpen] = React.useState(false);

    const cellSchema = z.object({
        bed_id: z.number().min(1, t('admin.cells.validation.bed')),
        plant: z.string().optional(),
        status: z.string().optional(),
    });

    const form = useForm<any>({
        resolver: zodResolver(cellSchema as any),
        defaultValues: {
            bed_id: cell?.bed_id ?? (beds[0]?.id ?? 0),
            plant: cell?.plant ?? '',
            status: cell?.status ?? '',
        }
    });

    const onSubmit = async (data: any) => {
        try {
            if (cell && cell.id) {
                const res: any = await cellsApi.updateCell(cell.id, data);
                const msg = res?.data?.message || res?.message;
                toast({ title: msg || t('admin.cells.updateSuccess') });
            } else {
                const res: any = await cellsApi.createCell(data);
                const msg = res?.data?.message || res?.message;
                toast({ title: msg || t('admin.cells.createSuccess') });
            }
            queryClient.invalidateQueries({ queryKey: ['cells'] });
            queryClient.invalidateQueries({ queryKey: ['bed'] });
            if (onDone) onDone();
            form.reset();
            setOpen(false);
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || t('admin.cells.saveError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    };

    const handleDelete = async () => {
        if (!cell?.id) return;
        const ok = window.confirm(t('admin.cells.confirmDelete.message'));
        if (!ok) return;
        try {
            const res: any = await cellsApi.deleteCell(cell.id);
            const msg = res?.data?.message || res?.message;
            queryClient.invalidateQueries({ queryKey: ['cells'] });
            queryClient.invalidateQueries({ queryKey: ['bed'] });
            toast({ title: msg || t('admin.cells.deleteSuccess') });
            if (onDone) onDone();
            setOpen(false);
        } catch (err: any) {
            const msg = err?.response?.data?.message || err?.message || t('admin.cells.deleteError');
            toast({ title: t('common.error'), description: msg, variant: 'destructive' });
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || <Button className="bg-gradient-primary">{t('admin.cells.add')}</Button>}
            </DialogTrigger>

            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>{cell ? t('admin.cells.updateTitle') : t('admin.cells.createTitle')}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <FormField control={form.control} name="bed_id" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.cells.fields.bed')}</FormLabel>
                                <FormControl>
                                    <Select onValueChange={(v) => field.onChange(Number(v))} defaultValue={String(field.value || '')}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={t('admin.cells.fields.chooseBed')} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {beds.map(b => (
                                                <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="plant" render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t('admin.cells.fields.plant')}</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />

                        <div className="flex justify-end space-x-2">
                            {cell && cell.id && (
                                <Button variant="outline" onClick={handleDelete}>{t('common.delete')}</Button>
                            )}
                            <Button type="submit">{t('common.save')}</Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
