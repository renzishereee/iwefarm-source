import { PinVerification } from "@/components/security/PinVerification";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useMutationHooks } from "@/hooks/useMutationHooks";
import { usePinVerification } from "@/hooks/usePinVerification";
import { notificationsApi, productsApi, usersApi } from "@/lib/api";
import { MyPlant, Product, TransferHistoryItem } from "@/types/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Archive, History, Leaf, Plus, Search, Send, TreePine } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import PlantsListCard from "./PlantsListCard";
import TransferHistoryCard from "./TransferHistoryCard";
import usePinGuard from "@/components/security/usePinGuard";

const MyPlantsList = () => {
    const { t } = useTranslation();
    const { requestPin, pinDialog } = usePinGuard();
    const { isAuthenticated, user } = useAuth();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [selectedPlants, setSelectedPlants] = useState([]);
    const [transferKeyword, setTransferKeyword] = useState("");
    const [isTransferring, setIsTransferring] = useState(false);
    const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
    const [selectedUserForTransfer, setSelectedUserForTransfer] = useState(null);
    const [isSearchingManually, setIsSearchingManually] = useState(false);
    const [activeTab, setActiveTab] = useState("list");
    const [selectedAge, setSelectedAge] = useState<number | null>(null);
    const [viewMode, setViewMode] = useState<"age-list" | "plants-list">("age-list");

    const { isVerificationOpen, requirePin, handleVerificationSuccess, handleVerificationCancel } = usePinVerification();

    async function getMyPlantsInfiniteQueryFn({ pageParam }) {
        const response = await productsApi.getMyPlantsList({ age: selectedAge, page: pageParam, limit: 5 });
        return {
            data: response.data.products,
            pagination: response.data.pagination,
        };
    }

    const { data: getMyPlantsAgeList } = useQuery({
        queryKey: ["my-plants-age-list"],
        queryFn: async () => {
            const res = await productsApi.getMyPlantsAgeList();
            return res.data;
        },
        enabled: isAuthenticated,
    });

    async function getTransferHistoryInfiniteQueryFn({ pageParam }) {
        const response = await productsApi.getTransferHistory({ page: pageParam, limit: 5 });
        return {
            data: response.data.history,
            pagination: response.data.pagination,
        };
    }

    const {
        data: searchUsersData,
        isLoading: isSearchingUsers,
        refetch: searchUsers,
    } = useQuery({
        queryKey: ["search-users", transferKeyword],
        queryFn: () => usersApi.searchUsers({ keyword: transferKeyword }),
        enabled: false,
    });

    const transferPlant = useMutationHooks(
        (data: { plant_ids: number[]; to_user_id: number; pin?: string }) => productsApi.transferPlantToUser(data.plant_ids, data.to_user_id, data.pin),
        {
            invalidateQueries: ["my-plants", "transfer-history"],
            showToast: true,
        }
    );

    const handleSelectPlant = (plantId: number, checked: boolean) => {
        setSelectedPlants((prev) => (checked ? [...prev, plantId] : prev.filter((id) => id !== plantId)));
    };

    const handleUserSelect = (user: { id: number; email: string; name: string }) => {
        setSelectedUserForTransfer(user);
        setTransferKeyword(user.email || "");
    };

    const handleSearchUser = async () => {
        if ((transferKeyword || "").trim().length > 0) {
            setIsSearchingManually(true);
            try {
                await searchUsers();
            } catch (error) {
                console.error("Search failed:", error);
            } finally {
                setIsSearchingManually(false);
            }
        }
    };

    const handleEmailKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSearchUser();
        }
    };

    const handleTransferSelected = async () => {
        requirePin(async () => {
            let userToTransfer = selectedUserForTransfer;
            if (!userToTransfer && searchUsersData?.data) {
                const foundUser = searchUsersData.data;
                if (foundUser.id !== user?.id) {
                    userToTransfer = {
                        id: foundUser.id,
                        email: foundUser.email,
                        name: foundUser.full_name || foundUser.email,
                    };
                    setSelectedUserForTransfer(userToTransfer);
                }
            }

            if (!userToTransfer || selectedPlants.length === 0) return;
            setIsTransferring(true);
            try {
                const pin = await requestPin();
                if (pin === null) return;
                await transferPlant.mutateAsync({
                    plant_ids: selectedPlants,
                    to_user_id: userToTransfer.id,
                    ...(pin ? { pin } : {}),
                });

                try {
                    const plantNames = selectedPlants.length > 0 ? `${selectedPlants.length} cây` : "cây";
                    const notificationTitle =
                        selectedPlants.length === 1
                            ? t("notifications.plantTransfer.singleTitle")
                            : t("notifications.plantTransfer.multipleTitle", { count: selectedPlants.length });

                    const notificationBody =
                        selectedPlants.length === 1
                            ? t("notifications.plantTransfer.singleBody", {
                                  plantName: plantNames,
                                  senderName: user?.full_name || user?.email,
                              })
                            : t("notifications.plantTransfer.multipleBody", {
                                  count: selectedPlants.length,
                                  plantNames: plantNames,
                                  senderName: user?.full_name || user?.email,
                              });

                    await notificationsApi.sendToUser({
                        user_id: userToTransfer.id,
                        title: notificationTitle,
                        body: notificationBody,
                        data: {
                            type: "plant_transfer",
                            plant_ids: selectedPlants,
                            from_user_id: user?.id,
                            transfer_count: selectedPlants.length,
                        },
                    });

                    console.log("Notification sent successfully to recipient");
                } catch (notificationError) {
                    console.error("Failed to send notification:", notificationError);
                }

                setSelectedPlants([]);
                setTransferKeyword("");
                setSelectedUserForTransfer(null);
                setIsTransferModalOpen(false);
            } catch (error) {
                console.error("Transfer failed:", error);
            } finally {
                setIsTransferring(false);
            }
        });
    };
    const handleAgeCardClick = (age: number) => {
        setSelectedAge(age);
        setViewMode("plants-list");
    };

    const handleBackToAgeList = () => {
        setViewMode("age-list");
        setSelectedAge(null);
        setSelectedPlants([]);
    };

    const renderPlantsList = () => {
        if (viewMode === "age-list") {
            if (!getMyPlantsAgeList || getMyPlantsAgeList.length === 0) {
                return (
                    <div className="text-center py-12">
                        <TreePine className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <h3 className="text-lg font-semibold mb-2">{t("wallet.myPlantsList.noProductsTitle")}</h3>
                        <p className="text-muted-foreground mb-4">{t("wallet.myPlantsList.noProductsDesc")}</p>
                    </div>
                );
            }

            return (
                <div>
                    {getMyPlantsAgeList && getMyPlantsAgeList.length > 0 && (
                        <div className="mb-6">
                            <div className="flex items-center gap-2 mb-4">
                                <span className="text-sm font-medium text-muted-foreground">
                                    {t("wallet.myPlantsList.filterByAge", "Lọc theo tuổi:")}
                                </span>
                            </div>
                            <div className="space-y-3">
                                {getMyPlantsAgeList.map((ageItem) => (
                                    <Card
                                        key={ageItem.age}
                                        className="cursor-pointer transition-all hover:shadow-md hover:bg-muted/50 border-0 bg-slate-50"
                                        onClick={() => handleAgeCardClick(ageItem.age)}
                                    >
                                        <CardContent className="p-4 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="flex-col w-24 h-24 rounded-md bg-green-100 flex items-center justify-center">
                                                    <Leaf className="w-6 h-6 text-green-600" />
                                                    <span className="text-xs">
                                                        {t("wallet.myPlantsList.age", {
                                                            age: ageItem.age,
                                                        })}
                                                    </span>
                                                </div>

                                                <div className="flex flex-col">
                                                    <span className="text-sm font-bold text-green-600">
                                                        {t("wallet.myPlantsList.ageYearsTitle", {
                                                            count: ageItem.age,
                                                            defaultValue: `Cây ${ageItem.age} năm tuổi`,
                                                        })}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground pt-2">
                                                        <Archive className="inline-block mr-1 h-4 w-4" />
                                                        {t("wallet.myPlantsList.totalPlants", {
                                                            count: ageItem.total_stock,
                                                            defaultValue: `${ageItem.total_stock} cây`,
                                                        })}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <svg
                                                    className="w-5 h-5 text-muted-foreground flex-shrink-0"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                </svg>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div>
                <div className="mb-4">
                    <Button variant="outline" onClick={handleBackToAgeList} className="gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        {t("wallet.myPlantsList.backToAgeList", "Quay lại chọn tuổi")}
                    </Button>
                </div>

                {selectedAge !== null && (
                    <div className="mb-4">
                        <h3 className="text-xl font-bold text-primary">
                            {t("wallet.myPlantsList.ageYearsTitle", {
                                count: selectedAge,
                                defaultValue: `Cây ${selectedAge} năm tuổi`,
                            })}
                        </h3>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 mb-4">
                    <div className="flex-1 flex gap-2 items-center flex-wrap">
                        <span className="font-medium text-sm sm:text-base">{t("wallet.myPlantsList.selectLabel")}</span>
                        {selectedPlants.length > 0 && (
                            <span className="text-green-600 font-semibold text-sm sm:text-base">
                                {t("wallet.myPlantsList.selectedCount", { count: selectedPlants.length })}
                            </span>
                        )}
                    </div>
                    <Dialog open={isTransferModalOpen} onOpenChange={setIsTransferModalOpen}>
                        <DialogTrigger asChild>
                            <Button variant="default" disabled={selectedPlants.length === 0} className="w-full sm:w-auto">
                                <Send className="h-4 w-4 mr-2" />
                                {t("wallet.myPlantsList.transfer", { count: selectedPlants.length })}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md mx-4 max-w-[calc(100vw-2rem)]">
                            <DialogHeader>
                                <DialogTitle className="text-lg">{t("wallet.myPlantsList.transferModalTitle")}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div className="p-3 bg-muted/50 rounded-lg">
                                    <p className="text-sm font-medium">
                                        {t("wallet.myPlantsList.selectedPlantsInfo")} <span className="text-primary">{selectedPlants.length}</span>
                                    </p>
                                </div>

                                <div>
                                    <label className="text-sm font-medium">{t("wallet.myPlantsList.emailAndPhoneLabel")}</label>
                                    <div className="flex flex-col sm:flex-row gap-2 mt-1">
                                        <Input
                                            type="email"
                                            placeholder={t("wallet.myPlantsList.emailAndPhonePlaceholder")}
                                            value={transferKeyword}
                                            onChange={(e) => {
                                                setTransferKeyword(e.target.value);
                                                setSelectedUserForTransfer(null);
                                            }}
                                            onKeyPress={handleEmailKeyPress}
                                            className="flex-1"
                                        />
                                        <Button
                                            onClick={handleSearchUser}
                                            disabled={!(transferKeyword || "").trim() || isSearchingUsers || isSearchingManually}
                                            size="sm"
                                            className="w-full sm:w-auto"
                                        >
                                            {isSearchingUsers || isSearchingManually ? (
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                            ) : (
                                                <Search className="h-4 w-4" />
                                            )}
                                        </Button>
                                    </div>

                                    {searchUsersData?.data && !selectedUserForTransfer && (
                                        <div className="mt-2 border rounded-lg max-h-32 sm:max-h-40 overflow-y-auto">
                                            {searchUsersData.data.id !== user?.id && (
                                                <div
                                                    className="p-3 hover:bg-muted/50 cursor-pointer border-b last:border-b-0"
                                                    onClick={() =>
                                                        handleUserSelect({
                                                            id: searchUsersData.data.id,
                                                            email: searchUsersData.data.email,
                                                            name: searchUsersData.data.full_name || searchUsersData.data.email,
                                                        })
                                                    }
                                                >
                                                    <div className="font-medium text-sm">
                                                        {searchUsersData.data.full_name || searchUsersData.data.email}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground truncate">{searchUsersData.data.email}</div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {(transferKeyword || "").length > 0 && !searchUsersData?.data && !isSearchingUsers && !isSearchingManually && (
                                        <div className="mt-2 p-2 border rounded-lg text-center text-sm text-muted-foreground">
                                            {t("wallet.myPlantsList.notFound")}
                                        </div>
                                    )}
                                </div>

                                {selectedUserForTransfer && (
                                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex-1 min-w-0">
                                                <div className="font-medium text-green-800 text-sm truncate">
                                                    {selectedUserForTransfer.name || selectedUserForTransfer.email}
                                                </div>
                                                <div className="text-xs text-green-600 truncate">{selectedUserForTransfer.email}</div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => {
                                                    setSelectedUserForTransfer(null);
                                                    setTransferKeyword("");
                                                }}
                                                className="flex-shrink-0 h-6 w-6 p-0"
                                            >
                                                ✕
                                            </Button>
                                        </div>
                                    </div>
                                )}

                                {selectedUserForTransfer && selectedPlants.length > 0 && (
                                    <div className="p-3 bg-muted/50 rounded-lg">
                                        <p className="text-sm font-medium mb-1">{t("wallet.myPlantsList.summaryTitle")}</p>
                                        <p className="text-sm">
                                            {t("wallet.myPlantsList.receiver")}{" "}
                                            <span className="font-medium truncate">
                                                {selectedUserForTransfer.name || selectedUserForTransfer.email}
                                            </span>
                                        </p>
                                        <p className="text-sm">
                                            {t("wallet.myPlantsList.countLabel")}
                                            <span className="text-primary font-medium">{selectedPlants.length}</span>
                                        </p>
                                    </div>
                                )}

                                <div className="flex flex-col sm:flex-row gap-2 pt-4">
                                    <Button
                                        onClick={handleTransferSelected}
                                        className="flex-1 order-1 sm:order-none"
                                        disabled={
                                            isTransferring || (!selectedUserForTransfer && !searchUsersData?.data) || selectedPlants.length === 0
                                        }
                                    >
                                        {isTransferring ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                                {t("wallet.myPlantsList.transferring")}
                                            </>
                                        ) : (
                                            <>
                                                <Send className="h-4 w-4 mr-2" />
                                                {t("wallet.myPlantsList.transfer")}
                                            </>
                                        )}
                                    </Button>
                                    <Button variant="outline" onClick={() => setIsTransferModalOpen(false)} className="flex-1">
                                        {t("wallet.myPlantsList.cancel")}
                                    </Button>
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>

                {viewMode === "plants-list" && selectedAge !== null && (
                    <InfiniteScrollList
                        queryKey={["my-plants", selectedAge]}
                        queryFn={getMyPlantsInfiniteQueryFn}
                        renderItem={(item: MyPlant) => (
                            <PlantsListCard
                                key={item.id}
                                tree={item}
                                selectedPlants={selectedPlants}
                                handleSelectPlant={handleSelectPlant}
                            />
                        )}
                        getItemKey={(item: MyPlant) => item.id}
                        gridClassName="space-y-6"
                        emptyStateComponent={
                            <div className="text-center py-12">
                                <History className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                                <h3 className="text-lg font-semibold mb-2">{t("wallet.myPlantsList.noPlantsTitle")}</h3>
                                <p className="text-muted-foreground mb-4">{t("wallet.myPlantsList.noPlantsDesc")}</p>
                            </div>
                        }
                    />
                )}
            </div>
        );
    };

    return (
        <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <TreePine className="h-5 w-5" />
                            {t("wallet.myPlantsList.title")}
                        </CardTitle>
                        <Button variant="outline" onClick={() => navigate("/products")}>
                            <Plus className="h-4 w-4 mr-2" />
                            {t("wallet.myPlantsList.buyMore")}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="list" className="flex items-center gap-2">
                                <TreePine className="h-4 w-4" />
                                {t("wallet.myPlantsList.title")}
                            </TabsTrigger>
                            <TabsTrigger value="history" className="flex items-center gap-2">
                                <History className="h-4 w-4" />
                                {t("wallet.myPlantsList.transferHistory")}
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="list" className="mt-6">
                            {renderPlantsList()}
                        </TabsContent>
                        <TabsContent value="history" className="mt-6">
                            <InfiniteScrollList
                                queryKey={["transfer-history"]}
                                queryFn={getTransferHistoryInfiniteQueryFn}
                                renderItem={(item: TransferHistoryItem) => <TransferHistoryCard item={item} />}
                                getItemKey={(item: TransferHistoryItem) => item.id}
                                gridClassName="space-y-4"
                                emptyStateComponent={
                                    <div className="text-center py-12">
                                        <History className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                                        <h3 className="text-lg font-semibold mb-2">{t("wallet.myPlantsList.noHistoryTitle")}</h3>
                                        <p className="text-muted-foreground mb-4">{t("wallet.myPlantsList.noHistoryDesc")}</p>
                                    </div>
                                }
                            />
                        </TabsContent>
                    </Tabs>

                    <PinVerification
                        isOpen={isVerificationOpen}
                        onOpenChange={handleVerificationCancel}
                        onSuccess={handleVerificationSuccess}
                        title={t("security.pin.verification.transferPlant")}
                        description={t("security.pin.verification.transferPlantDesc")}
                    />

                </CardContent>
            </Card>
            {pinDialog}
        </motion.div>
    );
};

export default MyPlantsList;
