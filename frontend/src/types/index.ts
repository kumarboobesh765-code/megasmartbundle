export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active?: boolean;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ProductImage {
  id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
}

export interface ProductFileSummary {
  id: string;
  name: string;
  original_filename?: string;
  display_name?: string | null;
  file_format: string;
  file_size: number;
  is_active?: boolean;
  display_order?: number;
}

export interface ProductFAQ {
  id: string;
  product_id: string | null;
  faq_group?: string;
  question: string;
  answer: string;
  display_order: number;
  is_active?: boolean;
  product?: { id: string; name: string } | null;
}

export interface Testimonial {
  id: string;
  product_id: string | null;
  customer_name: string;
  customer_role: string | null;
  title?: string | null;
  rating: number;
  content: string;
  verified_order_id?: string | null;
  status?: 'pending' | 'approved' | 'rejected';
  is_featured?: boolean;
  created_at: string;
  product?: { id: string; name: string; slug?: string } | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  headline: string | null;
  short_description: string | null;
  full_description: string | null;
  price: number | null; // paise
  sale_price: number | null; // paise
  category_id: string | null;
  category?: { id: string; name: string; slug: string } | null;
  thumbnail: string | null;
  promotional_image?: string | null;
  video_url?: string | null;
  delivery_url?: string | null;
  sample_file_url?: string | null;
  whats_included?: string[];
  benefits?: string[];
  features?: string[];
  specifications?: ProductSpecification[];
  how_it_works?: string[];
  file_formats: string[];
  file_size_label: string | null;
  file_count: number | null;
  download_limit?: number;
  allow_multiple_quantity: boolean;
  cta_label: string;
  status?: 'draft' | 'published' | 'archived';
  is_featured: boolean;
  is_best_seller: boolean;
  meta_title?: string | null;
  meta_description?: string | null;
  created_at: string;
  updated_at?: string;
  files?: ProductFileSummary[];
  images?: ProductImage[];
}

export interface StoreSettings {
  business_name: string;
  owner_name?: string;
  tagline: string;
  logo_url: string | null;
  favicon_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color: string;
  business_email?: string | null;
  contact_email: string;
  support_phone: string | null;
  business_address?: string | null;
  website_url?: string | null;
  support_hours?: string | null;
  support_response_time?: string | null;
  grievance_officer_name?: string | null;
  grievance_officer_email?: string | null;
  grievance_officer_phone?: string | null;
  payment_partner_label?: string | null;
  payment_provider?: string | null;
  payment_mode?: 'sandbox' | 'production' | null;
  checkout_script_url?: string | null;
  show_categories?: boolean;
  show_compare_price?: boolean;
  policies_last_updated?: string | null;
  policy_statuses?: Record<string, 'draft' | 'published' | { published: boolean }>;
  social_links: Record<string, string>;
  razorpay_key_id: string | null;
  email_from_name?: string;
  email_from_address?: string;
  download_expiry_minutes: number;
  default_download_limit: number;
  max_upload_size_mb?: number;
  privacy_policy: string | null;
  terms_and_conditions: string | null;
  refund_policy: string | null;
  delivery_policy: string | null;
  about_content: string | null;
  seo_default_title: string | null;
  seo_default_description: string | null;
  ga4_measurement_id: string | null;
  gtm_container_id: string | null;
  meta_pixel_id: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderFileItem {
  id: string;
  name: string;
  original_filename: string;
  file_format: string;
  file_size: number;
  downloads_used: number;
  download_limit: number;
  remaining_downloads: number;
}

export interface OrderAccessResponse {
  order: {
    id: string;
    order_number: string;
    subtotal: number;
    discount: number;
    total_amount: number;
    currency: string;
    payment_status: string;
    order_status: string;
    payment_provider?: string | null;
    provider_payment_id?: string | null;
    created_at: string;
    razorpay_payment_id: string | null;
    payment_method: string | null;
    verified_at: string | null;
  };
  customer: {
    full_name: string;
    email: string;
  } | null;
  items: Array<{
    id: string;
    product_id: string;
    product_name: string;
    product_slug: string;
    thumbnail: string | null;
    quantity: number;
    line_total: number;
    download_limit: number;
    delivery_url?: string | null;
    files: OrderFileItem[];
  }>;
  signedUrlExpiryMinutes: number;
}
