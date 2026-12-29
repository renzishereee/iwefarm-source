import { SeoSetting } from "./../types/api";
import axios, { AxiosInstance, AxiosResponse } from "axios";
import { AuthResponse, LoginCredentials, RegisterData } from "@/types/auth";
import { ApiResponse, ProductsResponse, EmailVerificationData, EmailVerificationResponse, Bed, BedsListResponse } from "@/types/api";

const envApiUrl = import.meta.env.VITE_API_URL;
if (!envApiUrl) {
  console.warn('⚠️ VITE_API_URL is not set. API calls will fail. Set it in .env or environment.');
}
export const API_BASE_URL = envApiUrl || '';

const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        "Content-Type": "application/json",
    },
});

type UpdateOrderPayload = {
    status?: string;
    payment_method_id?: number;
    delivery_status?: string;
};

export type AIChatMessage = {
    id: string | number;
    role: "user" | "assistant";
    content: string;
    created_at?: string;
};

const PUBLIC_AUTH_ENDPOINTS = [
    "/user/login",
    "/user/register",
    "/user/login-phone",
    "/user/login-phone-password",
    "/user/register-phone",
    "/user/verify-email-otp",
    "/user/resend-email-verification",
    "/user/send-password-reset-otp",
    "/user/verify-password-reset-otp",
];

const getHeaderValue = (headers: any, key: string): string => {
    if (!headers) return "";
    if (typeof headers.get === "function") {
        return headers.get(key) || headers.get(key.toLowerCase()) || "";
    }
    return headers[key] || headers[key.toLowerCase()] || "";
};

const getBearerToken = (headers: any): string => {
    const authorization = getHeaderValue(headers, "Authorization");
    if (typeof authorization !== "string") return "";
    return authorization.replace(/^Bearer\s+/i, "").trim();
};

const getRequestPath = (url?: string): string => {
    if (!url) return "";
    try {
        const parsedUrl = new URL(url, API_BASE_URL || window.location.origin);
        return parsedUrl.pathname.replace(/^\/api/, "");
    } catch {
        return url.split("?")[0].replace(/^\/api/, "");
    }
};

const isPublicAuthEndpoint = (path: string): boolean => {
    return PUBLIC_AUTH_ENDPOINTS.some((endpoint) => path.endsWith(endpoint));
};

export const getTokenExpiry = (token?: string | null): number | null => {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    try {
        const json = decodeURIComponent(
            atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );
        const payload = JSON.parse(json);
        return typeof payload.exp === "number" ? payload.exp * 1000 : null;
    } catch {
        return null;
    }
};

export const isTokenExpired = (token?: string | null): boolean => {
    const expiry = getTokenExpiry(token);
    if (expiry === null) return false;
    return Date.now() >= expiry;
};

export const clearAuthStorage = () => {
    localStorage.removeItem("auth_user");
    localStorage.removeItem("auth_token");
    window.dispatchEvent(new Event("auth:logout"));
};

const stripAuthHeader = (headers: any) => {
    if (!headers) return;
    if (typeof headers.delete === "function") {
        headers.delete("Authorization");
    } else {
        delete headers.Authorization;
        delete headers.authorization;
    }
};

const shouldClearAuthOnUnauthorized = (error: any): boolean => {
    if (error.response?.status !== 401) return false;

    const path = getRequestPath(error.config?.url);
    if (isPublicAuthEndpoint(path)) return false;

    const requestToken = getBearerToken(error.config?.headers);
    if (!requestToken) return false;

    const currentToken = localStorage.getItem("auth_token") || "";
    if (currentToken && requestToken !== currentToken) return false;

    const message = String(error.response?.data?.message || "").toLowerCase();
    return (
        message.includes("token") ||
        message.includes("hết hạn") ||
        message.includes("không có token") ||
        message.includes("truy cập bị từ chối") ||
        message.includes("vô hiệu hóa") ||
        message.includes("invalid") ||
        message.includes("expired") ||
        path.endsWith("/user/profile")
    );
};

api.interceptors.request.use(
    (config) => {
        const path = getRequestPath(config.url);

        if (isPublicAuthEndpoint(path)) {
            stripAuthHeader(config.headers);
            return config;
        }

        const token = localStorage.getItem("auth_token");
        if (token) {
            if (isTokenExpired(token)) {
                clearAuthStorage();
                stripAuthHeader(config.headers);
                return config;
            }
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    (response: AxiosResponse) => {
        return response;
    },
    (error) => {
        if (shouldClearAuthOnUnauthorized(error)) {
            localStorage.removeItem("auth_user");
            localStorage.removeItem("auth_token");
            window.dispatchEvent(new Event("auth:logout"));
        }
        return Promise.reject(error);
    }
);

interface ApiResponseWrapper<T> {
    data: T;
    message?: string;
    success?: boolean;
}

export const authApi = {
    login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
        const response = await api.post("/user/login", credentials);
        return response.data;
    },

    register: async (data: RegisterData): Promise<AuthResponse> => {
        const response = await api.post("/user/register", data);
        return response.data;
    },

    registerWithPhone: async (data: {
        phone: string;
        otp: string;
        full_name: string;
        referral_code?: string;
        gender?: string;
        dob?: string;
        address?: any;
        bio?: string;
    }): Promise<AuthResponse> => {
        const response = await api.post("/user/register-phone", data);
        return response.data;
    },

    sendLoginOtp: async (phone: string): Promise<ApiResponseWrapper<null>> => {
        const response = await api.post("/user/send-login-otp", { phone });
        return response.data;
    },

    loginWithPhone: async (data: { phone: string; otp: string }): Promise<AuthResponse> => {
        const response = await api.post("/user/login-phone", data);
        return response.data;
    },

    loginWithPhonePassword: async (data: { phone: string; password: string }): Promise<AuthResponse> => {
        const response = await api.post("/user/login-phone-password", data);
        return response.data;
    },

    verifyEmailOtp: async (data: EmailVerificationData): Promise<EmailVerificationResponse> => {
        const response = await api.post("/user/verify-email-otp", data);
        return response.data;
    },

    resendEmailOtp: async (email: string): Promise<ApiResponseWrapper<null>> => {
        const response = await api.post("/user/resend-email-verification", { email });
        return response.data;
    },

    getProfile: async () => {
        const response = await api.get("/user/profile");
        return response.data;
    },

    getProfileWithToken: async (token: string) => {
        const response = await api.get("/user/profile", {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });
        return response.data;
    },

    registerFCMToken: async (fcm_token: string) => {
        const response = await api.post("/notifications/fcm-token", { fcm_token: fcm_token });
        return response.data;
    },

    removeFCMToken: async () => {
        const response = await api.delete("/notifications/fcm-token");
        return response.data;
    },

    sendPasswordResetOTP: async (email: string): Promise<ApiResponseWrapper<{ email: string; expiryTime: string }>> => {
        const response = await api.post("/user/send-password-reset-otp", { email });
        return response.data;
    },

    verifyPasswordResetOTP: async (data: {
        email: string;
        otp: string;
        new_password: string;
        confirm_password: string;
    }): Promise<ApiResponseWrapper<null>> => {
        const response = await api.post("/user/verify-password-reset-otp", data);
        return response.data;
    },

    resendEmailVerification: async (email: string): Promise<ApiResponseWrapper<{ email: string; expiryTime: string }>> => {
        const response = await api.post("/user/resend-email-verification", { email });
        return response.data;
    },
};

export const aiChatApi = {
    sendMessage: async (data: { message: string; session_id?: string | null; source?: "web" | "app" | "admin" }) => {
        const response = await api.post(
            "/ai-chat/message",
            {
                message: data.message,
                source: data.source || "web",
                ...(data.session_id ? { session_id: data.session_id } : {}),
            },
            { timeout: 35000 }
        );
        return response.data;
    },

    getSessionMessages: async (sessionId: string) => {
        const response = await api.get(`/ai-chat/sessions/${sessionId}/messages`, { timeout: 35000 });
        return response.data;
    },
};

export const productsApi = {
    getDetailsByCode: async (code: string) => {
        const response = await api.get(`/products/${code}/code`);
        return response.data;
    },

    getProducts: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        is_active?: boolean;
        approval_status?: string;
        category_id?: number;
    }): Promise<ApiResponse<ProductsResponse>> => {
        const response = await api.get("/products", { params });
        return response.data;
    },
    getAgeList: async () => {
        const response = await api.get("/products/ages/list");
        return response.data;
    },
    getAllProduct: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        is_active?: boolean;
        approval_status?: string;
        category_id?: number;
    }): Promise<ApiResponse<ProductsResponse>> => {
        const response = await api.get("/products/admin/get", { params });
        return response.data;
    },

    getAllProductUnSold: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        is_active?: boolean;
        approval_status?: string;
        category_id?: number;
    }): Promise<ApiResponse<ProductsResponse>> => {
        const response = await api.get("/products/admin/unsold", { params });
        return response.data;
    },

    getAllProductSold: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        is_active?: boolean;
        approval_status?: string;
        category_id?: number;
    }): Promise<ApiResponse<ProductsResponse>> => {
        const response = await api.get("/products/admin/sold", { params });
        return response.data;
    },

    getProduct: async (slug: string) => {
        const response = await api.get(`/products/${slug}`);
        return response.data;
    },

    getProductFeature: async (params) => {
        const response = await api.get(`processed-ginseng-products/featured`, { params });
        return response.data;
    },
    getGinsengProduct: async (params) => {
        const response = await api.get(`processed-ginseng-products`, { params });
        return response.data;
    },
    getProcessedGinsengFeatured: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get(`processed-ginseng-products/featured`, { params });
        return response.data;
    },

    getProcessedGinsengProducts: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get(`processed-ginseng-products/admin/list`, { params });
        return response.data;
    },

    getProcessedGinsengProductById: async (slug) => {
        const response = await api.get(`processed-ginseng-products/${slug}`);
        return response.data;
    },

    getProcessedGinsengProductsByProvider: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/processed-ginseng-products/provider/list`, { params });
        return response.data;
    },

    getOneProcessedGinsengProductByProvider: async (id: number) => {
        const response = await api.get(`/processed-ginseng-products/provider/${id}`);
        return response.data;
    },

    createProcessedGinsengProductForm: async (formData: FormData) => {
        const response = await api.post("/processed-ginseng-products", formData, { headers: { "Content-Type": "multipart/form-data" } });
        return response.data;
    },

    updateProcessedGinsengProductForm: async (id: number, formData: FormData) => {
        const response = await api.put(`/processed-ginseng-products/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
        return response.data;
    },

    deleteProcessedGinsengProduct: async (id: number) => {
        const response = await api.delete(`/processed-ginseng-products/${id}`);
        return response.data;
    },
    getProviderProducts: async (params?: {
        page?: number;
        limit?: number;
        search?: string;
        type?: string;
        is_active?: boolean;
        approval_status?: string;
    }) => {
        const response = await api.get("/products/provider/list", { params });
        return response.data;
    },

    getProviderProduct: async (id: number) => {
        const response = await api.get(`/products/provider/${id}`);
        return response.data;
    },

    createProduct: async (productData) => {
        const response = await api.post("/products", productData);
        return response.data;
    },

    updateProduct: async (id: number, productData: any) => {
        const response = await api.put(`/products/${id}`, productData);
        return response.data;
    },

    createProductForm: async (formData: FormData) => {
        const response = await api.post("/products", formData, { headers: { "Content-Type": undefined } as any });
        return response.data;
    },

    updateProductForm: async (id: number, formData: FormData) => {
        const response = await api.put(`/products/${id}`, formData, { headers: { "Content-Type": undefined } as any });
        return response.data;
    },

    deleteProduct: async (id: number) => {
        const response = await api.delete(`/products/${id}`);
        return response.data;
    },

    updateProductApproval: async (id: number, payload: { approval_status: "approved" | "rejected"; rejection_reason?: string }) => {
        const response = await api.patch(`/products/admin/${id}/approval`, payload);
        return response.data;
    },

    getMyPlantsList: async (params?: { age?: number; page?: number; limit?: number }) => {
        const response = await api.get("/products/my-plants/list", { params });
        return response.data;
    },
    getCurrentPriceByBirthDate: async (birthDate: string) => {
        const response = await api.get("/price-schedule/current", { params: { birth_date: birthDate } });
        return response.data;
    },
    getMyPlantsAgeList: async () => {
        const response = await api.get("/products/my-plants/ages");
        return response.data;
    },
    getMyPlantsDetails: async (slug: string) => {
        const response = await api.get(`/products/my-plants/${slug}/details`);
        return response.data.data;
    },
    transferPlantToUser: async (plant_ids: number[], toUserId: number, pin?: string) => {
        const response = await api.post(`/products/my-plants/transfer-multi`, { product_ids: plant_ids, to_user_id: toUserId, ...(pin ? { pin } : {}) });
        return response.data;
    },

    harvestMyPlant: async (
        plantId: number,
        data: { customer_name: string; customer_phone: string; customer_email?: string; shipping_address: string; shipping_fee?: number; note?: string }
    ) => {
        const response = await api.post(`/products/my-plants/${plantId}/harvest`, data);
        return response.data;
    },

    getTransferHistory: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/products/my-plants/transfer-history`, { params });
        return response.data;
    },

    getProductTransferHistoryAdmin: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get(`/products/admin/transfer-history`, { params });
        return response.data;
    },

    getAvailableCells: async (params: { garden_id?: number; bed_id?: number }) => {
        const response = await api.get(`/products/available-cells/all`, { params });
        return response.data;
    },

    getGardensForProductAge: async (params: { status: string; birth_date: string; age: number }) => {
        const response = await api.get(`/products/search/gardens`, { params });
        return response.data;
    },

    getBedsForProductAge: async (params: { garden_id: number; status: string; birth_date: string; age: number }) => {
        const response = await api.get(`/products/search/beds`, { params });
        return response.data;
    },

    assignCells: async (assignment: { product_ids: number[]; cell_ids: number[] }) => {
        const response = await api.post(`/products/assign-cells`, assignment);
        return response.data;
    },

    getBedStatuses: async () => {
        const response = await api.get(`/products/search/bed-statuses`);
        return response.data;
    },

    getBedBirthDates: async () => {
        const response = await api.get(`/products/search/bed-birth-dates`);
        return response.data;
    },
};

export const productServiceApi = {
    getAll: async (params?: {
        page?: number;
        limit?: number;
        status?: string;
        service_type?: string;
        user_id?: number;
        product_id?: number;
        search?: string;
    }) => {
        const response = await api.get(`/product-services/admin/all`, { params });
        return response.data;
    },

    checkExpiring: async () => {
        const response = await api.post(`/product-services/admin/check-expiring`);
        return response.data;
    },

    getHistory: async (serviceId: number) => {
        const response = await api.get(`/product-services/${serviceId}/history`);
        return response.data;
    },
};

export const gardensApi = {
    getGardens: async (params?: { page?: number; limit?: number; search?: string; user_id?: number }) => {
        const response = await api.get("/gardens", { params });
        return response.data;
    },

    getGarden: async (id: number) => {
        const response = await api.get(`/gardens/${id}`);
        return response.data;
    },

    getProviderGardens: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/gardens/provider/my-gardens", { params });
        return response.data;
    },

    getProviderGarden: async (id: number) => {
        const response = await api.get(`/gardens/provider/${id}`);
        return response.data;
    },

    createGarden: async (gardenData) => {
        const response = await api.post("/gardens", gardenData);
        return response.data;
    },

    createGardenForm: async (formData: FormData) => {
        const response = await api.post("/gardens", formData, { headers: { "Content-Type": undefined } as any, timeout: 60000 });
        return response.data;
    },

    updateGardenForm: async (id: number, formData: FormData) => {
        const response = await api.put(`/gardens/${id}`, formData, { headers: { "Content-Type": undefined } as any, timeout: 60000 });
        return response.data;
    },

    updateGarden: async (id: number, gardenData) => {
        const response = await api.put(`/gardens/${id}`, gardenData);
        return response.data;
    },

    deleteGarden: async (id: number) => {
        const response = await api.delete(`/gardens/${id}`);
        return response.data;
    },
};

export const cellsApi = {
    getCells: async (params?: { page?: number; limit?: number; bed_id?: number; garden_id?: number; search?: string }) => {
        const response = await api.get("/cells", { params });
        return response.data;
    },

    getCell: async (id: number) => {
        const response = await api.get(`/cells/${id}`);
        return response.data;
    },

    createCell: async (cellData: any) => {
        const response = await api.post("/cells", cellData);
        return response.data;
    },

    createMultipleCells: async (cellsData: any[]) => {
        const response = await api.post("/cells/bulk", { cells: cellsData });
        return response.data;
    },

    createCellsForBed: async (payload: { bed_id: number; count: number }) => {
        const response = await api.post("/cells/bulk", payload);
        return response.data;
    },

    updateCell: async (id: number, cellData: any) => {
        const response = await api.put(`/cells/${id}`, cellData);
        return response.data;
    },

    deleteCell: async (id: number) => {
        const response = await api.delete(`/cells/${id}`);
        return response.data;
    },
};

export const cartApi = {
    getCart: async () => {
        const response = await api.get("/cart");
        return response.data;
    },

    addItem: async (
        item_id: number,
        quantity: number = 1,
        item_type: string,
        care_fee_option_id?: number | null,
        insurance_fee_option_id?: number | null
    ) => {
        const payload: any = { item_id, quantity, item_type };
        if (care_fee_option_id) payload.care_fee_option_id = care_fee_option_id;
        if (insurance_fee_option_id) payload.insurance_fee_option_id = insurance_fee_option_id;

        const response = await api.post("/cart/add", payload);
        return response.data;
    },

    updateItem: async (itemId: number, quantity: number, careFeeOptionId?: number | null, insuranceFeeOptionId?: number | null) => {
        const payload: any = { quantity };
        if (careFeeOptionId !== undefined) payload.care_fee_option_id = careFeeOptionId;
        if (insuranceFeeOptionId !== undefined) payload.insurance_fee_option_id = insuranceFeeOptionId;

        const response = await api.put(`/cart/item/${itemId}`, payload);
        return response.data;
    },

    removeItem: async (itemId: number) => {
        const response = await api.delete(`/cart/item/${itemId}`);
        return response.data;
    },

    clearCart: async () => {
        const response = await api.delete("/cart/clear");
        return response.data;
    },
};

export const ordersApi = {
    createOrderFromCart: async (orderData: {
        cart_item_ids: number[];
        shipping_address: string;
        shipping_fee: number;
        customer_name?: string;
        customer_email?: string;
        customer_phone?: string;
        note?: string;
        payment_method_id?: number;
        terms_accepted?: boolean;
    }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để đặt hàng");
        }

        const response = await api.post("/orders/from-cart-items", orderData);
        return response.data;
    },

    createOrderFromProduct: async (orderData: {
        product_id: number;
        quantity: number;
        payment_method_id: number;
        shipping_address?: string;
        customer_name?: string;
        customer_email?: string;
        customer_phone?: string;
        care_fee_option_id?: number;
        insurance_fee_option_id?: number;
        terms_accepted?: boolean;
    }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để đặt hàng");
        }

        const response = await api.post("/orders/from-product", orderData);
        return response.data;
    },
    createOrderFromProductGinseng: async (orderData: {
        product_id?: number;
        processed_ginseng_product_id?: number;
        quantity: number;
        payment_method_id: number;
        shipping_address?: string;
        customer_name?: string;
        customer_email?: string;
        customer_phone?: string;
        care_fee_option_id?: number;
        insurance_fee_option_id?: number;
    }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để đặt hàng");
        }

        const response = await api.post("/orders/from-processed-ginseng", orderData);
        return response.data;
    },
    getOrders: async (params?: {
        page?: number;
        limit?: number;
        status?: string;
        type?: string;
        order_no?: string;
        start_date?: string;
        end_date?: string;
    }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để xem đơn hàng");
        }

        const response = await api.get("/orders/admin", { params });
        return response.data;
    },
    exportInvoicesPdf: async (params?: {
        status?: string;
        type?: string;
        order_no?: string;
        start_date?: string;
        end_date?: string;
    }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để xuất hóa đơn");
        }

        const response = await api.get("/orders/admin/export-invoices", {
            params,
            responseType: "blob",
        });

        const url = window.URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `hoa-don-don-hang-${new Date().toISOString().split("T")[0]}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);

        return response.data;
    },
    getUserOrders: async (params?: { page?: number; limit?: number }) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để xem đơn hàng");
        }
        const response = await api.get("/orders", { params });
        return response.data;
    },

    getOrder: async (id) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để xem chi tiết đơn hàng");
        }

        const response = await api.get(`/orders/${id}`);
        return response.data;
    },

    updateOrder: async (id: number, orderData: UpdateOrderPayload) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để cập nhật đơn hàng");
        }

        const response = await api.put(`/orders/${id}`, orderData);
        return response.data;
    },

    deleteOrder: async (id: number) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để xóa đơn hàng");
        }

        const response = await api.delete(`/orders/${id}`);
        return response.data;
    },
    cancelOrder: async (id: number) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để hủy đơn hàng");
        }
        const response = await api.put(`/orders/${id}/cancel`);
        return response.data;
    },

    payOrder: async (id: number) => {
        const token = localStorage.getItem("auth_token");
        if (!token) {
            throw new Error("Vui lòng đăng nhập để thanh toán đơn hàng");
        }
        const response = await api.post(`/orders/${id}/pay`);
        return response.data;
    },
};

export const usersApi = {
    getUsers: async (params?: { page?: number; limit?: number; search?: string; role?: string }) => {
        const response = await api.get("/user", { params });
        return response.data;
    },

    changePassword: async (payload: { old_password?: string; new_password: string; confirm_password: string }) => {
        const response = await api.post("/user/profile/change-password", payload);
        return response.data;
    },

    setReferralCode: async (referral_code: string) => {
        const response = await api.post("/user/profile/referral-code", { referral_code });
        return response.data;
    },

    changeMemberReferrer: async (memberId: number, payload: { referral_code?: string; referrer_id?: number }) => {
        const response = await api.patch(`/network/members/${memberId}/referrer`, payload);
        return response.data;
    },

    getSignature: async () => {
        const response = await api.get("/user/profile/signature");
        return response.data;
    },
    updateSignature: async (signature: string) => {
        const response = await api.put("/user/profile/signature", { signature });
        return response.data;
    },
    deleteSignature: async () => {
        const response = await api.delete("/user/profile/signature");
        return response.data;
    },

    getUserDetail: async (id: number, params?: any) => {
        const response = await api.get(`/user/${id}`, { params });
        return response.data;
    },

    getDeletedUsers: async (params?: { page?: number; limit?: number; search?: string; role?: string }) => {
        const response = await api.get("/user/deleted", { params });
        return response.data;
    },

    getDeletedUsersCount: async () => {
        const response = await api.get("/user/deleted/count");
        return response.data;
    },

    createUser: async (userData) => {
        const response = await api.post("/user", userData);
        return response.data;
    },

    updateUser: async (id: number, userData) => {
        const response = await api.put(`/user/${id}`, userData);
        return response.data;
    },

    updateProfile: async (userData) => {
        const response = await api.put("/user/profile", userData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    deleteUser: async (id: number) => {
        const response = await api.delete(`/user/${id}`);
        return response.data;
    },

    restoreUser: async (id: number) => {
        const response = await api.post(`/user/restore/${id}`);
        return response.data;
    },

    searchUsers: async (params?: { keyword?: string }) => {
        const response = await api.get("/user/search", { params });
        return response.data;
    },

    getReferralQRCode: async () => {
        const response = await api.get("/user/profile/referral-qr");
        return response.data;
    },

    getInvitedFriends: async () => {
        const response = await api.get("/user/profile/invited-friends");
        return response.data;
    },

    getPermissionDefaults: async () => {
        const response = await api.get("/user/permissions/defaults");
        return response.data;
    },
};

export const areaOrderApi = {
    preview: async (params: { bed_id?: number; garden_id?: number }) => {
        const response = await api.get("/orders/area/preview", { params });
        return response.data;
    },
    create: async (data: { bed_id?: number; garden_id?: number; payment_method_id: number; terms_accepted: boolean }) => {
        const response = await api.post("/orders/area", data);
        return response.data;
    },
};

export const bedsApi = {
    getBedImages: async (bedId: number) => {
        const response = await api.get(`/beds/${bedId}/images`);
        return response.data;
    },

    updateBedImages: async (bedId: number, keep: string[], files: File[]) => {
        const formData = new FormData();
        keep.forEach((url) => formData.append("keep_images", url));
        files.forEach((f) => formData.append("images", f));
        const response = await api.post(`/beds/${bedId}/images`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    getBeds: async (params?: { page?: number; limit?: number; search?: string; garden_id?: number; status?: string; is_visible?: boolean | string }): Promise<ApiResponse<BedsListResponse>> => {
        const response = await api.get("/beds", { params });
        return response.data;
    },

    getBed: async (id: number): Promise<ApiResponse<{ bed: Bed }>> => {
        const response = await api.get(`/beds/${id}`);
        return response.data;
    },

    getProviderBeds: async (params?: { page?: number; limit?: number; search?: string; garden_id?: number; status?: string; is_visible?: boolean | string }) => {
        const response = await api.get("/beds/provider/my-beds", { params });
        return response.data;
    },

    getProviderBed: async (id: number) => {
        const response = await api.get(`/beds/provider/${id}`);
        return response.data;
    },

    createBed: async (bedData) => {
        const config: any = {};
        if (bedData instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.post("/beds", bedData, config);
        return response.data;
    },

    updateBed: async (id: number, bedData) => {
        const config: any = {};
        if (bedData instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.put(`/beds/${id}`, bedData, config);
        return response.data;
    },

    deleteBed: async (id: number) => {
        const response = await api.delete(`/beds/${id}`);
        return response.data;
    },
};

export const plantCareHistoryApi = {
    getByProduct: async (productId: number | string, params?: { limit?: number }) => {
        const response = await api.get(`/plant-care-histories/product/${productId}`, { params });
        return response.data;
    },

    getByBed: async (bedId: number | string, params?: { limit?: number }) => {
        const response = await api.get(`/plant-care-histories/bed/${bedId}`, { params });
        return response.data;
    },

    create: async (payload: any) => {
        const config: any = {};
        if (payload instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.post(`/plant-care-histories`, payload, config);
        return response.data;
    },

    update: async (id: number | string, payload: any) => {
        const config: any = {};
        if (payload instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.put(`/plant-care-histories/${id}`, payload, config);
        return response.data;
    },

    delete: async (id: number | string) => {
        const response = await api.delete(`/plant-care-histories/${id}`);
        return response.data;
    },
};

export const categoriesApi = {
    getCategories: async (params?: { page?: number; limit?: number; parent_id?: number | null }) => {
        const response = await api.get("/categories", { params });
        return response.data;
    },

    getCategory: async (id: number) => {
        const response = await api.get(`/categories/${id}`);
        return response.data;
    },

    createCategory: async (categoryData: any) => {
        const response = await api.post("/categories", categoryData);
        return response.data;
    },

    createCategoryForm: async (formData: FormData) => {
        const response = await api.post("/categories", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    updateCategory: async (id: number, categoryData: any) => {
        const response = await api.put(`/categories/${id}`, categoryData);
        return response.data;
    },

    updateCategoryForm: async (id: number, formData: FormData) => {
        const response = await api.put(`/categories/${id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    deleteCategory: async (id: number) => {
        const response = await api.delete(`/categories/${id}`);
        return response.data;
    },
};

export const articlesApi = {
    getArticles: async (params?: { page?: number; limit?: number; search?: string; category_id?: number }) => {
        const response = await api.get("/articles", { params });
        return response.data;
    },

    getAllArticles: async (params?: { page?: number; limit?: number; search?: string; category_id?: number }) => {
        const response = await api.get("/articles/admin/get", { params });
        return response.data;
    },

    getArticle: async (id: number) => {
        const response = await api.get(`/articles/${id}`);
        return response.data;
    },

    getArticleBySlug: async (slug: string) => {
        const response = await api.get(`/articles/${slug}`);
        return response.data;
    },

    getArticleMedia: async (articleId: number) => {
        const response = await api.get(`/articles/${articleId}/media`);
        return response.data;
    },

    uploadArticleMedia: async (articleId: number, formData: FormData, onProgress?: (percent: number) => void) => {
        const response = await api.post(`/articles/${articleId}/media`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 10 * 60 * 1000,
            onUploadProgress: (e) => {
                if (!onProgress || !e.total) return;
                onProgress(Math.min(100, Math.round((e.loaded * 100) / e.total)));
            },
        });
        return response.data;
    },

    reorderArticleMedia: async (articleId: number, ids: number[]) => {
        const response = await api.put(`/articles/${articleId}/media/order`, { ids });
        return response.data;
    },

    setArticleCover: async (articleId: number, mediaId: number) => {
        const response = await api.put(`/articles/${articleId}/media/${mediaId}/cover`);
        return response.data;
    },

    deleteArticleMedia: async (articleId: number, mediaId: number) => {
        const response = await api.delete(`/articles/${articleId}/media/${mediaId}`);
        return response.data;
    },

    exportArticlePdf: async (articleId: number) => {
        const response = await api.post(`/articles/${articleId}/pdf`, {}, { timeout: 5 * 60 * 1000 });
        return response.data;
    },

    createArticle: async (articleData) => {
        if (articleData instanceof FormData) {
            const response = await api.post("/articles", articleData, { headers: { "Content-Type": "multipart/form-data" } });
            return response.data;
        }
        const response = await api.post("/articles", articleData);
        return response.data;
    },

    updateArticle: async (id: number, articleData) => {
        if (articleData instanceof FormData) {
            const response = await api.put(`/articles/${id}`, articleData, { headers: { "Content-Type": "multipart/form-data" } });
            return response.data;
        }
        const response = await api.put(`/articles/${id}`, articleData);
        return response.data;
    },

    deleteArticle: async (id: number) => {
        const response = await api.delete(`/articles/${id}`);
        return response.data;
    },
};

export const walletsApi = {
    getWallets: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/wallets", { params });
        return response.data;
    },

    getWallet: async (id: number) => {
        const response = await api.get(`/wallets/${id}`);
        return response.data;
    },

    postTopupRequest: async (amount: number) => {
        const response = await api.post(`/wallets/topup`, { amount });
        return response.data;
    },

    transferToUser: async (to_user_id: number, amount: number, description: string, pin?: string) => {
        const response = await api.post(`/wallets/transfer`, { to_user_id, amount, description, ...(pin ? { pin } : {}) });
        return response.data;
    },
    getWalletHistory: async (params: { wallet_id: string | number; page?: number; limit?: number }) => {
        const response = await api.get(`/wallets/history`, { params });
        return response.data;
    },

    getMasterWallet: async () => {
        const response = await api.get("/master-wallet");
        return response.data;
    },

    depositToMasterWallet: async (data: { amount: number; note: string }) => {
        const response = await api.post("/master-wallet/deposit", data);
        return response.data;
    },

    withdrawFromMasterWallet: async (data: { amount: number; note: string }) => {
        const response = await api.post("/master-wallet/withdraw", data);
        return response.data;
    },

    getMasterWalletLogs: async (params: { page?: number; limit?: number; transaction_type?: string }) => {
        const response = await api.get("/master-wallet/logs/detailed", { params });
        return response.data;
    },

    getMasterWalletSummary: async () => {
        const response = await api.get("/master-wallet/summary");
        return response.data;
    },

    getSystemWalletSummary: async () => {
        const response = await api.get("/wallets/system/summary");
        return response.data;
    },

    exportWalletHistoryToExcel: async (walletId: number) => {
        const response = await api.get(`/wallets/export/${walletId}`, {
            responseType: 'blob',
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `wallet_history_${walletId}_${new Date().getTime()}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);

        return response.data;
    },

    exportMasterWalletLogsToExcel: async () => {
        const response = await api.get('/master-wallet/logs/export', {
            responseType: 'blob',
        });

        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `master_wallet_logs_${new Date().getTime()}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(url);

        return response.data;
    },
};

export const walletApi = {
    getBalance: async () => {
        const response = await api.get("/wallets/user");
        return response.data;
    },
};

export const pinApi = {
    getPinStatus: async () => {
        const response = await api.get("/pin/status");
        return response.data;
    },

    setupPin: async (pin: string, confirmPin: string) => {
        const response = await api.post("/pin/setup", {
            pin,
            confirm_pin: confirmPin,
        });
        return response.data;
    },

    changePin: async (currentPin: string, newPin: string, confirmNewPin: string) => {
        const response = await api.put("/pin/change", {
            current_pin: currentPin,
            new_pin: newPin,
            confirm_new_pin: confirmNewPin,
        });
        return response.data;
    },

    togglePin: async (pinEnabled: boolean, pin?: string) => {
        const response = await api.put("/pin/toggle", {
            pin_enabled: pinEnabled,
            pin,
        });
        return response.data;
    },

    verifyPin: async (pin: string) => {
        const response = await api.post("/pin/verify", { pin });
        return response.data;
    },

    removePin: async (pin: string) => {
        const response = await api.delete("/pin/remove", { data: { pin } });
        return response.data;
    },

    forgotPin: async (email: string) => {
        const response = await api.post("/pin/forgot", { email });
        return response.data;
    },

    resetPin: async (token: string, pin: string, confirmPin: string) => {
        const response = await api.post("/pin/reset", {
            token,
            pin,
            confirm_pin: confirmPin,
        });
        return response.data;
    },
};

export const productServicesApi = {
    getUserServices: async (params?: { page?: number; limit?: number; status?: string; service_type?: string }) => {
        const response = await api.get("/product-services", { params });
        return response.data;
    },

    getProductServices: async (productId: number | string) => {
        const response = await api.get(`/product-services/product/${productId}`);
        return response.data;
    },

    extendService: async (serviceId: number | string, data?: { fee_option_id: number; payment_method_id?: number }) => {
        const response = await api.post(`/product-services/${serviceId}/extend`, data);
        return response.data;
    },

    getServiceHistory: async (serviceId: number | string) => {
        const response = await api.get(`/product-services/${serviceId}/history`);
        return response.data;
    },

    getAllServices: async (params?: {
        page?: number;
        limit?: number;
        status?: string;
        service_type?: string;
        user_id?: number;
        product_id?: number;
    }) => {
        const response = await api.get("/product-services/admin/all", { params });
        return response.data;
    },

    checkExpiringServices: async () => {
        const response = await api.post("/product-services/admin/check-expiring");
        return response.data;
    },
};

export const transactionsApi = {
    getTransactions: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/transactions", { params });
        return response.data;
    },

    getTransaction: async (id: number) => {
        const response = await api.get(`/transactions/${id}`);
        return response.data;
    },

    createTransaction: async (transactionData) => {
        const response = await api.post("/transactions", transactionData);
        return response.data;
    },

    updateTransaction: async (id: number, transactionData) => {
        const response = await api.put(`/transactions/${id}`, transactionData);
        return response.data;
    },

    deleteTransaction: async (id: number) => {
        const response = await api.delete(`/transactions/${id}`);
        return response.data;
    },

    getMyTransactions: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/transactions/user", { params });
        return response.data;
    },
};

export const ranksApi = {
    getRanks: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/ranks", { params });
        return response.data;
    },

    getRank: async (id: number) => {
        const response = await api.get(`/ranks/${id}`);
        return response.data;
    },

    createRank: async (rankData) => {
        const response = await api.post("/ranks", rankData);
        return response.data;
    },

    updateRank: async (id: number, rankData) => {
        const response = await api.put(`/ranks/${id}`, rankData);
        return response.data;
    },

    deleteRank: async (id: number) => {
        const response = await api.delete(`/ranks/${id}`);
        return response.data;
    },
};

export const rankTreeApi = {
    getTree: async () => {
        const response = await api.get("/rank-tree/tree");
        return response.data;
    },
    getRankDetail: async (rankId: number, params?: any) => {
        const response = await api.get(`/rank-tree/rank/${rankId}`, { params });
        return response.data;
    },
    getUserDownline: async (userId: number, params?: any) => {
        const response = await api.get(`/rank-tree/user/${userId}/downline`, { params });
        return response.data;
    },
};

export const healthApi = {
    checkHealth: async () => {
        const response = await api.get("/health");
        return response.data;
    },

};

export const bannerApi = {
    getBanners: async (params?: { page?: number; limit?: number; is_active?: boolean }) => {
        const response = await api.get("/banners", { params });
        return response.data;
    },
};

export const paymentMethodsApi = {
    getPaymentMethods: async () => {
        const response = await api.get("/payment-methods");
        return response.data;
    },
};

export const shippingFeesApi = {
    getShippingFeesAdmin: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/shipping-fees/admin", { params });
        return response.data;
    },

    getShippingFeeAdmin: async (id: number) => {
        const response = await api.get(`/shipping-fees/admin/${id}`);
        return response.data;
    },

    createShippingFeeAdmin: async (data: any) => {
        const response = await api.post("/shipping-fees/admin", data);
        return response.data;
    },

    updateShippingFeeAdmin: async (id: number, data: any) => {
        const response = await api.put(`/shipping-fees/admin/${id}`, data);
        return response.data;
    },

    deleteShippingFeeAdmin: async (id: number) => {
        const response = await api.delete(`/shipping-fees/admin/${id}`);
        return response.data;
    },

    getShippingFees: async () => {
        const response = await api.get("/shipping-fees");
        return response.data;
    },
};

export const SeoApi = {
    getSeoSettings: async (params) => {
        const response = await api.get("/seo-settings", { params });
        return response.data;
    },
};

export const bannersApi = {
    getBanners: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/banners", { params });
        return response.data;
    },

    createBanner: async (bannerData: any) => {
        const response = await api.post("/banners", bannerData);
        return response.data;
    },

    updateBanner: async (id: number, bannerData: any) => {
        const response = await api.put(`/banners/${id}`, bannerData);
        return response.data;
    },

    createBannerForm: async (formData: FormData) => {
        const response = await api.post("/banners", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    updateBannerForm: async (id: number, formData: FormData) => {
        const response = await api.put(`/banners/${id}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    deleteBanner: async (id: number) => {
        const response = await api.delete(`/banners/${id}`);
        return response.data;
    },
};

export const notificationsApi = {
    sendToUser: async (data: { userId?: number; user_id?: number; title: string; body: string; data?: any }) => {
        const response = await api.post("/notifications/send-to-user", data);
        return response.data;
    },
    sendToUsers: async (data: { userIds: number[]; title: string; body: string; data?: any }) => {
        const response = await api.post("/notifications/send-to-users", data);
        return response.data;
    },
    broadcast: async (data: { title: string; body: string; data?: any }) => {
        const response = await api.post("/notifications/broadcast", data);
        return response.data;
    },
    stats: async () => {
        const response = await api.get("/notifications/stats");
        return response.data;
    },
    getAll: async (params?: { page?: number; limit?: number; type?: string; status?: string; search?: string }) => {
        const response = await api.get("/notifications/all", { params });
        return response.data;
    },
    getUserNotifications: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/notifications", { params });
        return response.data;
    },
    markAsRead: async (notificationId: number) => {
        const response = await api.put(`/notifications/${notificationId}/read`);
        return response.data;
    },
    markAllAsRead: async () => {
        const response = await api.put("/notifications/read-all");
        return response.data;
    },
    updateFcmToken: async (data: { userId: number; fcm_token: string }) => {
        const response = await api.post("/notifications/fcm-token", data);
        return response.data;
    },
    test: async (data: any) => {
        const response = await api.post("/notifications/test", data);
        return response.data;
    },
};

export const paymentsApi = {
    getPaymentMethods: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/payment-methods", { params });
        return response.data;
    },

    createPaymentMethod: async (data: any) => {
        const response = await api.post("/payment-methods", data);
        return response.data;
    },

    updatePaymentMethod: async (id: number, data: any) => {
        const response = await api.put(`/payment-methods/${id}`, data);
        return response.data;
    },

    deletePaymentMethod: async (id: number) => {
        const response = await api.delete(`/payment-methods/${id}`);
        return response.data;
    },
};

export const dashboardApi = {
    getOverview: async (params?: { startDate?: string; endDate?: string; periodType?: string }) => {
        const response = await api.get("/dashboard", { params });
        return response.data;
    },
    getRevenueChart: async (params?: { year?: number; month?: number; type?: string }) => {
        const response = await api.get("/dashboard/revenue-chart", { params });
        return response.data;
    },
};

export const productFeeApi = {
    getAll: async (params?: {
        page?: number;
        limit?: number;
        age?: number;
        fee_type?: "care" | "insurance";
        years?: number;
        is_active?: boolean;
    }) => {
        const response = await api.get("/fee-options", { params });
        return response.data;
    },

    getById: async (id: number) => {
        const response = await api.get(`/fee-options/${id}`);
        return response.data;
    },

    getByAge: async (age: number, is_active?: boolean) => {
        const params: any = {};
        if (is_active !== undefined) params.is_active = is_active;
        const response = await api.get(`/fee-options/age/${age}`, { params });
        return response.data;
    },

    create: async (data: {
        age: number;
        fee_type: "care" | "insurance";
        years: number;
        price: number;
        discount_percent?: number;
        is_active?: boolean;
    }) => {
        const response = await api.post("/fee-options", data);
        return response.data;
    },

    update: async (
        id: number,
        data: Partial<{
            age: number;
            fee_type: "care" | "insurance";
            years: number;
            price: number;
            discount_percent: number;
            is_active: boolean;
        }>
    ) => {
        const response = await api.put(`/fee-options/${id}`, data);
        return response.data;
    },

    delete: async (id: number) => {
        const response = await api.delete(`/fee-options/${id}`);
        return response.data;
    },

    bulkCreate: async (
        fee_options: Array<{
            age: number;
            fee_type: "care" | "insurance";
            years: number;
            price: number;
            discount_percent?: number;
            is_active?: boolean;
        }>
    ) => {
        const response = await api.post("/fee-options/bulk", { fee_options });
        return response.data;
    },

    toggleStatus: async (id: number) => {
        const response = await api.patch(`/fee-options/${id}/toggle-status`);
        return response.data;
    },
};

export const commissionApi = {
    getCommissionLevels: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/commission-levels", { params });
        return response.data;
    },

    getCommissionLevel: async (id: number) => {
        const response = await api.get(`/commission-levels/${id}`);
        return response.data;
    },

    createCommissionLevel: async (data: any) => {
        const response = await api.post("/commission-levels", data);
        return response.data;
    },

    updateCommissionLevel: async (id: number, data: any) => {
        const response = await api.put(`/commission-levels/${id}`, data);
        return response.data;
    },

    deleteCommissionLevel: async (id: number) => {
        const response = await api.delete(`/commission-levels/${id}`);
        return response.data;
    },

    getCommissionLogs: async (params?: {
        page?: number;
        limit?: number;
        from_user_id?: number;
        to_user_id?: number;
        order_id?: number;
        level?: number;
        start_date?: string;
        end_date?: string;
        amount_min?: number;
        amount_max?: number;
        search?: string;
    }) => {
        const response = await api.get("/commissions/logs", { params });
        return response.data;
    },

    getCommissionStatsByTime: async (params?: {
        period?: "day" | "week" | "month" | "year";
        start_date?: string;
        end_date?: string;
        user_id?: number;
        type?: "received" | "sent";
    }) => {
        const response = await api.get("/commissions/stats/time", { params });
        return response.data;
    },

    getCommissionStatsByUser: async (params?: {
        page?: number;
        limit?: number;
        start_date?: string;
        end_date?: string;
        type?: "received" | "sent" | "both";
        sort_by?: "total_amount" | "total_transactions" | "avg_amount";
        sort_order?: "asc" | "desc";
    }) => {
        const response = await api.get("/commissions/stats/users", { params });
        return response.data;
    },

    getCommissionStatsByLevel: async (params?: { start_date?: string; end_date?: string; user_id?: number }) => {
        const response = await api.get("/commissions/stats/levels", { params });
        return response.data;
    },

    getUserCommissionDetail: async (
        userId: number,
        params?: {
            page?: number;
            limit?: number;
            start_date?: string;
            end_date?: string;
            type?: "received" | "sent" | "both";
        }
    ) => {
        const response = await api.get(`/commissions/users/${userId}`, { params });
        return response.data;
    },

    getCommissionDashboard: async (params?: { start_date?: string; end_date?: string }) => {
        const response = await api.get("/commissions/dashboard", { params });
        return response.data;
    },

};

export const rankConditionsApi = {
    getAllRankConditions: async (params?: any) => {
        const response = await api.get("/rank-conditions", { params });
        return response.data;
    },

    getRankConditionById: async (id: number) => {
        const response = await api.get(`/rank-conditions/${id}`);
        return response.data;
    },

    createRankCondition: async (data: any) => {
        const response = await api.post("/rank-conditions", data);
        return response.data;
    },

    updateRankCondition: async (id: number, data: any) => {
        const response = await api.put(`/rank-conditions/${id}`, data);
        return response.data;
    },

    deleteRankCondition: async (id: number) => {
        const response = await api.delete(`/rank-conditions/${id}`);
        return response.data;
    },
};

export const settingsApi = {
    getSettings: async (params?: any) => {
        const response = await api.get("/settings", { params });
        return response.data;
    },
    getPublicSettings: async () => {
        const response = await api.get("/settings/public");
        return response.data;
    },
    createSetting: async (data: { key: string; value?: string; description?: string; is_public?: boolean; type?: string }) => {
        const response = await api.post("/settings", data);
        return response.data;
    },

    updateSetting: async (key: string, data: { value?: string; description?: string; is_public?: boolean; type?: string }) => {
        const response = await api.put(`/settings/${encodeURIComponent(key)}`, data);
        return response.data;
    },

    updateSettingWithImage: async (key: string, formData: FormData) => {
        const response = await api.put(`/settings/${encodeURIComponent(key)}`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    deleteSetting: async (key: string) => {
        const response = await api.delete(`/settings/${encodeURIComponent(key)}`);
        return response.data;
    },
};

export const messageApi = {
    createMessage: async (data: { to_user_id: number; content: string; attachments?: any[] }) => {
        const response = await api.post("/messages", data);
        return response.data;
    },

    getConversations: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/messages/conversations", { params });
        return response.data;
    },

    getConversation: async (otherUserId: number, params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/messages/conversation/${otherUserId}`, { params });
        return response.data;
    },

    updateMessage: async (messageId: number, data: { content: string }) => {
        const response = await api.put(`/messages/${messageId}`, data);
        return response.data;
    },

    deleteMessage: async (messageId: number) => {
        const response = await api.delete(`/messages/${messageId}`);
        return response.data;
    },

    markAsRead: async (otherUserId: number) => {
        const response = await api.put(`/messages/read/${otherUserId}`, {});
        return response.data;
    },

    searchMessages: async (params?: { query?: string; otherUserId?: number; page?: number; limit?: number }) => {
        const response = await api.get("/messages/search", { params });
        return response.data;
    },

    getOnlineUsers: async () => {
        const response = await api.get("/messages/online-users");
        return response.data;
    },

    getSupportContacts: async () => {
        const response = await api.get("/messages/support-contacts");
        return response.data;
    },
};

export const bankingApi = {
    getBankings: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/bankings", { params });
        return response.data;
    },

    createBanking: async (data: { account_name: string; account_number: string; bank_name: string }) => {
        const response = await api.post("/bankings", data);
        return response.data;
    },

    deleteBanking: async (id: number) => {
        const response = await api.delete(`/bankings/${id}`);
        return response.data;
    },
};

export const documentsApi = {
    createDocument: async (formData: FormData) => {
        const response = await api.post("/documents", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
    },

    getDocument: async () => {
        const response = await api.get("/documents/my-document");
        return response.data;
    },

    approveDocument: async (documentId: number) => {
        const response = await api.post(`/documents/admin/approve/${documentId}`);
        return response.data;
    },

    rejectDocument: async (documentId: number, reason?: string) => {
        const response = await api.post(`/documents/admin/reject/${documentId}`);
        return response.data;
    },

    deleteDocument: async (documentId: number) => {
        const response = await api.delete(`/documents/admin/${documentId}`);
        return response.data;
    },
};

export type SellOrdersForBuyerParams = {
    page?: number;
    limit?: number;
    price_min?: number;
    price_max?: number;
    adjust_dir?: "up" | "down";
    adjust_min?: number;
    adjust_max?: number;
    age?: number;
    garden_id?: number;
    payment_method?: string;
    group_by_price?: number;
    sort?: "price_asc" | "price_desc" | "newest" | "discount" | "popular";
};

export const promoApi = {
    previewBonusTree: async (payload: { total: number; lines: { age?: number | null; qty: number; unit_paid?: number }[] }) => {
        const response = await api.post("/promo/bonus-tree/preview", payload);
        return response.data;
    },

    getBonusTreePromo: async () => {
        const response = await api.get("/promo/bonus-tree");
        return response.data;
    },
};

export const tradingFloorApi = {
    getProductQuantities: async () => {
        const response = await api.get("/sell-orders/product-quantities");
        return response.data;
    },
    cancelSellOrder: async (sellOrderId: number) => {
        const response = await api.post(`/sell-orders/cancel/${sellOrderId}`);
        return response.data;
    },
    createSellOrder: async (data: {
        product_id: number;
        price: number;
        pct_adjust?: number | null;
        quantity?: number;
        duration_days?: number;
        tax_terms_accepted?: boolean;
        trading_time: number;
        payment_methods: string[];
        banking_id?: number;
        name?: string;
        age?: number;
        status?: string;
        birth_date?: string;
    }) => {
        const response = await api.post("/sell-orders", data);
        return response.data;
    },

    createBulkListing: async (data: {
        product_ids: number[];
        pct_adjust: number;
        banking_id: number;
        note?: string;
        contact_phone?: string;
        contact_zalo?: string;
        contact_telegram?: string;
        contact_time?: string;
        trading_time?: number;
    }) => {
        const response = await api.post("/sell-orders/listings", data);
        return response.data;
    },

    getOrderbook: async (age: number) => {
        const response = await api.get("/tradings/orderbook", { params: { age } });
        return response.data;
    },
    getTradingHistory: async (params?: { age?: number; limit?: number; offset?: number }) => {
        const response = await api.get("/tradings/history", { params });
        return response.data;
    },
    getPriceChart: async (params?: { age?: number; days?: number }) => {
        const response = await api.get("/tradings/price-chart", { params });
        return response.data;
    },
    getGinsengIndex: async (params?: { days?: number }) => {
        const response = await api.get("/tradings/index", { params });
        return response.data;
    },

    getResalePriceQuote: async (productId: number) => {
        const response = await api.get("/sell-orders/resale-price", { params: { product_id: productId } });
        return response.data;
    },

    getSellOrdersForBuyer: async (params?: SellOrdersForBuyerParams) => {
        const cleaned = params
            ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""))
            : undefined;
        const response = await api.get("/sell-orders/for-buyer", { params: cleaned });
        return response.data;
    },

    buyFromSellOrder: async (data: { sell_order_id: number; payment_method: string; pin?: string }) => {
        const response = await api.post("/tradings", data);
        return response.data;
    },

    marketBuy: async (data: { age: number; pin?: string }) => {
        const response = await api.post("/tradings/market-buy", data);
        return response.data;
    },

    marketSell: async (data: { product_id: number; banking_id?: number; pin?: string }) => {
        const response = await api.post("/buy-orders/market-sell", data);
        return response.data;
    },

    uploadPaymentProof: async (data: FormData) => {
        const response = await api.post("/tradings/upload-payment-proof", data, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    },

    confirmReceivedMoney: async (data: { sell_order_id: number; trading_id: number; pin?: string }) => {
        const response = await api.post("/tradings/confirm-received-money", data);
        return response.data;
    },

    rejectPaymentProof: async (data: { trading_id: number; reason: string }) => {
        const response = await api.post("/tradings/reject-payment-proof", data);
        return response.data;
    },
    cancelTradingBySeller: async (data: { trading_id: number; reason: string }) => {
        const response = await api.post("/tradings/cancel-by-seller", data);
        return response.data;
    },

    getMyTradings: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/tradings/user-tradings", { params });
        return response.data;
    },

    getBuyOrdersForSellOrder: async (sellOrderId?: number | null, params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/tradings/get-buy-orders-for-sell-order`, {
            params: sellOrderId ? { sell_order_id: sellOrderId, ...params } : params,
        });
        return response.data;
    },

    getSellOrdersForSeller: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/sell-orders/for-seller", { params });
        return response.data;
    },

    getDetailsOfSellOrder: async (sellOrderId: number) => {
        const response = await api.get(`/sell-orders/for-seller/${sellOrderId}`);
        return response.data;
    },

    createBuyRequest: async (data: {
        plant_type?: string;
        match_mode?: "auto" | "manual";
        age?: number | null;
        plant_status?: string;
        price: number;
        pct_adjust?: number | null;
        quantity: number;
        duration_days?: number;
        trading_time: number;
        payment_method: "point" | "banking";
        note?: string;
        pin?: string;
    }) => {
        const response = await api.post("/buy-orders", data);
        return response.data;
    },

    getPlantTypes: async () => {
        const response = await api.get("/buy-orders/plant-types");
        return response.data;
    },

    getPriceByMonthAge: async (monthAge: number) => {
        const response = await api.get(`/price-schedule/month/${monthAge}`);
        return response.data;
    },

    getAgeClassPrice: async (age: number) => {
        const response = await api.get("/buy-orders/age-price", { params: { age } });
        return response.data;
    },

    getMarketBuyRequests: async (params?: { page?: number; limit?: number; age?: number; payment_method?: string }) => {
        const response = await api.get("/buy-orders/market", { params });
        return response.data;
    },

    getMyBuyRequests: async (params?: { page?: number; limit?: number; status?: string }) => {
        const response = await api.get("/buy-orders/my", { params });
        return response.data;
    },

    getSellerMatchedBuyRequests: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/buy-orders/seller-matches", { params });
        return response.data;
    },

    acceptBuyRequest: async (
        buyOrderId: number | string,
        data: { product_id: number; banking_id?: number; tax_terms_accepted: boolean; pin?: string },
    ) => {
        const response = await api.post(`/buy-orders/${buyOrderId}/accept`, data);
        return response.data;
    },

    cancelBuyRequest: async (buyOrderId: number | string) => {
        const response = await api.post(`/buy-orders/${buyOrderId}/cancel`);
        return response.data;
    },

    addToCart: async (sell_order_id: number) => {
        const response = await api.post("/tradings/cart", { sell_order_id });
        return response.data;
    },

    getCart: async () => {
        const response = await api.get("/tradings/cart");
        return response.data;
    },

    getCartCount: async () => {
        const response = await api.get("/tradings/cart/count");
        return response.data;
    },

    removeFromCart: async (sellOrderId: number) => {
        const response = await api.delete(`/tradings/cart/${sellOrderId}`);
        return response.data;
    },

    checkoutCart: async (pin?: string) => {
        const response = await api.post("/tradings/cart/checkout", pin ? { pin } : {});
        return response.data;
    },

    toggleFavorite: async (target_type: "product" | "seller", target_id: number) => {
        const response = await api.post("/tradings/favorites", { target_type, target_id });
        return response.data;
    },

    getFavorites: async (type: "product" | "seller") => {
        const response = await api.get("/tradings/favorites", { params: { type } });
        return response.data;
    },

    getFavoriteIds: async (type: "product" | "seller") => {
        const response = await api.get("/tradings/favorites/ids", { params: { type } });
        return response.data;
    },

    createReview: async (data: { trading_id: number; rating: number; comment?: string }) => {
        const response = await api.post("/tradings/reviews", data);
        return response.data;
    },

    getSellerReviews: async (sellerId: number) => {
        const response = await api.get("/tradings/reviews", { params: { seller_id: sellerId } });
        return response.data;
    },

    getReputation: async (userId?: number) => {
        const response = await api.get("/tradings/reputation", { params: userId ? { user_id: userId } : {} });
        return response.data;
    },

    getPendingReviews: async () => {
        const response = await api.get("/tradings/reviews/pending");
        return response.data;
    },

    getMyTradingHistory: async (params?: { page?: number; limit?: number; status?: string }) => {
        const response = await api.get("/tradings/my-history", { params });
        return response.data;
    },

    getTradingTimeline: async (tradingId: number) => {
        const response = await api.get(`/tradings/${tradingId}/timeline`);
        return response.data;
    },
};

export const sellOrdersApi = {
    getAllSellOrders: async (params?: { page?: number; limit?: number; status?: string; user_id?: number; search?: string }) => {
        const response = await api.get("/sell-orders/all", { params });
        return response.data;
    },

};
export const complaintsApi = {
    getAllcomplaints: async (params?: { page?: number; limit?: number; trading_id?: number; search?: string; status?: string }) => {
        const response = await api.get("/complains/all", { params });
        return response.data;
    },

    create: async (data: { trading_id: number; reason: string }) => {
        const response = await api.post("/complains", data);
        return response.data;
    },

    getMine: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/complains/mine", { params });
        return response.data;
    },

    getDetail: async (id: number) => {
        const response = await api.get(`/complains/${id}`);
        return response.data;
    },

    updateStatus: async (data: { complain_id: number; status: "pending" | "processing" | "resolved" | "rejected"; resolution?: string; note?: string }) => {
        const response = await api.put("/complains/status", data);
        return response.data;
    },

    addNote: async (data: { complain_id: number; note: string }) => {
        const response = await api.post("/complains/note", data);
        return response.data;
    },

    handle: async (data: { sell_order_id: number; trading_id: number; seller_id: number; resolution?: string }) => {
        const response = await api.post("/complains/handle", data);
        return response.data;
    },
};

export const branchesApi = {
    getBranches: async (params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get("/branches", { params });
        return response.data;
    },

    getBranchById: async (id: number) => {
        const response = await api.get(`/branches/${id}`);
        return response.data;
    },

    getBranchByCode: async (code: string) => {
        const response = await api.get(`/branches/code/${code}`);
        return response.data;
    },

    createBranch: async (data: any) => {
        const config: any = {};
        if (data instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.post("/branches", data, config);
        return response.data;
    },

    updateBranch: async (id: number, data: any) => {
        const config: any = {};
        if (data instanceof FormData) {
            config.headers = { "Content-Type": "multipart/form-data" };
        }
        const response = await api.put(`/branches/${id}`, data, config);
        return response.data;
    },

    deleteBranch: async (id: number) => {
        const response = await api.delete(`/branches/${id}`);
        return response.data;
    },
};

export const branchProductsApi = {
    getBranchProducts: async (params?: { page?: number; limit?: number; branch_id?: number }) => {
        const response = await api.get("/branch-products", { params });
        return response.data;
    },

    getProductsByBranch: async (branchId: number, params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/branch-products/${branchId}/products`, { params });
        return response.data;
    },

    addProductToBranch: async (branchId: number, data: any) => {
        const response = await api.post(`/branch-products/${branchId}/products`, data);
        return response.data;
    },

    updateProductInBranch: async (branchId: number, productId: number, data: any) => {
        const response = await api.put(`/branch-products/${branchId}/products/${productId}`, data);
        return response.data;
    },

    removeProductFromBranch: async (branchId: number, productId: number) => {
        const response = await api.delete(`/branch-products/${branchId}/products/${productId}`);
        return response.data;
    },

    addMultipleProductsToBranch: async (branchId: number, data: any) => {
        const response = await api.post(`/branch-products/${branchId}/products/bulk`, data);
        return response.data;
    },

    getProductsNotInBranch: async (branchId: number, params?: { page?: number; limit?: number }) => {
        const response = await api.get(`/branch-products/${branchId}/products-not-in`, { params });
        return response.data;
    },
};

export const branchProductLogsApi = {
    getAllLogs: async (params?: {
        page?: number;
        limit?: number;
        action?: string;
        branch_id?: number;
        actor_id?: number;
        start_date?: string;
        end_date?: string;
    }) => {
        const response = await api.get("/branch-product-logs", { params });
        return response.data;
    },
};

export const branchesProcessedProductsApi = {
    getAllProductsByBranch: async (branch_id: number, params?: { page?: number; limit?: number; search?: string; is_available?: boolean }) => {
        const response = await api.get(`/branch-products/${branch_id}/products`, { params });
        return response.data;
    },
    getAllBranches: async (product_id: number, params?: { page?: number; limit?: number; search?: string }) => {
        const response = await api.get(`/branch-products/branches/${product_id}`, { params });
        return response.data;
    },
    getAllProducts: async (params?: { page?: number; limit?: number; search?: string; branch_id?: number }) => {
        const response = await api.get(`/branch-products`, { params });
        return response.data;
    },
    getDetailsProducts: async (branch_id: number, product_id: number) => {
        const response = await api.get(`/branch-products/${branch_id}/products/${product_id}`);
        return response.data;
    },
};

export const campaignsApi = {
    getFirstVerifiedFreeTreeCampaign: async () => {
        const response = await api.get("/campaigns/first-verified-free-tree");
        return response.data;
    },
    getFirstVerifiedFreeTreeRewards: async (params?: { page?: number; limit?: number; status?: string; search?: string }) => {
        const response = await api.get("/campaigns/admin/first-verified-free-tree/rewards", { params });
        return response.data;
    },
    grantFirstVerifiedFreeTree: async (payload: {
        user_id: number;
        order_id?: number;
        order_no?: string;
        source_product_id?: number;
        care_fee_option_id?: number;
        insurance_fee_option_id?: number;
    }) => {
        const response = await api.post("/campaigns/admin/first-verified-free-tree/grant", payload);
        return response.data;
    },
};

export const apiClient = {
    login: authApi.login,
    register: authApi.register,
    verifyEmailOtp: authApi.verifyEmailOtp,
    getProfile: authApi.getProfile,
    getProducts: productsApi.getProducts,
    getProduct: productsApi.getProduct,
    getGardens: gardensApi.getGardens,
    createOrder: ordersApi.createOrder,
    getOrders: ordersApi.getOrders,
    getOrder: ordersApi.getOrder,
    getBanners: bannerApi.getBanners,
    getProductFeature: productsApi.getProductFeature,
    getGinsengProduct: productsApi.getGinsengProduct,
    getPaymentMethods: paymentMethodsApi.getPaymentMethods,
    getShippingFees: shippingFeesApi.getShippingFees,
    getSeoSettings: SeoApi.getSeoSettings,
    getPublicSettings: settingsApi.getPublicSettings,
    getAgeList: productsApi.getAgeList,
    getFirstVerifiedFreeTreeCampaign: campaignsApi.getFirstVerifiedFreeTreeCampaign,
    getFirstVerifiedFreeTreeRewards: campaignsApi.getFirstVerifiedFreeTreeRewards,
    grantFirstVerifiedFreeTree: campaignsApi.grantFirstVerifiedFreeTree,

    getDetailsByCode: productsApi.getDetailsByCode,

    getBranches: branchesApi.getBranches,
    getBranchById: branchesApi.getBranchById,
    getBranchByCode: branchesApi.getBranchByCode,

    getAllProductsByBranch: branchesProcessedProductsApi.getAllProductsByBranch,
    getAllProducts: branchesProcessedProductsApi.getAllProducts,
    getAllBranches: branchesProcessedProductsApi.getAllBranches,
    getDetailsProducts: branchesProcessedProductsApi.getDetailsProducts,
};

export const aiTrainingApi = {
    getList: async (params?: any) => {
        const response = await api.get("/ai-training", { params });
        return response.data;
    },
    getById: async (id: number) => {
        const response = await api.get(`/ai-training/${id}`);
        return response.data;
    },
    create: async (data: { title: string; content: string; category?: string; is_active?: boolean }) => {
        const response = await api.post("/ai-training", data);
        return response.data;
    },
    update: async (id: number, data: { title?: string; content?: string; category?: string; is_active?: boolean }) => {
        const response = await api.put(`/ai-training/${id}`, data);
        return response.data;
    },
    delete: async (id: number) => {
        const response = await api.delete(`/ai-training/${id}`);
        return response.data;
    },
};

export type AgentRole = "customer" | "ctv" | "dai_ly" | "tong_dai_ly";

export interface NetworkNode {
    id: number;
    full_name: string;
    phone: string | null;
    avatar_url: string | null;
    agent_role: AgentRole;
    rank_id: number | null;
    is_active: boolean;
    referred_by: number | null;
    referral_code?: string | null;
    created_at: string;
    children_count: number;
    personal_sales: number;
    commission_to_me: number;
    level_from_viewer?: number | null;
}

export const networkApi = {
    getTree: async (params?: {
        parent_id?: number;
        q?: string;
        agent_role?: AgentRole;
        is_active?: boolean;
        page?: number;
        limit?: number;
    }) => {
        const response = await api.get("/network/tree", { params });
        return response.data;
    },
    getMemberSummary: async (id: number) => {
        const response = await api.get(`/network/members/${id}/summary`);
        return response.data;
    },
    updateMemberRole: async (id: number, agent_role: AgentRole) => {
        const response = await api.patch(`/network/members/${id}/role`, { agent_role });
        return response.data;
    },
    getDashboard: async () => {
        const response = await api.get("/network/dashboard");
        return response.data;
    },
    getCustomers: async (params?: { q?: string; page?: number; limit?: number }) => {
        const response = await api.get("/network/customers", { params });
        return response.data;
    },
    getCommissionReport: async (params?: {
        from?: string;
        to?: string;
        member_id?: number;
        level?: number;
        page?: number;
        limit?: number;
    }) => {
        const response = await api.get("/network/commission-report", { params });
        return response.data;
    },
    getSalesReport: async (params?: { group_by?: "member" | "product" | "period"; from?: string; to?: string }) => {
        const response = await api.get("/network/sales-report", { params });
        return response.data;
    },
    exportReport: async (params: {
        report: "commission" | "members" | "customers";
        from?: string;
        to?: string;
        member_id?: number;
        level?: number;
    }) => {
        const response = await api.get("/network/export", { params, responseType: "blob" });
        const cd = String(response.headers?.["content-disposition"] || "");
        const match = cd.match(/filename="?([^"]+)"?/);
        const filename = match?.[1] || `network-${params.report}.xlsx`;
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },
    adminListPending: async (params?: { status?: "awaiting_approval" | "approved" | "paid" | "void"; from?: string; to?: string; page?: number; limit?: number }) => {
        const response = await api.get("/network/admin/commission/pending", { params });
        return response.data;
    },
    adminApprove: async (log_ids: number[]) => {
        const response = await api.post("/network/admin/commission/approve", { log_ids });
        return response.data;
    },
    adminReject: async (log_ids: number[], reason?: string) => {
        const response = await api.post("/network/admin/commission/reject", { log_ids, reason });
        return response.data;
    },
    adminPayBatch: async (log_ids: number[], note?: string) => {
        const response = await api.post("/network/admin/commission/pay-batch", { log_ids, note });
        return response.data;
    },
    adminListBatches: async (params?: { page?: number; limit?: number }) => {
        const response = await api.get("/network/admin/commission/batches", { params });
        return response.data;
    },
    getProgress: async () => {
        const response = await api.get("/network/progress");
        return response.data;
    },
    adminListQuotas: async () => {
        const response = await api.get("/network/admin/quotas");
        return response.data;
    },
    adminUpdateQuota: async (id: number, patch: { target_amount?: number; warn_threshold_percent?: number; risk_days_left?: number; is_active?: boolean }) => {
        const response = await api.put(`/network/admin/quotas/${id}`, patch);
        return response.data;
    },
};

export const reconciliationApi = {
    getUnmatched: async (params?: { status?: string; search?: string; page?: number; limit?: number }) => {
        const response = await api.get("/payments/unmatched-transactions", { params });
        return response.data;
    },
    getSuggestions: async (id: number) => {
        const response = await api.get(`/payments/unmatched-transactions/${id}/suggestions`);
        return response.data;
    },
    assign: async (id: number, order_id: number) => {
        const response = await api.post(`/payments/unmatched-transactions/${id}/assign`, { order_id });
        return response.data;
    },
    ignore: async (id: number, note?: string) => {
        const response = await api.post(`/payments/unmatched-transactions/${id}/ignore`, { note });
        return response.data;
    },
};
