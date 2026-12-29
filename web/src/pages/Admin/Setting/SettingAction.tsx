import React, { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import banks from '@/constants/datasetBanking.json';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";

type SettingFormData = {
    key: string;
    value: string;
    description?: string;
    valueType?: string;
    is_public?: boolean;
};

interface SettingActionProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingSetting?: any;
    onSaved?: () => void;
}

export default function SettingAction({ open, onOpenChange, editingSetting, onSaved }: SettingActionProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [selectedImageFile, setSelectedImageFile] = React.useState<File | null>(null);

    const settingSchema = z.object({
        key: z.string().min(1, t("admin.settings.validation.key")),
        value: z.string().optional(),
        description: z.string().optional(),
        valueType: z.string().optional(),
        is_public: z.boolean().optional(),
    });

    const form = useForm<SettingFormData>({
        resolver: zodResolver(settingSchema),
        defaultValues: {
            key: "",
            value: "",
            description: "",
            valueType: "text",
            is_public: false,
        },
    });

    useEffect(() => {
        if (editingSetting) {
            form.reset({
                key: editingSetting.key,
                value: editingSetting.value || "",
                description: editingSetting.description || "",
                valueType: getValueType(editingSetting.value),
                is_public: editingSetting.is_public ?? false,
            });
        } else {
            form.reset({
                key: "",
                value: "",
                description: "",
                valueType: "text",
                is_public: false,
            });
        }
        setSelectedImageFile(null);
    }, [editingSetting, form, open]);

    const getValueType = (value: string) => {
        if (!value) return "text";
        if (value === "true" || value === "false") return "boolean";
        if (!isNaN(Number(value))) return "number";
        if (value.startsWith("http")) return "url";
        if (value.includes("@")) return "email";
        return "text";
    };

    const createMutation = useMutation({
        mutationFn: async (settingData: SettingFormData) =>
            await settingsApi.createSetting({
                key: settingData.key,
                value: settingData.value,
                description: settingData.description,
                is_public: settingData.is_public,
                type: settingData.valueType,
            }),
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ["settings"] });
            const msg = res?.message || t("admin.settings.createSuccess");
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t("admin.settings.createError");
            toast({ title: t("common.error"), description: errMsg, variant: "destructive" });
        },
    });

    const updateMutation = useMutation({
        mutationFn: async ({ key, settingData, imageFile }: { key: string; settingData: Partial<SettingFormData>; imageFile?: File }) => {
            if (imageFile) {
                const formData = new FormData();
                formData.append("image", imageFile);
                if (settingData.description) {
                    formData.append("description", settingData.description);
                }
                return await settingsApi.updateSettingWithImage(key, formData);
            } else {
                return await settingsApi.updateSetting(key, {
                    value: settingData.value,
                    description: settingData.description,
                    is_public: settingData.is_public,
                    type: settingData.valueType,
                });
            }
        },
        onSuccess: (res: any) => {
            queryClient.invalidateQueries({ queryKey: ["settings"] });
            const msg = res?.message || t("admin.settings.updateSuccess");
            toast({ title: msg });
            onSaved?.();
        },
        onError: (err: any) => {
            const errMsg = err?.response?.data?.message || err?.message || t("admin.settings.updateError");
            toast({ title: t("common.error"), description: errMsg, variant: "destructive" });
        },
    });

    const onSubmit = (data: SettingFormData) => {
        let processedValue = data.value;

        if (data.valueType === "boolean") {
            processedValue = data.value === "true" ? "true" : "false";
        } else if (data.valueType === "number") {
            processedValue = data.value;
        }

        const submitData = {
            ...data,
            value: processedValue,
        };

        if (editingSetting) {
            updateMutation.mutate({
                key: editingSetting.key,
                settingData: submitData,
                imageFile: selectedImageFile,
            });
        }
        else {
            createMutation.mutate(submitData);
        }
    };

    const isPending = updateMutation.isPending;
    const watchValueType = form.watch("valueType");

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col overflow-x-hidden">
                <DialogHeader className="sticky top-0 z-20 bg-background/80 backdrop-blur-sm border-b border-border">
                    <div className="flex items-center justify-between w-full">
                        <DialogTitle>{editingSetting ? t("admin.settings.action.updateTitle") : t("admin.settings.action.createTitle")}</DialogTitle>
                        <div>
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                                {t("common.close")}
                            </Button>
                        </div>
                    </div>
                </DialogHeader>

                <div className="overflow-y-auto px-6 py-4">
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <fieldset disabled={isPending} className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="key"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("admin.settings.fields.key")}</FormLabel>
                                            <FormControl>
                                                <Input {...field} placeholder="app.name, api.url, etc." disabled={isPending || !!editingSetting} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="valueType"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>{t("admin.settings.fields.valueType")}</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder={t("admin.settings.fields.selectType")} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="number">{t("admin.settings.types.number")}</SelectItem>
                                                    <SelectItem value="boolean">{t("admin.settings.types.boolean")}</SelectItem>
                                                    <SelectItem value="url">{t("admin.settings.types.url")}</SelectItem>
                                                    <SelectItem value="email">{t("admin.settings.types.email")}</SelectItem>
                                                    <SelectItem value="document">{t("admin.settings.types.document")}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="value"
                                    render={({ field }) => {
                                        const currentKey = (editingSetting?.key as string) || (form as any).watch("key") || "";
                                        const normalizedKey = String(currentKey).trim().toLowerCase();
                                        const isHtmlEditor = normalizedKey === "privacy_policy" || normalizedKey === "terms_of_use";
                                        const isImageUpload = editingSetting?.type === "image";
                                        const isBankCode = normalizedKey === 'bank_code';
                                        const isDocumentType = watchValueType === "document";

                                        return (
                                            <FormItem>
                                                <FormLabel>{t("admin.settings.fields.value")}</FormLabel>
                                                <FormControl>
                                                    {isImageUpload ? (
                                                        <div className="space-y-4">
                                                            {editingSetting?.value && (
                                                                <div className="mb-2">
                                                                    <img
                                                                        src={editingSetting.value}
                                                                        alt="Current"
                                                                        className="max-w-full h-32 object-contain border rounded"
                                                                        onError={(e) => {
                                                                            (e.target as HTMLImageElement).style.display = "none";
                                                                        }}
                                                                    />
                                                                    <div className="text-xs text-muted-foreground mt-1">
                                                                        {t("admin.settings.image.current")}
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <div className="flex flex-col gap-4">
                                                                <Input
                                                                    type="file"
                                                                    accept="image/*"
                                                                    onChange={(e) => {
                                                                        const file = e.target.files?.[0];
                                                                        if (file) {
                                                                            setSelectedImageFile(file);
                                                                            const reader = new FileReader();
                                                                            reader.onload = (event) => {
                                                                                field.onChange(event.target?.result as string);
                                                                            };
                                                                            reader.readAsDataURL(file);
                                                                        }
                                                                    }}
                                                                />
                                                            </div>
                                                            {field.value && field.value !== editingSetting?.value && (
                                                                <div className="mt-4">
                                                                    <img
                                                                        src={field.value}
                                                                        alt="Preview"
                                                                        className="max-w-full h-32 object-contain border rounded"
                                                                        onError={(e) => {
                                                                            (e.target as HTMLImageElement).style.display = "none";
                                                                        }}
                                                                    />
                                                                    <div className="text-xs text-muted-foreground mt-1">
                                                                        {t("admin.settings.image.preview")}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : isHtmlEditor || isDocumentType ? (
                                                        <div className="mb-4">
                                                            <ReactQuill
                                                                value={field.value || ""}
                                                                onChange={(val) => field.onChange(val)}
                                                                theme="snow"
                                                                className="!h-72"
                                                                style={{ minHeight: "18rem" }}
                                                            />
                                                        </div>
                                                    ) : isBankCode ? (
                                                        <Select value={field.value || ''} onValueChange={(val) => field.onChange(val)}>
                                                            <SelectTrigger className="flex items-center gap-2">
                                                                <SelectValue placeholder="Chọn ngân hàng (mã)" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {banks.map((bank: any) => (
                                                                    <SelectItem key={bank.code} value={bank.code}>
                                                                        <div className="flex items-center gap-3">
                                                                            <img src={bank.logo} alt={bank.shortName} className="w-6 h-6 rounded object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                                                                            <div className="flex flex-col text-left">
                                                                                <span className="text-sm font-medium">{bank.code}</span>
                                                                                <span className="text-xs text-muted-foreground">{bank.shortName}</span>
                                                                            </div>
                                                                        </div>
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    ) : watchValueType === "boolean" ? (
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder={t("admin.settings.fields.selectValue")} />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="true">{t("admin.settings.boolean.true")}</SelectItem>
                                                                <SelectItem value="false">{t("admin.settings.boolean.false")}</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    ) : watchValueType === "number" ? (
                                                        <Input type="number" {...field} placeholder="123, 0, -1, etc." />
                                                    ) : watchValueType === "url" ? (
                                                        <Input type="url" {...field} placeholder="https://example.com" />
                                                    ) : watchValueType === "email" ? (
                                                        <Input type="email" {...field} placeholder="user@example.com" />
                                                    ) : (
                                                        <Textarea {...field} rows={3} placeholder="Enter setting value..." />
                                                    )}
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        );
                                    }}
                                />

                                <FormField
                                    control={form.control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem className="pt-8">
                                            <FormLabel>{t("admin.settings.fields.description")}</FormLabel>
                                            <FormControl>
                                                <Textarea {...field} rows={2} placeholder="Describe what this setting controls..." />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="is_public"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between">
                                            <div className="space-y-1 leading-none">
                                                <FormLabel>
                                                    {t("admin.settings.fields.isPublic", "Public")}
                                                </FormLabel>
                                            </div>
                                            <FormControl>
                                                <Switch
                                                    checked={field.value}
                                                    onCheckedChange={field.onChange}
                                                />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                            </fieldset>
                        </form>
                    </Form>
                </div>

                <div className="sticky bottom-0 z-20 bg-background/90 backdrop-blur-sm border-t border-border p-4">
                    <div className="flex justify-end space-x-4">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            {t("common.cancel")}
                        </Button>
                        <Button type="button" disabled={isPending} onClick={() => (form.handleSubmit(onSubmit) as any)()}>
                            {editingSetting ? t("common.update") : t("common.create")}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
