/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CLARITY_ID?: string;
  readonly VITE_META_PIXEL_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface FacebookPixelFn {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: (...args: unknown[]) => void;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
}

interface ClarityFn {
  (...args: unknown[]): void;
  q?: unknown[];
}

interface Window {
  fbq?: FacebookPixelFn;
  _fbq?: FacebookPixelFn;
  clarity?: ClarityFn;
  dataLayer?: Array<Record<string, unknown>>;
  gtag?: (...args: unknown[]) => void;
}
