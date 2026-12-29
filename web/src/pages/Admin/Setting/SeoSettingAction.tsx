import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Settings, Globe, Search, Edit, Trash2, Plus, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { SeoSetting } from "@/types/api";

interface SeoSettingActionProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedSeo?: SeoSetting | null;
    onSuccess?: () => void;
    initialMode?: "actions" | "create";
}

export default function SeoSettingAction({ open, onOpenChange, selectedSeo = null, onSuccess, initialMode = "actions" }: SeoSettingActionProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [currentEditingSeo, setCurrentEditingSeo] = useState<SeoSetting | null>(null);

    React.useEffect(() => {
        if (open && initialMode === "create") {
            setIsCreateDialogOpen(true);
        }
    }, [open, initialMode]);

    React.useEffect(() => {
        if (selectedSeo && open) {
            setCurrentEditingSeo(selectedSeo);
            setFormData({
                page: selectedSeo.page,
                title: selectedSeo.title || "",
                meta_description: selectedSeo.meta_description || "",
                meta_keywords: selectedSeo.meta_keywords || "",
                meta_image: selectedSeo.meta_image || "",
            });
            setIsEditDialogOpen(true);
        }
    }, [selectedSeo, open]);

    React.useEffect(() => {
        if (!isCreateDialogOpen && !isEditDialogOpen && open) {
            onOpenChange(false);
        }
    }, [isCreateDialogOpen, isEditDialogOpen, open, onOpenChange]);

    const [formData, setFormData] = useState({
        page: "",
        title: "",
        meta_description: "",
        meta_keywords: "",
        meta_image: "",
    });

    const createSeoMutation = useMutation({
        mutationFn: async (data: Partial<SeoSetting>) => {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/seo-settings`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
                },
                body: JSON.stringify(data),
            });

            if (!response.ok) throw new Error("Failed to create SEO setting");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
            toast({
                title: t("admin.seo.created"),
                description: t("admin.seo.createSuccess"),
            });
            setIsCreateDialogOpen(false);
            resetForm();
            onSuccess?.();
        },
        onError: (error: any) => {
            toast({
                title: t("common.error"),
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const updateSeoMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<SeoSetting> }) => {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/seo-settings/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
                },
                body: JSON.stringify(data),
            });

            if (!response.ok) throw new Error("Failed to update SEO setting");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
            toast({
                title: t("admin.seo.updated"),
                description: t("admin.seo.updateSuccess"),
            });
            setIsEditDialogOpen(false);
            resetForm();
            onSuccess?.();
        },
        onError: (error: any) => {
            toast({
                title: t("common.error"),
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const deleteSeoMutation = useMutation({
        mutationFn: async (id: number) => {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/seo-settings/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
                },
            });
            if (!response.ok) throw new Error("Failed to delete SEO setting");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
            toast({
                title: t("admin.seo.deleted"),
                description: t("admin.seo.deleteSuccess"),
            });
            onSuccess?.();
        },
        onError: (error: any) => {
            toast({
                title: t("common.error"),
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const resetForm = () => {
        setFormData({
            page: "",
            title: "",
            meta_description: "",
            meta_keywords: "",
            meta_image: "",
        });
    };

    const handleCreate = () => {
        resetForm();
        setIsCreateDialogOpen(true);
    };

    const handleEdit = (seo: SeoSetting) => {
        setFormData({
            page: seo.page,
            title: seo.title || "",
            meta_description: seo.meta_description || "",
            meta_keywords: seo.meta_keywords || "",
            meta_image: seo.meta_image || "",
        });
        setIsEditDialogOpen(true);
    };

    const handleDelete = (id: number) => {
        if (confirm(t("admin.seo.confirmDelete"))) {
            deleteSeoMutation.mutate(id);
        }
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Create submit clicked, formData:", formData);

        if (!formData.page || !formData.page.trim()) {
            toast({
                title: t("common.error"),
                description: "Page field is required",
                variant: "destructive",
            });
            return;
        }

        console.log("Sending API request with:", formData);
        createSeoMutation.mutate(formData);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Edit submit clicked, currentEditingSeo:", currentEditingSeo, "formData:", formData);

        if (!formData.page || !formData.page.trim()) {
            toast({
                title: t("common.error"),
                description: "Page field is required",
                variant: "destructive",
            });
            return;
        }

        if (!currentEditingSeo || !currentEditingSeo.id) {
            toast({
                title: t("common.error"),
                description: "No SEO setting selected",
                variant: "destructive",
            });
            return;
        }

        console.log("Sending API request to update:", { id: currentEditingSeo.id, data: formData });
        updateSeoMutation.mutate({ id: currentEditingSeo.id, data: formData });
    };

    return (
        <>
            <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                setIsCreateDialogOpen(open);
                if (!open) {
                    resetForm();
                }
            }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("admin.seo.addNew")}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="create-page">{t("admin.seo.page")} *</Label>
                            <Input
                                id="create-page"
                                value={formData.page}
                                onChange={(e) => setFormData({ ...formData, page: e.target.value })}
                                placeholder={t("admin.seo.pagePlaceholder")}
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="create-title">{t("admin.seo.pageTitle")}</Label>
                            <Input
                                id="create-title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder={t("admin.seo.titlePlaceholder")}
                            />
                        </div>
                        <div>
                            <Label htmlFor="create-meta_description">{t("admin.seo.metaDescription")}</Label>
                            <Textarea
                                id="create-meta_description"
                                value={formData.meta_description}
                                onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                                placeholder={t("admin.seo.metaDescriptionPlaceholder")}
                                rows={3}
                            />
                        </div>
                        <div>
                            <Label htmlFor="create-meta_keywords">{t("admin.seo.metaKeywords")}</Label>
                            <Input
                                id="create-meta_keywords"
                                value={formData.meta_keywords}
                                onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
                                placeholder={t("admin.seo.metaKeywordsPlaceholder")}
                            />
                        </div>
                        <div>
                            <Label htmlFor="create-meta_image">{t("admin.seo.metaImage")}</Label>
                            <Input
                                id="create-meta_image"
                                value={formData.meta_image}
                                onChange={(e) => setFormData({ ...formData, meta_image: e.target.value })}
                                placeholder={t("admin.seo.metaImagePlaceholder")}
                            />
                        </div>
                        <div className="flex justify-end space-x-2">
                            <Button type="button" variant="outline" onClick={() => {
                                setIsCreateDialogOpen(false);
                                resetForm();
                            }}>
                                {t("common.cancel")}
                            </Button>
                            <Button type="submit" disabled={createSeoMutation.isPending} onClick={handleCreateSubmit}>
                                {createSeoMutation.isPending ? t("common.loading") : t("common.save")}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
                setIsEditDialogOpen(open);
                if (!open) {
                    resetForm();
                }
            }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("admin.seo.edit")}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleEditSubmit} className="space-y-4">
                        <div>
                            <Label htmlFor="edit-page">{t("admin.seo.page")} *</Label>
                            <Input
                                id="edit-page"
                                value={formData.page}
                                onChange={(e) => setFormData({ ...formData, page: e.target.value })}
                                placeholder={t("admin.seo.pagePlaceholder")}
                                required
                            />
                        </div>
                        <div>
                            <Label htmlFor="edit-title">{t("admin.seo.pageTitle")}</Label>
                            <Input
                                id="edit-title"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder={t("admin.seo.titlePlaceholder")}
                            />
                        </div>
                        <div>
                            <Label htmlFor="edit-meta_description">{t("admin.seo.metaDescription")}</Label>
                            <Textarea
                                id="edit-meta_description"
                                value={formData.meta_description}
                                onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                                placeholder={t("admin.seo.metaDescriptionPlaceholder")}
                                rows={3}
                            />
                        </div>
                        <div>
                            <Label htmlFor="edit-meta_keywords">{t("admin.seo.metaKeywords")}</Label>
                            <Input
                                id="edit-meta_keywords"
                                value={formData.meta_keywords}
                                onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
                                placeholder={t("admin.seo.metaKeywordsPlaceholder")}
                            />
                        </div>
                        <div>
                            <Label htmlFor="edit-meta_image">{t("admin.seo.metaImage")}</Label>
                            <Input
                                id="edit-meta_image"
                                value={formData.meta_image}
                                onChange={(e) => setFormData({ ...formData, meta_image: e.target.value })}
                                placeholder={t("admin.seo.metaImagePlaceholder")}
                            />
                        </div>
                        <div className="flex justify-between">
                            <div className="flex space-x-2">
                                <Button type="button" variant="outline" onClick={() => {
                                    setIsEditDialogOpen(false);
                                    resetForm();
                                }}>
                                    {t("common.cancel")}
                                </Button>
                                <Button type="submit" disabled={updateSeoMutation.isPending} onClick={handleEditSubmit}>
                                    {updateSeoMutation.isPending ? t("common.loading") : t("common.save")}
                                </Button>
                            </div>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
