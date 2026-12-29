import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/lib/api";
import { useQuery } from "@tanstack/react-query";
import { Edit, MapPin } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AddressManagement } from "./AddressManagement";
import { useAuth } from "@/contexts/AuthContext";

interface Address {
    id?: string;
    name: string;
    phone: string;
    address: string;
    province_code: string;
    province_name: string;
    ward_code: string;
    ward_name: string;
    detail_address: string;
    is_default: boolean;
}

interface AddressSelectorProps {
    selectedAddress?: Address | null;
    onSelectAddress?: (address: Address) => void;
}

const cleanupAddresses = (addresses: Address[]): Address[] => {
    const unique = addresses.filter((addr, index, self) => {
        return (
            index ===
            self.findIndex(
                (a) =>
                    a.id === addr.id ||
                    (a.name === addr.name && a.phone === addr.phone && a.detail_address === addr.detail_address && a.ward_code === addr.ward_code)
            )
        );
    });

    const defaultAddresses = unique.filter((addr) => addr.is_default);
    if (defaultAddresses.length > 1) {
        unique.forEach((addr, index) => {
            if (addr.is_default && index > 0) {
                addr.is_default = false;
            }
        });
    }

    return unique;
};

export function AddressSelector({ selectedAddress, onSelectAddress }: AddressSelectorProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const { user, isAuthenticated } = useAuth();

    const { data: profileData, isLoading } = useQuery({
        queryKey: ["user"],
        queryFn: () => authApi.getProfile(),
        enabled: !!isAuthenticated,
    });

    const profile = profileData?.data;

    let addresses: Address[] = [];
    try {
        if (profile?.address && typeof profile.address === "string") {
            let raw = profile.address;
            try {
                addresses = JSON.parse(raw);
            } catch {
                if (raw.startsWith('"') && raw.endsWith('"')) {
                    raw = raw.slice(1, -1);
                    raw = raw.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
                    addresses = JSON.parse(raw);
                }
            }
        } else if (Array.isArray(profile?.address)) {
            addresses = profile.address;
        }
    } catch (error) {
        console.error("Failed to parse addresses:", error, "Raw address:", profile?.address);
        addresses = [];
    }

    addresses = cleanupAddresses(addresses);

    const defaultAddress = addresses.find((addr) => addr.is_default) || addresses[0];
    const displayAddress = selectedAddress || defaultAddress;

    const handleSelectAddress = (address: Address) => {
        onSelectAddress?.(address);
        setIsDialogOpen(false);
    };

    if (isLoading) {
        return <div className="text-center py-4">{t("common.loading")}</div>;
    }

    return (
        <div className="space-y-3">
            <Label className="text-sm font-medium">{t("profile.address.title")}</Label>

            {addresses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground border rounded-lg">
                    <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">{t("profile.address.noAddress")}</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => setIsDialogOpen(true)}>
                        {t("profile.address.add")}
                    </Button>
                </div>
            ) : (
                <div className="space-y-3">
                    <div className="border rounded-lg p-4 bg-primary/5 border-primary">
                        <div className="flex items-start justify-between">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <MapPin className="h-4 w-4 text-primary" />
                                    <span className="text-sm font-medium">{displayAddress?.name}</span>
                                    {displayAddress?.is_default && (
                                        <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                                            {t("profile.address.default")}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-muted-foreground mb-1">{displayAddress?.phone}</p>
                                <p className="text-sm text-gray-700">
                                    {displayAddress?.detail_address}, {displayAddress?.ward_name}, {displayAddress?.province_name}
                                </p>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)} className="ml-3">
                                <Edit className="h-3 w-3 mr-1" />
                                {t("profile.address.change")}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{t("profile.address.selectAddressTitle")}</DialogTitle>
                        <DialogDescription>{t("profile.address.selectAddressDesc")}</DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto mt-4">
                        <AddressManagement compact={true} onSelectAddress={handleSelectAddress} selectedAddressId={selectedAddress?.id} />
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
