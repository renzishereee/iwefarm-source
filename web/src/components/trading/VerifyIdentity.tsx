import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { documentsApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Loader2, Upload } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function VerifyIdentity({ onVerified }: { onVerified?: () => void }) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [formData, setFormData] = useState({
        id_number: "",
        type: "",
    });
    const [frontImage, setFrontImage] = useState<File | null>(null);
    const [behindImage, setBehindImage] = useState<File | null>(null);

    const { data: documentData, isLoading: checkingDocument } = useQuery({
        queryKey: ["user-document"],
        queryFn: () => documentsApi.getDocument(),
        retry: false,
    });

    const createMutation = useMutationHooks((data: FormData) => documentsApi.createDocument(data), {
        onSuccess: () => {
            if (onVerified) onVerified();
        },
        invalidateQueries: [["user-document"]],
        showToast: true,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.id_number || !formData.type || !frontImage || !behindImage) {
            toast({ title: t("wallet.trading.verify.missingInfo"), variant: "destructive" });
            return;
        }

        const data = new FormData();
        data.append("id_number", formData.id_number);
        data.append("type", formData.type);
        data.append("front_image", frontImage);
        data.append("behind_image", behindImage);

        createMutation.mutate(data);
    };

    if (checkingDocument) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-4 w-96" />
                </CardHeader>
            </Card>
        );
    }

    if (documentData?.data) {
        return (
            <Card className="border-green-300 bg-emerald-50/60 shadow-sm">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                        <CardTitle className="text-emerald-900">{t("wallet.trading.verify.verified")}</CardTitle>
                    </div>
                    <CardDescription className="text-emerald-800">{t("wallet.trading.verify.verifiedDesc")}</CardDescription>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <AlertCircle className="h-6 w-6 text-orange-600" />
                    <CardTitle>{t("wallet.trading.verify.title")}</CardTitle>
                </div>
                <CardDescription>{t("wallet.trading.verify.description")}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="type">{t("wallet.trading.verify.documentType")}</Label>
                        <Select value={formData.type} onValueChange={(value) => setFormData((prev) => ({ ...prev, type: value }))}>
                            <SelectTrigger>
                                <SelectValue placeholder={t("wallet.trading.verify.selectType")} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="cccd">{t("wallet.trading.verify.types.cccd")}</SelectItem>
                                <SelectItem value="driver-license">{t("wallet.trading.verify.types.driverLicense")}</SelectItem>
                                <SelectItem value="passport">{t("wallet.trading.verify.types.passport")}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="id_number">{t("wallet.trading.verify.idNumber")}</Label>
                        <Input
                            id="id_number"
                            placeholder={t("wallet.trading.verify.idNumberPlaceholder")}
                            value={formData.id_number}
                            onChange={(e) => setFormData((prev) => ({ ...prev, id_number: e.target.value }))}
                        />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="front_image">{t("wallet.trading.verify.frontImage")}</Label>
                            <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-primary transition-colors">
                                <input
                                    id="front_image"
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => setFrontImage(e.target.files?.[0] || null)}
                                />
                                <label htmlFor="front_image" className="cursor-pointer">
                                    {frontImage ? (
                                        <div className="space-y-2">
                                            <CheckCircle2 className="h-8 w-8 mx-auto text-green-600" />
                                            <p className="text-sm text-green-600">{frontImage.name}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                                            <p className="text-sm text-muted-foreground">{t("wallet.trading.verify.uploadImage")}</p>
                                        </div>
                                    )}
                                </label>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="behind_image">{t("wallet.trading.verify.behindImage")}</Label>
                            <div className="border-2 border-dashed rounded-lg p-4 text-center hover:border-primary transition-colors">
                                <input
                                    id="behind_image"
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => setBehindImage(e.target.files?.[0] || null)}
                                />
                                <label htmlFor="behind_image" className="cursor-pointer">
                                    {behindImage ? (
                                        <div className="space-y-2">
                                            <CheckCircle2 className="h-8 w-8 mx-auto text-green-600" />
                                            <p className="text-sm text-green-600">{behindImage.name}</p>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                                            <p className="text-sm text-muted-foreground">{t("wallet.trading.verify.uploadImage")}</p>
                                        </div>
                                    )}
                                </label>
                            </div>
                        </div>
                    </div>

                    <Button type="submit" disabled={createMutation.isPending} className="w-full bg-emerald-600 hover:bg-emerald-700">
                        {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        {t("wallet.trading.verify.submit")}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
