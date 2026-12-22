import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface BannerSlide {
  id: string;
  pcImage: string;
  mobileImage: string;
  alt: string;
  to: string;
}

const SLIDES: BannerSlide[] = [
  {
    id: 'kids-bundle-banner',
    pcImage: '/banners/kids-bundle-pc.jpg',
    mobileImage: '/banners/kids-bundle-mobile.jpg',
    alt: 'Kids Educational Mega Bundle — Printable Worksheets, Flashcards, Puzzles, Colouring & Instant Digital Download',
    to: '/products/kids-educational-mega-bundle',
  },
  {
    id: 'youtube-bundle-banner',
    pcImage: '/banners/youtube-bundle-pc.jpg',
    mobileImage: '/banners/youtube-bundle-mobile.jpg',
    alt: '5,000+ YouTube Thumbnail Template Bundle — Editable Multi-Niche Creator Templates & Instant Digital Download',
    to: '/products/youtube-thumbnail-template-bundle',
  },
];

export function HeroBannerCarousel() {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Preload banner images so slide transitions never flicker or collapse height
  useEffect(() => {
    SLIDES.forEach((s) => {
      const imgPc = new Image();
      imgPc.src = s.pcImage;
      const imgMob = new Image();
      imgMob.src = s.mobileImage;
    });
  }, []);

  useEffect(() => {
    if (paused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, prefersReducedMotion]);

  const current = SLIDES[index];
  const goPrev = () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const goNext = () => setIndex((prev) => (prev + 1) % SLIDES.length);

  return (
    <section
      aria-label="MegaSmartBundle Featured Banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full overflow-hidden bg-slate-950"
    >
      {/* Locked aspect-ratio box prevents Section 2 from ever jumping up during transitions */}
      <div className="relative w-full aspect-[3/4] md:aspect-[16/9] max-h-[680px] overflow-hidden bg-slate-950">
        <AnimatePresence initial={false}>
          <motion.div
            key={current.id}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            className="absolute inset-0 h-full w-full"
          >
            <Link to={current.to} className="block h-full w-full focus:outline-none">
              <picture className="block h-full w-full">
                <source media="(max-width: 767px)" srcSet={current.mobileImage} />
                <img
                  src={current.pcImage}
                  alt={current.alt}
                  className="block h-full w-full object-cover object-center"
                />
              </picture>
            </Link>
          </motion.div>
        </AnimatePresence>

        {/* Subtle overlaid navigation arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous banner"
          className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/60 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/90 sm:left-5 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next banner"
          className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-slate-950/60 text-white backdrop-blur-sm transition-colors hover:bg-slate-950/90 sm:right-5 sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Subtle overlaid slide indicator dots */}
        <div
          className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-950/55 px-3 py-1.5 backdrop-blur-sm sm:bottom-5"
          role="tablist"
          aria-label="Banner slides"
        >
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === index}
              aria-label={`View banner ${idx + 1}`}
              onClick={() => setIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === index ? 'w-7 bg-amber-400' : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
