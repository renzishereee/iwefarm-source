export interface User {
  id: number;
  full_name: string;
  email: string;
  role: 'admin' | 'provider' | 'user' | 'staff' | 'manager';
  phone?: string;
  gender?: 'male' | 'female' | 'other';
  dob?: string;
  address?: string;
  bio?: string;
  avatar_url?: string;
  referral_code?: string;
  referred_by?: number;
  rank_id?: number;
  created_at: string;
  updated_at: string;
  permissions?: Record<string, boolean> | null;
  effectivePermissions?: Record<string, boolean>;
}

export interface Rank {
    id: number;
    code: string;
    name: string;
    level: number;
    required_revenue: number;
    color: string;
    created_at: string;
    updated_at: string;
}

export interface Wallet {
    id: number;
    balance: number;
    created_at: string;
    updated_at: string;
}

export interface UserSale {
    id: number;
    user_id: number;
    amount: string;
    type: "purchase" | "refund" | string;
    note?: string;
    created_at: string;
    updated_at: string;
}
export interface AuthResponse {
    success: boolean;
    message: string;
    data?: {
        token: string;
        user: User;
        email?: string;
        is_verify_email?: boolean;
        email_sent?: boolean;
        email_message?: string;
    };
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData {
    full_name: string;
    email: string;
    password: string;
    phone?: string;
    gender?: "male" | "female" | "other";
    dob?: string;
    address?: string;
    bio?: string;
    referral_code?: string;
}
