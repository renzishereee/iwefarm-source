import OrderHistoryCard from "@/components/order/OrderHistoryCard";
import InfiniteScrollList from "@/components/ui/infinite-scroll-list";
import { ordersApi } from "@/lib/api";
import { Order } from "@/types/api";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

const OrderHistory = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    async function getProductsInfiniteQueryFn({ pageParam }) {
        const response = await ordersApi.getUserOrders({
            page: pageParam,
            limit: 10,
        });
        return {
            data: response.data.orders,
            pagination: response.data.pagination,
        };
    }

    return (
        <div className="min-h-screen bg-gradient-subtle">
            <div className="container mx-auto px-4 py-8">
                <div className="flex items-center gap-4 mb-8">
                    <h1 className="text-3xl font-bold">{t("orders.title")}</h1>
                </div>

                    <div className="grid gap-4">
                        <InfiniteScrollList
                            queryKey={["orders"]}
                            queryFn={getProductsInfiniteQueryFn}
                            renderItem={(order: Order) => <OrderHistoryCard key={order.id} order={order} />}
                            getItemKey={(order) => order.id.toString()}
                            gridClassName="grid grid-cols-1 gap-6"
                        />
                    </div>
            </div>
        </div>
    );
};

export default OrderHistory;
