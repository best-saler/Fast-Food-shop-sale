import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WaterCanvas } from './components/WaterCanvas';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { BACKGROUND_PHOTOS } from './data/equipment';
import { buildWhatsAppUrl } from './utils/contact';
import { playSoftClick } from './utils/sound';

function ContactApp() {
  const [loadRestImages, setLoadRestImages] = useState(false);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);

  const whatsAppUrl = useMemo(() => buildWhatsAppUrl('', ''), []);

  // Load only the primary WebP immediately; defer the other 8 tiles until after first paint
  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setLoadRestImages(true), { timeout: 600 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(() => setLoadRestImages(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="relative isolate min-h-[100dvh] flex items-center justify-center overflow-hidden p-6 text-[#FFF8F1]">
      {/* Blurred 9-photo WebP mosaic background with gentle GPU-cached water drift */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#140B06]"
      >
        <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1 sm:gap-1.5 scale-[1.06]">
          {BACKGROUND_PHOTOS.map((photo, index) => {
            const shouldLoad = Boolean(photo.priority) || loadRestImages;
            return (
              <div
                key={photo.id}
                ref={(el) => {
                  tileRefs.current[index] = el;
                }}
                className="relative h-full w-full overflow-hidden bg-[#1F120A] will-change-transform [contain:layout_paint_style]"
              >
                {shouldLoad && (
                  <img
                    src={photo.src}
                    alt=""
                    loading={photo.priority ? 'eager' : 'lazy'}
                    decoding="async"
                    fetchPriority={photo.priority ? 'high' : 'low'}
                    className="h-full w-full object-cover object-center blur-[4px] scale-[1.12]"
                  />
                )}
              </div>
            );
          })}
        </div>
        {/* Dark espresso-brown overlay for crisp visual contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A0D06]/68 via-[#180C06]/74 to-[#100804]/86" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(234,88,12,0.14),transparent_68%)]" />
      </div>

      {/* Interactive non-blocking water bubbles & ripples */}
      <WaterCanvas tileRefs={tileRefs} />

      {/* Centered large round WhatsApp icon only */}
      <main className="relative z-10 flex items-center justify-center animate-scale-in">
        <a
          href={whatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open WhatsApp chat"
          onClick={() => playSoftClick('primary')}
          className="group relative flex h-32 w-32 sm:h-40 sm:w-40 items-center justify-center rounded-full bg-gradient-to-br from-[#25D366] via-[#1DB954] to-[#128C7E] text-white shadow-[0_22px_60px_-8px_rgba(37,211,102,0.72),0_0_0_10px_rgba(37,211,102,0.16)] ring-2 ring-white/40 hover:scale-105 hover:shadow-[0_26px_70px_-6px_rgba(37,211,102,0.85),0_0_0_14px_rgba(37,211,102,0.22)] active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#4ADE80]"
        >
          <WhatsAppIcon className="h-16 w-16 sm:h-20 sm:w-20 drop-shadow-[0_4px_12px_rgba(0,0,0,0.28)] transition-transform duration-200 group-hover:scale-105" />
        </a>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ContactApp />
    </ErrorBoundary>
  );
}
