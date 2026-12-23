import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, X, AlertCircle } from 'lucide-react';
import { ToastMessage } from '../../types/bhusetu';

export const BrandMark: React.FC<{ dark?: boolean; compact?: boolean }> = ({ dark = false, compact = false }) => (
  <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
    <svg
      width={compact ? 22 : 24}
      height={compact ? 22 : 24}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="5"
        fill={dark ? '#FAF9F6' : '#0B1524'}
      />
      <path
        d="M6.5 14.5L10.5 9L14 12.5L17.5 7.5"
        stroke={dark ? '#0F6B5C' : '#3AB7A1'}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 17H17.5"
        stroke={dark ? '#0B1524' : '#FAF9F6'}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
    <span
      className={`font-display font-bold tracking-tight ${compact ? 'text-[17px]' : 'text-[18px]'} ${
        dark ? 'text-[#FAF9F6]' : 'text-[#0B1524]'
      }`}
    >
      BhuSetu
    </span>
  </span>
);

export const StatusText: React.FC<{
  label: string;
  color: string;
  className?: string;
}> = ({ label, color, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium whitespace-nowrap ${className}`}>
    <span
      className="w-1.5 h-1.5 rounded-full shrink-0"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
    <span style={{ color }}>{label}</span>
  </span>
);

export const AnimatedNumber: React.FC<{
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}> = ({ value, decimals = 0, prefix = '', suffix = '', duration = 650 }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const startVal = display;
    const delta = value - startVal;
    if (Math.abs(delta) < 0.001) {
      setDisplay(value);
      return;
    }
    const startTime = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + delta * eased);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return (
    <span className="tabular-nums">
      {prefix}
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString('en-IN')}
      {suffix}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1524]/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full ${maxWidth} bg-white rounded-xl border border-[#0B1524]/10 shadow-[0_24px_60px_-15px_rgba(11,21,36,0.28)] overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#0B1524]/8">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0B1524] tracking-tight">{title}</h3>
                {subtitle && <p className="text-[13px] text-[#5A6577] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#5A6577] hover:text-[#0B1524] hover:bg-[#F4F2EC] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 py-5 max-h-[75vh] overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1524]/35 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#0B1524]/10 shadow-[-16px_0_48px_-12px_rgba(11,21,36,0.2)] flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#0B1524]/8 shrink-0">
              <div className="min-w-0">
                <h3 className="font-display text-lg font-bold text-[#0B1524] tracking-tight truncate">{title}</h3>
                {subtitle && <p className="text-[13px] text-[#5A6577] mt-0.5 truncate">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-lg text-[#5A6577] hover:text-[#0B1524] hover:bg-[#F4F2EC] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => (
  <div
    className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    aria-live="polite"
  >
    <AnimatePresence>
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'warning'
            ? AlertTriangle
            : t.tone === 'error'
            ? AlertCircle
            : Info;
        const iconColor =
          t.tone === 'success'
            ? 'text-[#0F6B5C]'
            : t.tone === 'warning'
            ? 'text-[#B45309]'
            : t.tone === 'error'
            ? 'text-[#B91C1C]'
            : 'text-[#1E40AF]';
        return (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto bg-[#0B1524] text-[#FAF9F6] rounded-lg px-4 py-3 shadow-[0_12px_32px_rgba(11,21,36,0.28)] border border-white/10 flex items-start gap-3"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold leading-tight">{t.title}</p>
              {t.description && (
                <p className="text-[12px] text-[#CBD5E1] mt-1 leading-snug">{t.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-[#94A3B8] hover:text-white transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        );
      })}
    </AnimatePresence>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="py-16 px-6 text-center bg-white border border-[#0B1524]/8 rounded-xl">
    <h4 className="font-display text-base font-semibold text-[#0B1524]">{title}</h4>
    <p className="text-[13.5px] text-[#5A6577] mt-1.5 max-w-md mx-auto">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const SectionHeading: React.FC<{
  label?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  light?: boolean;
}> = ({ label, title, description, align = 'left', light = false }) => (
  <div className={align === 'center' ? 'text-center max-w-2xl mx-auto' : 'max-w-2xl'}>
    {label && (
      <p
        className={`text-[12.5px] font-medium tracking-wide mb-3 ${
          light ? 'text-[#7DD3C4]' : 'text-[#0F6B5C]'
        }`}
      >
        {label}
      </p>
    )}
    <h2
      className={`font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.025em] leading-[1.12] [text-wrap:balance] ${
        light ? 'text-[#FAF9F6]' : 'text-[#0B1524]'
      }`}
    >
      {title}
    </h2>
    {description && (
      <p
        className={`mt-4 text-[15.5px] leading-[1.65] ${
          light ? 'text-[#CBD5E1]' : 'text-[#4B5563]'
        }`}
      >
        {description}
      </p>
    )}
  </div>
);
