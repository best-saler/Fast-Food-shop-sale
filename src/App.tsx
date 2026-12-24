import { useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WaterCanvas } from './components/WaterCanvas';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { BACKGROUND_PHOTOS } from './data/equipment';
import {
  buildWhatsAppUrl,
  CONTACT_CONSTRAINTS,
  SALE_TITLE,
  WHATSAPP_DISPLAY_NUMBER,
} from './utils/contact';
import { isSoundEnabled, playSoftClick, setSoundEnabled } from './utils/sound';

function SoundOnIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 text-[#FBBF24]"
      aria-hidden="true"
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function SoundOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 text-[#A98D77]"
      aria-hidden="true"
    >
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  );
}

function ContactApp() {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [sentNotice, setSentNotice] = useState(false);
  const [loadRestImages, setLoadRestImages] = useState(false);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);

  const whatsAppUrl = useMemo(() => buildWhatsAppUrl(name, message), [name, message]);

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

  function handleToggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      playSoftClick('primary');
    }
  }

  function handleSendClick() {
    playSoftClick('primary');
    setSentNotice(true);
    window.setTimeout(() => setSentNotice(false), 3200);
  }

  return (
    <div className="relative isolate min-h-[100dvh] flex items-center justify-center overflow-hidden p-4 sm:p-6 text-[#FFF8F1]">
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
        {/* Dark espresso-brown overlay for crisp readability over all 9 photos */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#1A0D06]/68 via-[#180C06]/74 to-[#100804]/86" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(234,88,12,0.14),transparent_68%)]" />
      </div>

      {/* Interactive non-blocking water bubbles & ripples */}
      <WaterCanvas tileRefs={tileRefs} />

      {/* Single compact Contact Us card */}
      <main className="relative z-10 w-full max-w-[440px] rounded-2xl border border-[#7A4E34]/80 bg-[#1E110A]/88 backdrop-blur-md p-6 sm:p-7 shadow-[0_26px_64px_-22px_rgba(0,0,0,0.92)] animate-fade-up">
        <header className="text-center">
          <p className="text-xs font-semibold tracking-wide text-[#FCD34D]">
            {SALE_TITLE}
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.9rem,4.5vw,2.35rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#FFF8F1]">
            Contact Us
          </h1>
          <p className="mt-1.5 text-sm leading-[1.5] text-[#E5D2C1]">
            Enter your name and message to open WhatsApp directly.
          </p>
        </header>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="visitor-name"
              className="block text-sm font-medium text-[#F5E6D8]"
            >
              Name
            </label>
            <input
              id="visitor-name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={CONTACT_CONSTRAINTS.NAME_MAX}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter your name"
              className="mt-1.5 block w-full min-h-[46px] rounded-xl border border-[#6A432C]/90 bg-[#140B07]/95 px-4 py-2.5 text-sm text-[#FFF8F1] placeholder:text-[#A98D77] focus:border-[#F59E0B] focus:bg-[#190E09] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label
                htmlFor="visitor-message"
                className="block text-sm font-medium text-[#F5E6D8]"
              >
                Message
              </label>
              <span className="text-xs font-mono text-[#C5AA95] tabular-nums">
                {message.length}/{CONTACT_CONSTRAINTS.MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id="visitor-message"
              name="message"
              rows={4}
              maxLength={CONTACT_CONSTRAINTS.MESSAGE_MAX}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write your message about the setup sale..."
              className="mt-1.5 block w-full rounded-xl border border-[#6A432C]/90 bg-[#140B07]/95 px-4 py-3 text-sm leading-[1.55] text-[#FFF8F1] placeholder:text-[#A98D77] focus:border-[#F59E0B] focus:bg-[#190E09] focus:outline-none transition-colors resize-none"
            />
          </div>

          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleSendClick}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#15803D] px-6 py-3 text-[15px] font-bold text-white shadow-[0_14px_30px_-10px_rgba(22,163,74,0.85)] ring-1 ring-[#4ADE80]/45 hover:from-[#166534] hover:via-[#15803D] hover:to-[#166534] active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
          >
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            Send
          </a>

          {sentNotice && (
            <p
              role="status"
              aria-live="polite"
              className="text-center text-xs font-medium text-[#86EFAC] animate-fade-up"
            >
              Opening WhatsApp with your message...
            </p>
          )}
        </div>

        <footer className="mt-5 flex items-center justify-between gap-3 border-t border-[#5C3A26]/65 pt-4 text-xs text-[#D6BEA9]">
          <span className="font-mono tabular-nums">
            WhatsApp {WHATSAPP_DISPLAY_NUMBER}
          </span>
          <button
            type="button"
            aria-pressed={soundOn}
            onClick={handleToggleSound}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[#5C3A26]/85 bg-[#150C07]/90 px-2.5 py-1 text-xs font-medium text-[#E5D2C1] hover:border-[#F59E0B]/70 hover:text-[#FFF8F1] active:scale-[0.96] transition-all cursor-pointer whitespace-nowrap"
          >
            {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
            {soundOn ? 'Sound On' : 'Sound Off'}
          </button>
        </footer>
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
