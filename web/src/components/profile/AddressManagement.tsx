import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { authApi, usersApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Check, ChevronsUpDown, MapPin, Plus, Edit, Trash2, Star, MoreHorizontal } from "lucide-react";
import vietnamData from "@/constants/datasetVietNam.json";

type VietnamWard = {
    Type: string;
    Code: string;
    Name: string;
    FullName: string;
    Wards?: VietnamWard[];
};

type VietnamProvince = {
    Type: string;
    Code: string;
    Name: string;
    FullName: string;
    Wards?: VietnamWard[];
};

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

interface AddressManagementProps {
    compact?: boolean;
    onSelectAddress?: (address: Address) => void;
    selectedAddressId?: string;
}

type LocationOption = {
    code: string;
    name: string;
    rawName?: string;
    fullName?: string;
};

interface LocationComboboxProps {
    value: string;
    options: LocationOption[];
    placeholder: string;
    searchPlaceholder: string;
    emptyText: string;
    disabled?: boolean;
    onChange: (option: LocationOption) => void;
}

function LocationCombobox({ value, options, placeholder, searchPlaceholder, emptyText, disabled, onChange }: LocationComboboxProps) {
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.code === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                >
                    <span className={cn("truncate", !selected && "text-muted-foreground")}>{selected?.name || placeholder}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command
                    filter={(optionValue, search) => {
                        return optionValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0;
                    }}
                >
                    <CommandInput placeholder={searchPlaceholder} />
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.code}
                                    value={`${option.code} ${option.name} ${option.rawName || ""} ${option.fullName || ""}`}
                                    onSelect={() => {
                                        onChange(option);
                                        setOpen(false);
                                    }}
                                >
                                    <Check className={cn("mr-2 h-4 w-4", value === option.code ? "opacity-100" : "opacity-0")} />
                                    <span className="truncate">{option.name}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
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

export function AddressManagement({ compact = false, onSelectAddress, selectedAddressId }: AddressManagementProps) {
    const { t } = useTranslation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingAddress, setEditingAddress] = useState<Address | null>(null);
    const { user, isAuthenticated } = useAuth();
    const [formData, setFormData] = useState<Address>({
        name: "",
        phone: "",
        address: "",
        province_code: "",
        province_name: "",
        ward_code: "",
        ward_name: "",
        detail_address: "",
        is_default: false,
    });

    const provinces = useMemo<LocationOption[]>(() => {
        return (vietnamData as VietnamProvince[]).map((province) => ({
            code: province.Code,
            name: province.Name,
            rawName: province.Name,
            fullName: province.FullName,
        }));
    }, []);

    const wards = useMemo(() => {
        if (!formData.province_code) return [];
        const province = (vietnamData as VietnamProvince[]).find((p) => p.Code === formData.province_code);
        if (!province?.Wards) return [];

        const allWards: VietnamWard[] = [];

        province.Wards.forEach((item) => {
            if (item.Wards && item.Wards.length > 0) {
                allWards.push(...item.Wards);
            } else {
                allWards.push(item);
            }
        });

        return allWards;
    }, [formData.province_code]);

    const wardOptions = useMemo<LocationOption[]>(() => {
        return wards.map((ward) => ({
            code: ward.Code,
            name: ward.FullName || ward.Name,
            rawName: ward.Name,
            fullName: ward.FullName,
        }));
    }, [wards]);

    const handleProvinceChange = (province: LocationOption) => {
        setFormData({
            ...formData,
            province_code: province.code,
            province_name: province.rawName || province.name,
            ward_code: "",
            ward_name: "",
        });
    };

    const handleWardChange = (ward: LocationOption) => {
        setFormData({
            ...formData,
            ward_code: ward.code,
            ward_name: ward.rawName || ward.name,
        });
    };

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

    const updateProfileMutation = useMutationHooks(
        (updatedAddresses: Address[]) => {
            return usersApi.updateProfile({ address: JSON.stringify(updatedAddresses) });
        },
        {
            onSuccess: () => {
                setIsDialogOpen(false);
                setEditingAddress(null);
                resetForm();
                queryClient.invalidateQueries({ queryKey: ["user"] });
            },
            showToast: true,
        }
    );

    const resetForm = () => {
        setFormData({
            name: "",
            phone: "",
            address: "",
            province_code: "",
            province_name: "",
            ward_code: "",
            ward_name: "",
            detail_address: "",
            is_default: false,
        });
    };

    const handleOpenDialog = (address?: Address) => {
        if (address) {
            setEditingAddress(address);
            setFormData(address);
        } else {
            setEditingAddress(null);
            resetForm();
        }
        setIsDialogOpen(true);
    };

    const handleSave = () => {
        if (!formData.name || !formData.phone || !formData.province_code || !formData.ward_code || !formData.detail_address) {
            toast({
                title: t("common.error"),
                description: t("profile.address.validation.fillAllFields"),
                variant: "destructive",
            });
            return;
        }

        const addressString = `${formData.detail_address}, ${formData.ward_name}, ${formData.province_name}`;

        let updatedAddresses: Address[];

        if (editingAddress) {
            updatedAddresses = addresses.map((addr) => {
                if (addr.id === editingAddress.id) {
                    return { ...formData, address: addressString, id: editingAddress.id };
                } else {
                    return formData.is_default ? { ...addr, is_default: false } : addr;
                }
            });
        } else {
            const newAddress: Address = {
                ...formData,
                address: addressString,
                id: crypto.randomUUID(),
            };

            if (newAddress.is_default) {
                updatedAddresses = [...addresses.map((addr) => ({ ...addr, is_default: false })), newAddress];
            } else {
                updatedAddresses = [...addresses, newAddress];
            }
        }

        const cleanedAddresses = cleanupAddresses(updatedAddresses);
        updateProfileMutation.mutate(cleanedAddresses);
    };

    const handleDelete = (addressId: string) => {
        if (window.confirm(t("profile.address.confirmDelete"))) {
            const updatedAddresses = addresses.filter((addr) => addr.id !== addressId);
            updateProfileMutation.mutate(updatedAddresses);
            toast({
                title: t("common.success"),
                description: t("profile.address.success.deleted"),
            });
        }
    };

    const handleSetDefault = (addressId: string) => {
        const updatedAddresses = addresses.map((addr) => ({
            ...addr,
            is_default: addr.id === addressId,
        }));

        updateProfileMutation.mutate(updatedAddresses);
        toast({
            title: t("common.success"),
            description: t("profile.address.success.setDefault"),
        });
    };

    if (isLoading) {
        return <div className="text-center py-4">{t("common.loading")}</div>;
    }

    if (compact) {
        return (
            <div className="space-y-3">
                <Label className="text-sm font-medium">{t("profile.address.title")}</Label>

                {addresses.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground border rounded-lg">
                        <MapPin className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">{t("profile.address.noAddress")}</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {addresses.map((address: Address) => (
                            <div
                                key={address.id}
                                className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                                    selectedAddressId === address.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                                }`}
                                onClick={() => onSelectAddress?.(address)}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="font-medium text-sm">{address.name}</span>
                                            {address.is_default && (
                                                <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                                                    {t("profile.address.default")}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground mb-1">{address.phone}</p>
                                        <p className="text-sm">
                                            {address.detail_address}, {address.ward_name}, {address.province_name}
                                        </p>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenDialog(address);
                                                }}
                                            >
                                                <Edit className="h-4 w-4 mr-2" />
                                                {t("common.edit")}
                                            </DropdownMenuItem>
                                            {!address.is_default && (
                                                <DropdownMenuItem
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSetDefault(address.id!);
                                                    }}
                                                >
                                                    <Star className="h-4 w-4 mr-2" />
                                                    {t("profile.address.setDefault")}
                                                </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDelete(address.id!);
                                                }}
                                                className="text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                {t("common.delete")}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <Button variant="outline" size="sm" onClick={() => handleOpenDialog()} className="w-full">
                    <Plus className="h-4 w-4 mr-1" />
                    {t("profile.address.add")}
                </Button>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingAddress ? t("profile.address.editTitle") : t("profile.address.addTitle")}</DialogTitle>
                            <DialogDescription>{t("profile.address.dialogDesc")}</DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4">
                            <div>
                                <Label>{t("profile.address.fullName")}</Label>
                                <Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder={t("profile.address.fullNamePlaceholder")}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.phone")}</Label>
                                <Input
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder={t("profile.address.phonePlaceholder")}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.province")}</Label>
                                <LocationCombobox
                                    value={formData.province_code}
                                    options={provinces}
                                    placeholder={t("profile.address.selectProvince")}
                                    searchPlaceholder={t("profile.address.searchProvince", "Tìm tỉnh/thành...")}
                                    emptyText={t("profile.address.noProvinceFound", "Không tìm thấy tỉnh/thành")}
                                    onChange={handleProvinceChange}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.ward")}</Label>
                                <LocationCombobox
                                    value={formData.ward_code}
                                    options={wardOptions}
                                    placeholder={t("profile.address.selectWard")}
                                    searchPlaceholder={t("profile.address.searchWard", "Tìm phường/xã...")}
                                    emptyText={t("profile.address.noWardFound", "Không tìm thấy phường/xã")}
                                    disabled={!formData.province_code}
                                    onChange={handleWardChange}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.address")}</Label>
                                <Textarea
                                    value={formData.detail_address}
                                    onChange={(e) => setFormData({ ...formData, detail_address: e.target.value })}
                                    placeholder={t("profile.address.addressPlaceholder")}
                                    rows={3}
                                />
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="is_default_compact"
                                    checked={formData.is_default}
                                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                                    className="h-4 w-4"
                                />
                                <Label htmlFor="is_default_compact" className="cursor-pointer">
                                    {t("profile.address.setDefault")}
                                </Label>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                {t("common.cancel")}
                            </Button>
                            <Button onClick={handleSave} disabled={updateProfileMutation.isPending}>
                                {updateProfileMutation.isPending ? t("common.loading") : t("common.save")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    {t("profile.address.title")}
                </CardTitle>
                <CardDescription>{t("profile.address.description")}</CardDescription>
            </CardHeader>
            <CardContent>
                {addresses.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                        <MapPin className="h-16 w-16 mx-auto mb-4 opacity-50" />
                        <p>{t("profile.address.noAddress")}</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {addresses.map((address: Address) => (
                            <div key={address.id} className="border rounded-lg p-4">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                                            <span className="font-medium">{address.name}</span>
                                            <span className="text-sm text-muted-foreground">| {address.phone}</span>
                                            {address.is_default && (
                                                <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                                                    {t("profile.address.default")}
                                                </span>
                                            )}
                                        </div>

                                        <p className="text-sm">
                                            {address.detail_address}, {address.ward_name}, {address.province_name}
                                        </p>
                                    </div>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="sm">
                                                <MoreHorizontal className="h-4 w-4" />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => handleOpenDialog(address)}>
                                                <Edit className="h-4 w-4 mr-2" />
                                                {t("common.edit")}
                                            </DropdownMenuItem>
                                            {!address.is_default && (
                                                <DropdownMenuItem onClick={() => handleSetDefault(address.id!)}>
                                                    <Star className="h-4 w-4 mr-2" />
                                                    {t("profile.address.setDefault")}
                                                </DropdownMenuItem>
                                            )}
                                            <DropdownMenuItem onClick={() => handleDelete(address.id!)} className="text-destructive">
                                                <Trash2 className="h-4 w-4 mr-2" />
                                                {t("common.delete")}
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <Button onClick={() => handleOpenDialog()} className="w-full mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    {t("profile.address.add")}
                </Button>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editingAddress ? t("profile.address.editTitle") : t("profile.address.addTitle")}</DialogTitle>
                            <DialogDescription>{t("profile.address.dialogDesc")}</DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4">
                            <div>
                                <Label>{t("profile.address.fullName")}</Label>
                                <Input
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder={t("profile.address.fullNamePlaceholder")}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.phone")}</Label>
                                <Input
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    placeholder={t("profile.address.phonePlaceholder")}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.province")}</Label>
                                <LocationCombobox
                                    value={formData.province_code}
                                    options={provinces}
                                    placeholder={t("profile.address.selectProvince")}
                                    searchPlaceholder={t("profile.address.searchProvince", "Tìm tỉnh/thành...")}
                                    emptyText={t("profile.address.noProvinceFound", "Không tìm thấy tỉnh/thành")}
                                    onChange={handleProvinceChange}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.ward")}</Label>
                                <LocationCombobox
                                    value={formData.ward_code}
                                    options={wardOptions}
                                    placeholder={t("profile.address.selectWard")}
                                    searchPlaceholder={t("profile.address.searchWard", "Tìm phường/xã...")}
                                    emptyText={t("profile.address.noWardFound", "Không tìm thấy phường/xã")}
                                    disabled={!formData.province_code}
                                    onChange={handleWardChange}
                                />
                            </div>

                            <div>
                                <Label>{t("profile.address.address")}</Label>
                                <Textarea
                                    value={formData.detail_address}
                                    onChange={(e) => setFormData({ ...formData, detail_address: e.target.value })}
                                    placeholder={t("profile.address.addressPlaceholder")}
                                    rows={3}
                                />
                            </div>

                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="is_default_full"
                                    checked={formData.is_default}
                                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                                    className="h-4 w-4"
                                />
                                <Label htmlFor="is_default_full" className="cursor-pointer">
                                    {t("profile.address.setDefault")}
                                </Label>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                                {t("common.cancel")}
                            </Button>
                            <Button onClick={handleSave} disabled={updateProfileMutation.isPending}>
                                {updateProfileMutation.isPending ? t("common.loading") : t("common.save")}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardContent>
        </Card>
    );
}
