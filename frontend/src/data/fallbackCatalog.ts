import type { Product, ProductFAQ, Testimonial } from '@/types';

/**
 * Preview fallback data used when the backend/Supabase database is unreachable.
 * Product names, INR pricing, descriptions, and FAQs match MegaSmartBundle's
 * verified catalog. Reviews remain strictly empty until genuine verified buyers submit feedback.
 */
export const PREVIEW_PRODUCTS: Product[] = [
  {
    id: 'preview-kids-educational-bundle',
    name: 'Kids Educational Mega Bundle',
    slug: 'kids-educational-mega-bundle',
    subtitle: 'Printable Worksheets, Activities, Flashcards, Puzzles & Colouring Pages',
    headline: 'Printable Learning Resources Across 10 Categories',
    short_description:
      'A huge collection of printable worksheets, activities, flashcards, puzzles and colouring pages across 10 learning categories — delivered instantly online.',
    full_description:
      'Make learning fun and engaging at home or in the classroom. The Kids Educational Mega Bundle is a large collection of printable learning resources created by MegaSmartBundle, organised into 10 easy-to-browse categories. Print what you need, when you need it — perfect for daily practice, holidays, homeschooling and classroom activities.',
    price: 29900,
    sale_price: 19900,
    category_id: null,
    category: { id: 'cat-edu', name: 'Educational Bundles', slug: 'educational-bundles' },
    thumbnail: '/kids-educational-bundle.jpg',
    whats_included: [
      'Early Learning',
      'Maths and Numbers',
      'English and Grammar',
      'Science and Nature',
      'Creative Activities',
      'Brain Games',
      'General Knowledge',
      'Montessori and STEM',
      'Flashcards and Puzzles',
      'Learning Planners',
    ],
    benefits: [
      'Saves preparation time',
      'Ready to print',
      'Covers many subjects in one place',
      'Use again and again',
      'Instant digital delivery',
    ],
    features: [
      'Personal, family and classroom printable licence',
      '1 PDF with Google Drive access link(s) delivered after payment',
      'No physical item shipped — instant online access',
      '30-day no-questions-asked refund guarantee',
    ],
    specifications: [
      { label: 'Product type', value: 'Digital download (printable)' },
      { label: 'Delivery', value: 'Google Drive link by email + on-screen after payment' },
      { label: 'Delivered as', value: '1 PDF with access link(s)' },
      { label: 'File format', value: 'PDF (printable)' },
      { label: 'Total size', value: 'Varies by bundle version' },
      { label: 'Physical product', value: 'No — nothing is shipped' },
      { label: 'Licence', value: 'Personal, family and classroom use (see Licence & Usage)' },
    ],
    how_it_works: [
      'Choose the Kids Educational Mega Bundle.',
      'Complete secure online payment (UPI, cards, net banking).',
      'Receive your Google Drive access link immediately on screen and by email.',
      'Download and print the worksheets you need.',
    ],
    file_formats: ['PDF (printable)'],
    file_size_label: 'Varies by bundle version',
    file_count: null,
    download_limit: 5,
    allow_multiple_quantity: false,
    cta_label: 'Buy Now',
    status: 'published',
    is_featured: true,
    is_best_seller: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'preview-youtube-thumbnail-bundle',
    name: '5,000+ YouTube Thumbnail Template Bundle',
    slug: 'youtube-thumbnail-template-bundle',
    subtitle: 'Ready-Made Editable Creator Templates Across Popular Video Niches',
    headline: 'Create Eye-Catching YouTube Thumbnails in Minutes',
    short_description:
      '5,000+ ready-made, editable YouTube thumbnail templates for gaming, trading, vlogs, education, business and more.',
    full_description:
      'Spend more time creating content and less time designing thumbnails. This bundle includes 5,000+ ready-made thumbnail templates created by MegaSmartBundle across popular content styles. Customise text, colours and images in tools such as Photoshop and Canva, and publish eye-catching thumbnails in minutes.',
    price: 49900,
    sale_price: 29900,
    category_id: null,
    category: { id: 'cat-creator', name: 'Creator Templates', slug: 'creator-templates' },
    thumbnail: '/youtube-thumbnail-bundle.jpg',
    whats_included: [
      'Gaming',
      'Trading & Finance',
      'Vlogs',
      'Education',
      'Business',
      'Tech',
      'Motivation',
      'Lifestyle & Reviews',
    ],
    benefits: [
      'Saves design time',
      'Consistent, professional look',
      'Easy to customise',
      'Works for many niches',
      'Instant digital delivery',
    ],
    features: [
      'Use for your own channels and client video thumbnails',
      'Customisable text, colours and imagery',
      '1 shared Google Drive folder link delivered after payment',
      '30-day no-questions-asked refund guarantee',
    ],
    specifications: [
      { label: 'Product type', value: 'Digital download (editable templates)' },
      { label: 'Delivery', value: 'Google Drive link by email + on-screen after payment' },
      { label: 'Delivered as', value: '1 shared folder link' },
      { label: 'Compatible with', value: 'Photoshop and Canva' },
      { label: 'Total size', value: 'Varies by bundle version' },
      { label: 'Physical product', value: 'No — nothing is shipped' },
      {
        label: 'Licence',
        value: 'Own channels and client thumbnails; no resale of template files (see Licence & Usage)',
      },
    ],
    how_it_works: [
      'Choose the 5,000+ YouTube Thumbnail Template Bundle.',
      'Complete secure online payment (UPI, cards, net banking).',
      'Receive your Google Drive access link immediately on screen and by email.',
      'Open and customise templates in Photoshop or Canva.',
    ],
    file_formats: ['Photoshop (PSD)', 'Canva Templates'],
    file_size_label: 'Varies by bundle version',
    file_count: null,
    download_limit: 5,
    allow_multiple_quantity: false,
    cta_label: 'Buy Now',
    status: 'published',
    is_featured: true,
    is_best_seller: false,
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_GENERAL_FAQS: ProductFAQ[] = [
  {
    id: 'faq-gen-1',
    product_id: null,
    faq_group: 'general',
    question: 'What do I get when I purchase?',
    answer:
      'You receive instant digital access to the original downloadable bundle you ordered, delivered as a Google Drive link on screen after verified payment and by email.',
    display_order: 1,
  },
  {
    id: 'faq-gen-2',
    product_id: null,
    faq_group: 'general',
    question: 'How is the product delivered?',
    answer:
      'Delivery is 100% digital. Right after payment verification, your download link appears on the Payment Successful page and is emailed to you (usually instantly, and within 1 hour at most).',
    display_order: 2,
  },
  {
    id: 'faq-gen-3',
    product_id: null,
    faq_group: 'general',
    question: 'Is this a physical product?',
    answer:
      'No. All products on MegaSmartBundle are digital downloads. Nothing is physically shipped and there are no shipping charges.',
    display_order: 3,
  },
  {
    id: 'faq-gen-4',
    product_id: null,
    faq_group: 'general',
    question: 'Which payment methods are supported?',
    answer:
      'We accept UPI, Credit Cards, Debit Cards, Net Banking, and supported digital wallets.',
    display_order: 4,
  },
  {
    id: 'faq-gen-5',
    product_id: null,
    faq_group: 'general',
    question: 'Is my payment secure?',
    answer:
      'Yes. All transactions are processed over encrypted connections by our RBI-authorised payment partner. MegaSmartBundle never sees or stores your full card number, UPI PIN, or bank credentials.',
    display_order: 5,
  },
  {
    id: 'faq-gen-6',
    product_id: null,
    faq_group: 'general',
    question: 'What is your refund policy?',
    answer:
      'We offer a 30-day no-questions-asked refund policy. Email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp with your Order ID within 30 days of purchase.',
    display_order: 6,
  },
  {
    id: 'faq-gen-7',
    product_id: null,
    faq_group: 'general',
    question: 'What are the licence and usage terms?',
    answer:
      'Purchases include a non-transferable usage licence for personal, family, classroom, or creator channel use as stated on our Licence & Usage page. Reselling or redistributing the original files is not permitted.',
    display_order: 7,
  },
  {
    id: 'faq-gen-8',
    product_id: null,
    faq_group: 'general',
    question: 'What if I lose my download link?',
    answer:
      'Open My Orders, enter your email and Order ID, verify the one-time code and your Google Drive link will be shown again. You can also contact us on email or WhatsApp.',
    display_order: 8,
  },
  {
    id: 'faq-gen-9',
    product_id: null,
    faq_group: 'general',
    question: 'How do I contact support?',
    answer:
      'Email megasmartbundle@gmail.com or message +91 97313 59085 on WhatsApp during working hours (9:00 AM – 10:00 PM IST). We aim to respond within 24 hours.',
    display_order: 9,
  },
];

export const PREVIEW_PRODUCT_FAQS: Record<string, ProductFAQ[]> = {
  'kids-educational-mega-bundle': [
    {
      id: 'faq-kids-1',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'How will I receive the bundle?',
      answer:
        "Right after your payment is confirmed, you'll see your Google Drive link on screen and receive it by email.",
      display_order: 1,
    },
    {
      id: 'faq-kids-2',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Is this a physical product?',
      answer: 'No. It is a digital product; nothing is shipped.',
      display_order: 2,
    },
    {
      id: 'faq-kids-3',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Can I print the pages more than once?',
      answer: 'Yes, for your own family or classroom.',
      display_order: 3,
    },
    {
      id: 'faq-kids-4',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Can I resell or share the files?',
      answer: 'No. See our Licence & Usage page.',
      display_order: 4,
    },
    {
      id: 'faq-kids-5',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: "What if I don't receive my link?",
      answer:
        'Check spam/promotions, then contact us by email at megasmartbundle@gmail.com or WhatsApp +91 97313 59085 with your order ID.',
      display_order: 5,
    },
    {
      id: 'faq-kids-6',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Can I get a refund?',
      answer: 'Yes, within 30 days. See our Refund Policy.',
      display_order: 6,
    },
  ],
  'youtube-thumbnail-template-bundle': [
    {
      id: 'faq-yt-1',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'How will I receive the bundle?',
      answer:
        "Right after your payment is confirmed, you'll see your Google Drive link on screen and receive it by email.",
      display_order: 1,
    },
    {
      id: 'faq-yt-2',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Which software do I need?',
      answer:
        'The templates are designed to work with Photoshop and Canva so you can easily edit text, colours, and images.',
      display_order: 2,
    },
    {
      id: 'faq-yt-3',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Can I use the templates for client videos?',
      answer:
        'Yes, you may make finished thumbnail images for your own channels and client videos. Reselling or sharing the editable template files is prohibited — see our Licence & Usage page.',
      display_order: 3,
    },
    {
      id: 'faq-yt-4',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Is this a physical product?',
      answer: 'No. It is a digital product; nothing is shipped.',
      display_order: 4,
    },
    {
      id: 'faq-yt-5',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: "What if I don't receive my link?",
      answer:
        'Check spam/promotions, or use My Orders to look up your purchase. You can also contact megasmartbundle@gmail.com or WhatsApp +91 97313 59085.',
      display_order: 5,
    },
    {
      id: 'faq-yt-6',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Can I get a refund?',
      answer: 'Yes, within 30 days. See our Refund Policy.',
      display_order: 6,
    },
  ],
};

// Keep verified reviews strictly empty until genuine verified buyers submit feedback
export const PREVIEW_TESTIMONIALS: Testimonial[] = [];

export const PREVIEW_GALLERY_IMAGES: Record<
  string,
  { id: string; image_url: string; alt_text: string }[]
> = {
  'kids-educational-mega-bundle': [
    {
      id: 'preview-kids-1',
      image_url: '/previews/kids-preview-worksheets.jpg',
      alt_text: 'Kids Educational Mega Bundle — Alphabet tracing, counting, and shape worksheets preview',
    },
    {
      id: 'preview-kids-2',
      image_url: '/previews/kids-preview-activities.jpg',
      alt_text: 'Kids Educational Mega Bundle — Flashcards, maze puzzle, colouring pages, and reward chart preview',
    },
  ],
  'youtube-thumbnail-template-bundle': [
    {
      id: 'preview-yt-1',
      image_url: '/previews/youtube-preview-layouts.jpg',
      alt_text: '5,000+ YouTube Thumbnail Template Bundle — Tech, Finance, Business & Education layouts preview',
    },
    {
      id: 'preview-yt-2',
      image_url: '/previews/youtube-preview-niches.jpg',
      alt_text: '5,000+ YouTube Thumbnail Template Bundle — Gaming, Vlogs, Tutorial & Motivation layouts preview',
    },
  ],
};
