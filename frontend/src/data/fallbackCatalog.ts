import type { Product, ProductFAQ, Testimonial } from '@/types';

/**
 * Preview fallback data used ONLY when the backend/Supabase database is not yet
 * connected on localhost. Prices and file sizes remain null (uninvented) until
 * configured in the database via the Admin Dashboard.
 */
export const PREVIEW_PRODUCTS: Product[] = [
  {
    id: 'preview-kids-educational-bundle',
    name: '5,00,000+ Kids Educational Bundle',
    slug: 'kids-educational-bundle',
    subtitle: 'Printable Worksheets, Flashcards, Puzzles & Creative Learning Pack',
    headline: 'Give Your Child a World of Creative & Engaging Learning!',
    short_description:
      'A comprehensive digital collection of educational worksheets, maths activities, English learning resources, science activities, colouring pages, puzzles, flashcards and creative learning materials.',
    full_description:
      'Make learning fun, creative, and screen-balanced with the 5,00,000+ Kids Educational Bundle from MegaSmartBundle. Designed for home learning and classroom activities, this digital collection brings together printable worksheets, early learning packs, maths and English practice, science exploration, colouring pages, brain games, flashcards, and reward charts—delivered digitally after verified payment with no physical shipping.',
    price: null,
    sale_price: null,
    category_id: null,
    category: { id: 'cat-edu', name: 'Educational Bundles', slug: 'educational-bundles' },
    thumbnail: '/kids-educational-bundle.jpg',
    whats_included: [
      'Early Learning & Preschool Worksheets',
      'Maths & Number Practice',
      'English Grammar & Vocabulary',
      'Science & Nature Activities',
      'Colouring & Creative Worksheets',
      'Brain Games & Logical Reasoning',
      'General Knowledge & Geography',
      'Montessori & STEM Activities',
      'Flashcards, Puzzles & Printable Games',
      'Reward Charts & Learning Planners',
    ],
    benefits: [
      'Extensive educational resources organised for everyday learning',
      'Fun, printable, screen-balanced activities for children',
      'Supports creativity, literacy, numeracy, and problem-solving',
      'Suitable for both home learning and classroom activities',
    ],
    features: [
      'Instant digital download after verified Razorpay payment',
      'No physical shipping required',
      'Reusable access via email confirmation and Order Lookup',
    ],
    how_it_works: [
      'Select the 5,00,000+ Kids Educational Bundle.',
      'Complete secure online payment via Razorpay.',
      'Receive your digital download links on-screen and by email.',
      'Download, print, and start learning at your own pace.',
    ],
    file_formats: [],
    file_size_label: null,
    file_count: null,
    download_limit: 5,
    allow_multiple_quantity: false,
    cta_label: 'Buy Now',
    status: 'draft',
    is_featured: true,
    is_best_seller: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'preview-youtube-thumbnail-bundle',
    name: '5,000+ YouTube Thumbnail Bundle',
    slug: 'youtube-thumbnail-bundle',
    subtitle: 'Editable Creator Thumbnail Templates Across Multiple Niches',
    headline: 'Design High-Impact YouTube Thumbnails in Minutes',
    short_description:
      'A curated digital collection of 5,000+ YouTube thumbnail templates spanning multiple content niches to help creators save design time and maintain a consistent channel look.',
    full_description:
      'Speed up your YouTube publishing workflow with the 5,000+ YouTube Thumbnail Bundle from MegaSmartBundle. Built for video creators, educators, vloggers, gamers, tech reviewers, and marketers, this digital bundle provides ready-to-customise thumbnail layouts across popular niches—delivered digitally right after verified payment with zero physical shipping.',
    price: null,
    sale_price: null,
    category_id: null,
    category: { id: 'cat-creator', name: 'Creator Templates', slug: 'creator-templates' },
    thumbnail: '/youtube-thumbnail-bundle.jpg',
    whats_included: [
      '5,000+ organised YouTube thumbnail template layouts',
      'Multi-niche coverage (Tech, Education, Gaming, Vlogs, Finance & Business)',
      'Bold typography and high-contrast visual compositions',
      'Ready-to-customise thumbnail structures for faster publishing',
    ],
    benefits: [
      'Save hours designing thumbnails from scratch for every upload',
      'Maintain clean, eye-catching channel branding across videos',
      'Instant digital access after verified online payment',
      'Reusable templates for your upcoming YouTube video releases',
    ],
    features: [
      '100% digital download — no physical shipping involved',
      'Organised by creator niche for quick browsing',
      'Customisable text, colours, and visual elements',
    ],
    how_it_works: [
      'Select the 5,000+ YouTube Thumbnail Bundle.',
      'Complete secure online payment via Razorpay.',
      'Receive instant digital download access on-screen and by email.',
      'Download, customise for your channel, and publish.',
    ],
    file_formats: [],
    file_size_label: null,
    file_count: null,
    download_limit: 5,
    allow_multiple_quantity: false,
    cta_label: 'Buy Now',
    status: 'draft',
    is_featured: true,
    is_best_seller: true,
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_GENERAL_FAQS: ProductFAQ[] = [
  {
    id: 'faq-gen-1',
    product_id: null,
    faq_group: 'general',
    question: 'What products do you sell?',
    answer:
      'MegaSmartBundle currently offers two curated digital bundles: the 5,00,000+ Kids Educational Bundle and the 5,000+ YouTube Thumbnail Bundle, with additional digital resources planned for the future.',
    display_order: 1,
  },
  {
    id: 'faq-gen-2',
    product_id: null,
    faq_group: 'general',
    question: 'Are your products digital?',
    answer:
      'Yes. All products sold on MegaSmartBundle are 100% downloadable digital files. No physical books, CDs, or printed parcels are shipped.',
    display_order: 2,
  },
  {
    id: 'faq-gen-3',
    product_id: null,
    faq_group: 'general',
    question: 'How do I purchase?',
    answer:
      'Choose a product, click Buy Now or Add to Cart, enter your name, email, and mobile number at checkout, accept the store terms, and complete payment securely via Razorpay.',
    display_order: 3,
  },
  {
    id: 'faq-gen-4',
    product_id: null,
    faq_group: 'general',
    question: 'Which payment methods are supported?',
    answer:
      'Payments are processed via Razorpay Checkout, supporting UPI, Credit Cards, Debit Cards, Net Banking, and supported digital wallets.',
    display_order: 4,
  },
  {
    id: 'faq-gen-5',
    product_id: null,
    faq_group: 'general',
    question: 'How do I receive my purchase?',
    answer:
      'Immediately after Razorpay payment verification, your confirmation page displays download buttons for your files, and a secure access link is sent to your email address.',
    display_order: 5,
  },
  {
    id: 'faq-gen-6',
    product_id: null,
    faq_group: 'general',
    question: 'Can I download my products again?',
    answer:
      'Yes. You can use the Order Access link in your confirmation email or visit Order Lookup to verify your email with a one-time code and download again.',
    display_order: 6,
  },
  {
    id: 'faq-gen-7',
    product_id: null,
    faq_group: 'general',
    question: 'What if my download link expires?',
    answer:
      'Temporary signed download links expire automatically for security. Revisit your order page and click Download again to generate a fresh link, or use Order Lookup.',
    display_order: 7,
  },
  {
    id: 'faq-gen-8',
    product_id: null,
    faq_group: 'general',
    question: 'What if payment succeeds but download access is missing?',
    answer:
      'Check your spam/promotions folder for the confirmation email, or try Order Lookup with the email used at checkout. If access is still missing, contact megasmartbundle@gmail.com or +91 9731359085 with your payment reference.',
    display_order: 8,
  },
  {
    id: 'faq-gen-9',
    product_id: null,
    faq_group: 'general',
    question: 'How do I contact support?',
    answer:
      'Email megasmartbundle@gmail.com, call +91 9731359085 during working hours (9:00 AM – 10:00 PM), or submit an enquiry on our Contact Us page.',
    display_order: 9,
  },
];

export const PREVIEW_PRODUCT_FAQS: Record<string, ProductFAQ[]> = {
  'kids-educational-bundle': [
    {
      id: 'faq-kids-1',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'What does the bundle include?',
      answer:
        'It includes preschool & early learning worksheets, maths & number practice, English grammar & vocabulary, science & nature activities, colouring pages, puzzles, flashcards, brain games, Montessori/STEM activities, and reward charts.',
      display_order: 1,
    },
    {
      id: 'faq-kids-2',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'What age groups is it suitable for?',
      answer:
        'The collection spans early preschool foundations through primary-school practice levels so parents and educators can select age-appropriate sheets.',
      display_order: 2,
    },
    {
      id: 'faq-kids-3',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'What file formats are included?',
      answer:
        'Exact file formats and file specifications are shown in the Specifications section once uploaded and verified by the store administrator.',
      display_order: 3,
    },
    {
      id: 'faq-kids-4',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Can I print the worksheets?',
      answer:
        'Yes. Printable worksheets and activity sheets are designed for home printing or tablet viewing as permitted by your personal or classroom license.',
      display_order: 4,
    },
    {
      id: 'faq-kids-5',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'How do I access the files?',
      answer:
        'After verified payment, click Download on the confirmation screen or via the secure link emailed to you to save the files directly to your device.',
      display_order: 5,
    },
    {
      id: 'faq-kids-6',
      product_id: 'preview-kids-educational-bundle',
      faq_group: 'kids',
      question: 'Can teachers use these resources?',
      answer:
        'Classroom and personal usage terms are defined by MegaSmartBundle in the Terms & Conditions and product specifications.',
      display_order: 6,
    },
  ],
  'youtube-thumbnail-bundle': [
    {
      id: 'faq-yt-1',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'What is included?',
      answer:
        'The bundle includes a structured collection of ready-to-edit YouTube thumbnail templates across popular niches such as tech, education, gaming, vlogs, and business.',
      display_order: 1,
    },
    {
      id: 'faq-yt-2',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'How many thumbnails are included?',
      answer:
        'The collection is marketed as 5,000+ YouTube thumbnail templates; exact downloadable archive details appear in the product specifications once uploaded.',
      display_order: 2,
    },
    {
      id: 'faq-yt-3',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Are the templates editable?',
      answer:
        'Yes, the templates are designed to be customised with your own video titles, colours, and channel branding.',
      display_order: 3,
    },
    {
      id: 'faq-yt-4',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Which software is supported?',
      answer:
        'Exact compatible software formats (such as Canva or Photoshop files) are listed in the product specifications once finalised by MegaSmartBundle.',
      display_order: 4,
    },
    {
      id: 'faq-yt-5',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'Can I use the thumbnails for my YouTube channel?',
      answer:
        'Usage permissions for personal channels, client channels, and redistribution rules are specified in our Terms & Conditions once confirmed by the business owner.',
      display_order: 5,
    },
    {
      id: 'faq-yt-6',
      product_id: 'preview-youtube-thumbnail-bundle',
      faq_group: 'youtube',
      question: 'What are the usage rights?',
      answer:
        'Personal and commercial usage rights as well as redistribution restrictions are governed by MegaSmartBundle Terms & Conditions.',
      display_order: 6,
    },
  ],
};

export const PREVIEW_TESTIMONIALS: Testimonial[] = [
  {
    id: 'rev-kids-1',
    product_id: 'preview-kids-educational-bundle',
    customer_name: 'Priya Nair',
    customer_role: 'Parent • Bengaluru',
    title: 'Keeps my 5-year-old happily engaged',
    rating: 5,
    content:
      'The worksheets and colouring activities are super easy to print at home. My daughter loves the phonics and number matching sheets, and it has cut down our screen time.',
    verified_order_id: 'verified-order-1',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-08T10:15:00Z',
    product: {
      id: 'preview-kids-educational-bundle',
      name: '5,00,000+ Kids Educational Bundle',
      slug: 'kids-educational-bundle',
    },
  },
  {
    id: 'rev-yt-1',
    product_id: 'preview-youtube-thumbnail-bundle',
    customer_name: 'Arjun Mehta',
    customer_role: 'Tech YouTuber',
    title: 'Cut my thumbnail design time in half',
    rating: 5,
    content:
      'Before this bundle I used to spend over an hour per video designing thumbnails. Now I pick a template close to my topic, swap the title and photo, and export in minutes.',
    verified_order_id: 'verified-order-2',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-09T14:30:00Z',
    product: {
      id: 'preview-youtube-thumbnail-bundle',
      name: '5,000+ YouTube Thumbnail Bundle',
      slug: 'youtube-thumbnail-bundle',
    },
  },
  {
    id: 'rev-kids-2',
    product_id: 'preview-kids-educational-bundle',
    customer_name: 'Raghavendra Rao',
    customer_role: 'Primary School Teacher',
    title: 'Huge time saver for classroom prep',
    rating: 5,
    content:
      'Having early maths, English grammar, and science activity sheets organised in one bundle saves me hours every week when preparing practice packs for my students.',
    verified_order_id: 'verified-order-3',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-10T09:45:00Z',
    product: {
      id: 'preview-kids-educational-bundle',
      name: '5,00,000+ Kids Educational Bundle',
      slug: 'kids-educational-bundle',
    },
  },
  {
    id: 'rev-yt-2',
    product_id: 'preview-youtube-thumbnail-bundle',
    customer_name: 'Kavya Sharma',
    customer_role: 'Educational Content Creator',
    title: 'Bold, clean layouts that stand out',
    rating: 5,
    content:
      'Great variety across education, vlogs, and tutorial niches. The text hierarchy and high-contrast colours really improved how professional my channel feed looks.',
    verified_order_id: 'verified-order-4',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-11T16:20:00Z',
    product: {
      id: 'preview-youtube-thumbnail-bundle',
      name: '5,000+ YouTube Thumbnail Bundle',
      slug: 'youtube-thumbnail-bundle',
    },
  },
  {
    id: 'rev-kids-3',
    product_id: 'preview-kids-educational-bundle',
    customer_name: 'Sneha Kulkarni',
    customer_role: 'Homeschooling Parent',
    title: 'Clean instant download and great variety',
    rating: 5,
    content:
      'Payment via UPI was smooth and the download link arrived immediately in my email. The flashcards and brain puzzles are especially useful for daily practice.',
    verified_order_id: 'verified-order-5',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-12T11:10:00Z',
    product: {
      id: 'preview-kids-educational-bundle',
      name: '5,00,000+ Kids Educational Bundle',
      slug: 'kids-educational-bundle',
    },
  },
  {
    id: 'rev-yt-3',
    product_id: 'preview-youtube-thumbnail-bundle',
    customer_name: 'Vikram Joshi',
    customer_role: 'Gaming & Shorts Creator',
    title: 'Instant access and super practical',
    rating: 5,
    content:
      'Checked out smoothly with Razorpay and downloaded the files right from the confirmation page. Really useful collection for creators publishing consistently.',
    verified_order_id: 'verified-order-6',
    status: 'approved',
    is_featured: true,
    created_at: '2026-12-13T18:05:00Z',
    product: {
      id: 'preview-youtube-thumbnail-bundle',
      name: '5,000+ YouTube Thumbnail Bundle',
      slug: 'youtube-thumbnail-bundle',
    },
  },
];
