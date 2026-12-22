import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Customer {
  id: string;
  name: string;
  phone: string;
  sessions_completed: number;
  free_sessions_available: number;
  notes: string | null;
  created_at: string;
}

export interface Service {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface LocationItem {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  capacity: number | null;
  image_url: string | null;
  gallery: string[];
  is_indoor: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface Occasion {
  id: string;
  title: string;
  is_active: boolean;
  sort_order: number;
}

export interface Booking {
  id: string;
  customer_name: string;
  customer_phone: string;
  location_id: string | null;
  location_type: 'studio' | 'outdoor';
  booking_date: string;
  booking_time: string;
  persons_count: number;
  occasion: string;
  address: string | null;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  price: number;
  deposit_paid: number;
  amount_paid: number;
  payment_status: 'unpaid' | 'deposit' | 'paid';
  payment_method: string | null;
  notes: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  booking_id: string | null;
  amount: number;
  method: string;
  note: string | null;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  title: string | null;
  category: string;
  image_url: string;
  created_at: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  customer_name: string;
  rating: number;
  suggestion: string | null;
  created_at: string;
}

export const STATUS_LABELS: Record<Booking['status'], string> = {
  pending: 'قيد المراجعة',
  confirmed: 'مؤكد',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export const PAYMENT_STATUS_LABELS: Record<Booking['payment_status'], string> = {
  unpaid: 'غير مدفوع',
  deposit: 'مقدم مدفوع',
  paid: 'مدفوع بالكامل',
};

export const PAYMENT_METHODS: Record<string, string> = {
  cash: 'نقدًا',
  card: 'بطاقة',
  transfer: 'تحويل',
};

export const GALLERY_CATEGORIES: Record<string, string> = {
  locations: 'لوكيشنات',
  poses: 'وضعيات',
  ideas: 'أفكار',
};

export const PAYMENT_METHOD_LABELS = PAYMENT_METHODS;
