export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface PaginationData<T> {
  items: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ProductsResponse {
  products: Product[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface FeeOption {
  id: number;
  age: number;
  fee_type: string;
  years: number;
  price: number;
  discount_percent: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeeOptions {
  care_fees: FeeOption[];
  insurance_fees: FeeOption[];
}

export interface TransferHistoryItem {
  id: number;
  Product: { name: string; images: string[] };
  fromUser: { full_name?: string; email?: string };
  toUser: { full_name?: string; email?: string };
  transferred_at: string;
}
export interface Product {
  id: number;
  name: string;
  name_en?: string | null;
  slug: string;
  description: string;
  price: number;
  base_price?: number;
  service_fee_total?: number;
  price_with_services?: number;
  display_price?: number;
  stock: number;
  age?: number;
  care_fee_per_year?: number;
  insurance_fee_per_year?: number;
  type?: string;
  user_id: number;
  category_id?: number | null;
  cell_id?: number | null;
  images: string[];
  is_active: boolean;
  is_locked?: boolean;
  created_at: string;
  updated_at: string;
  fee_options?: FeeOptions;
}

export interface MyPlantsResponse {
  products: Product[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface Order {
  id: number;
  order_no?: string;
  user_id: number;
  type: "product" | "processed_ginseng";
  total_amount: number;
  shipping_address?: string;
  shipping_fee: number;
  payment_method_id: number;
  note?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  status:
    | "pending"
    | "confirmed"
    | "completed"
    | "cancelled"
    | "paid"
    | "processing"
    | "pending_payment";
  delivery_status?: "preparing" | "shipping" | "delivered" | "cancelled" | null;
  items?: OrderItem[];
  OrderItems?: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id?: number;
  order_id?: number;
  product_id?: number;
  processed_ginseng_product_id?: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  product?: Product;
  Product?: Product;
  ProcessedGinsengProduct?: ProcessedGinsengProduct;
}

export interface ProcessedGinsengProduct {
  id: number;
  name: string;
  price: number;
  images: string[];
}

export interface Garden {
  id: number;
  name: string;
  location: string;
  description?: string;
  user_id: number;
  created_at: string;
  updated_at: string;
}

export interface Cell {
  id: number;
  bed_id: number;
  number: number;
  created_at: string;
  updated_at: string;
}

export interface Bed {
  id: number;
  garden_id: number;
  user_id: number;
  name: string;
  created_at: string;
  updated_at: string;
  description?: string;
  area?: number;
  soil_type?: string;
  irrigation_type?: string;
  cells?: Cell[];
  total_cells?: number;
  number_cell?: number;
  status?: "active" | "inactive" | "maintenance";
}

export interface BedsListResponse {
  beds: Bed[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  item_type: string;
  care_fee_option_id?: number | null;
  insurance_fee_option_id?: number | null;
  care_fee_option?: FeeOption | null;
  insurance_fee_option?: FeeOption | null;
  care_fee_options?: FeeOption[];
  insurance_fee_options?: FeeOption[];
  unit_price_with_fees?: number;
  line_total?: number;
  campaign_discount_amount?: number;
  campaign_eligible_discount_amount?: number;
}

export interface BackendCartItem {
  id: number;
  cart_id: number;
  product_id: number;
  quantity: number;
  created_at: string;
  updated_at: string;
  product?: Product;
  item_type: string;
  care_fee_option_id?: number | null;
  insurance_fee_option_id?: number | null;
  care_fee_option?: FeeOption | null;
  insurance_fee_option?: FeeOption | null;
  care_fee_options?: FeeOption[];
  insurance_fee_options?: FeeOption[];
  unit_price_with_fees?: number;
  line_total?: number;
  campaign_discount_amount?: number;
  campaign_eligible_discount_amount?: number;
}

export interface BackendCart {
  id: number;
  user_id: number;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  CartItems: BackendCartItem[];
}

export interface CartResponse {
  items: BackendCartItem[];
  total: number;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: "admin" | "provider" | "user" | "staff" | "manager";
  phone?: string;
  is_verify_email: boolean;
  rank_id: number;
  referral_code: string;
  created_at: string;
  updated_at: string;
}

export interface EmailVerificationData {
  email: string;
  otp: string;
}

export interface EmailVerificationResponse {
  success: boolean;
  message: string;
  data?: {
    user: User;
    token: string;
  };
}

export interface Article {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  category_id: number;
  author_id: number;
  published_at: string;
  meta?: unknown;
  is_active: boolean;
  image_url?: string;
  author_name?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  parent_id?: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoriesResponse {
  categories: Category[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ArticlesResponse {
  articles: Article[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface TransferHistoryItem {
  id: number;
  Product: { name: string; images: string[] };
  fromUser: { full_name?: string; email?: string };
  toUser: { full_name?: string; email?: string };
  transferred_at: string;
}

export interface TransferHistoryResponse {
  history: TransferHistoryItem[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ProductFee {
  id: number;
  age: number;
  care_fee_per_year: number;
  insurance_fee_per_year: number;
  created_at: string;
  updated_at: string;
}

export interface ProductFeeOption {
  id: number;
  age: number;
  fee_type: "care" | "insurance";
  years: number;
  price: number;
  price_percent?: number | string | null;
  configured_price_percent?: number | null;
  calculation_percent?: number | null;
  discount_percent: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductFeeOptionsResponse {
  fee_options: ProductFeeOption[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ProductFeeOptionsByAgeResponse {
  age: number;
  fee_options: {
    care_fees: ProductFeeOption[];
    insurance_fees: ProductFeeOption[];
  };
}

export interface SeoSetting {
  id: number;
  page: string;
  title?: string;
  meta_description?: string;
  meta_keywords?: string;
  meta_image?: string;
}

export interface SeoSettingsResponse {
  seos: SeoSetting[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface ProductService {
  id: number;
  user_id: number;
  product_id: number;
  service_type: "care" | "maintenance" | "monitoring" | "nutrition";
  status: "active" | "expired" | "pending" | "extended";
  start_date: string;
  end_date: string;
  created_at: string;
  updated_at: string;
  Product?: {
    id: number;
    name: string;
    age: number;
    images?: string[];
  };
  User?: {
    id: number;
    full_name: string;
    email: string;
  };
}

export interface ProductServiceHistory {
  id: number;
  service_id: number;
  action_type: "extended" | "activated" | "expired";
  years_extended?: number;
  extension_fee?: number;
  order_id?: number;
  order_item_id?: number;
  created_at: string;
}

export interface ProductServicesResponse {
  services: ProductService[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
  };
}

export interface MyPlant {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  age: number;
  type: string;
  user_id: number;
  category_id: number | null;
  garden_id: number;
  bed_id: number;
  cell_id: number | null;
  status: string | null;
  birth_date: string | null;
  camera_url: string | null;
  camera_username: string | null;
  camera_password: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  images: string[];
  garden_name: string;
  bed_name: string;
  cell_number: number;
  product_services: {
    id?: number;
    service_type: string;
    start_date: string;
    end_date: string;
    status: string;
    amount_paid?: number;
  }[];
}
