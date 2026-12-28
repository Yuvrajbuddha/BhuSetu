import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  AlertTriangle,
  Info,
  X,
  AlertCircle,
  ChevronRight,
  RotateCcw,
  Inbox,
} from 'lucide-react';
import { ToastMessage } from '../../types/bhusetu';

export const BrandMark: React.FC<{ dark?: boolean; compact?: boolean; iconOnly?: boolean }> = ({
  dark = false,
  compact = false,
  iconOnly = false,
}) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
    <svg
      width={compact ? 20 : 22}
      height={compact ? 20 : 22}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="4" fill={dark ? '#FBFBFA' : '#0B1524'} />
      <path
        d="M6.5 14.5L10.5 9L14 12.5L17.5 7.5"
        stroke={dark ? '#0F6B5C' : '#3AB7A1'}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 17H17.5"
        stroke={dark ? '#0B1524' : '#FBFBFA'}
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
    {!iconOnly && (
      <span
        className={`font-display font-bold tracking-[-0.02em] ${compact ? 'text-[15.5px]' : 'text-[17px]'} ${
          dark ? 'text-[#FBFBFA]' : 'text-[#0B1524]'
        }`}
      >
        BhuSetu
      </span>
    )}
  </span>
);

export const StatusText: React.FC<{
  label: string;
  color: string;
  className?: string;
}> = ({ label, color, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${className}`}>
    <span
      className="w-1.5 h-1.5 rounded-[1.5px] shrink-0"
      style={{ backgroundColor: color }}
      aria-hidden="true"
    />
    <span style={{ color }}>{label}</span>
  </span>
);

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export const Breadcrumbs: React.FC<{ items: BreadcrumbItem[]; className?: string }> = ({
  items,
  className = '',
}) => (
  <nav
    aria-label="Breadcrumb"
    className={`flex items-center flex-wrap gap-1 text-[12px] text-[#64748B] ${className}`}
  >
    {items.map((item, idx) => {
      const isLast = idx === items.length - 1;
      return (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && (
            <ChevronRight className="w-3 h-3 text-[#B0B7C3] shrink-0" aria-hidden="true" />
          )}
          {item.to && !isLast ? (
            <Link to={item.to} className="hover:text-[#0B1524] transition-colors whitespace-nowrap">
              {item.label}
            </Link>
          ) : (
            <span
              className={
                isLast ? 'text-[#0B1524] font-medium whitespace-nowrap' : 'whitespace-nowrap'
              }
            >
              {item.label}
            </span>
          )}
        </React.Fragment>
      );
    })}
  </nav>
);

// Clean, non-repetitive page header — breadcrumbs live in the top navigation bar inside /app
export const PageHeader: React.FC<{
  breadcrumbs?: BreadcrumbItem[];
  title: string;
  description?: string;
  actions?: React.ReactNode;
  showBreadcrumbs?: boolean;
}> = ({ breadcrumbs, title, description, actions, showBreadcrumbs = false }) => (
  <div className="space-y-1.5">
    {showBreadcrumbs && breadcrumbs && breadcrumbs.length > 0 && (
      <Breadcrumbs items={breadcrumbs} />
    )}
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-[21px] sm:text-[23px] font-bold tracking-[-0.028em] text-[#0B1524] leading-[1.2]">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-[#5B6675] mt-1 max-w-2xl leading-[1.45]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  </div>
);

export const AnimatedNumber: React.FC<{
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}> = ({ value, decimals = 0, prefix = '', suffix = '', duration = 520 }) => {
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
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1524]/38"
          />
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full ${maxWidth} bg-white rounded-[6px] border border-[#0B1524]/12 shadow-[0_18px_44px_-16px_rgba(11,21,36,0.22)] overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-[#0B1524]/8 bg-[#FBFBFA]">
              <div>
                <h3 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight">
                  {title}
                </h3>
                {subtitle && <p className="text-[12px] text-[#5B6675] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-[4px] text-[#5B6675] hover:text-[#0B1524] hover:bg-[#F1F1EE] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-4 max-h-[76vh] overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
}> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
    <div className="space-y-4">
      <p className="text-[13px] text-[#475569] leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="h-8 px-3.5 text-[12.5px] font-medium text-[#475569] hover:text-[#0B1524] hover:bg-[#F3F3F0] rounded-[4px] transition-colors"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`h-8 px-4 text-[12.5px] font-semibold text-white rounded-[4px] transition-colors ${
            tone === 'danger'
              ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
              : 'bg-[#0B1524] hover:bg-[#162336]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </Modal>
);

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
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1524]/30"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#0B1524]/10 shadow-[-12px_0_32px_-16px_rgba(11,21,36,0.16)] flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-[#0B1524]/8 bg-[#FBFBFA] shrink-0">
              <div className="min-w-0">
                <h3 className="font-display text-[15.5px] font-bold text-[#0B1524] tracking-tight truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[12px] text-[#5B6675] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-[4px] text-[#5B6675] hover:text-[#0B1524] hover:bg-[#F1F1EE] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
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
    className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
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
            ? 'text-[#3AB7A1]'
            : t.tone === 'warning'
            ? 'text-[#FBBF24]'
            : t.tone === 'error'
            ? 'text-[#F87171]'
            : 'text-[#93C5FD]';
        return (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-auto bg-[#0B1524] text-[#FBFBFA] rounded-[6px] px-3.5 py-2.5 shadow-[0_10px_24px_rgba(11,21,36,0.2)] border border-white/10 flex items-start gap-2.5"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-semibold leading-tight">{t.title}</p>
              {t.description && (
                <p className="text-[11.5px] text-[#CBD5E1] mt-0.5 leading-snug">{t.description}</p>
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
  icon?: React.FC<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon: Icon = Inbox, title, description, action }) => (
  <div className="py-12 px-6 text-center bg-white border border-[#0B1524]/8 rounded-[6px]">
    <Icon className="w-5 h-5 text-[#94A3B8] mx-auto mb-2.5" />
    <h4 className="font-display text-[14.5px] font-semibold text-[#0B1524]">{title}</h4>
    <p className="text-[12.5px] text-[#5B6675] mt-1 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  title?: string;
  description?: string;
  onRetry?: () => void;
}> = ({
  title = 'Unable to load this view',
  description = 'An unexpected error occurred while rendering this section. Retry or return to the dashboard.',
  onRetry,
}) => (
  <div className="py-12 px-6 text-center bg-white border border-[#B91C1C]/20 rounded-[6px]">
    <AlertCircle className="w-5 h-5 text-[#B91C1C] mx-auto mb-2.5" />
    <h4 className="font-display text-[14.5px] font-semibold text-[#0B1524]">{title}</h4>
    <p className="text-[12.5px] text-[#5B6675] mt-1 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {onRetry && (
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 h-8 px-3.5 text-[12.5px] font-semibold bg-[#0B1524] text-white rounded-[4px] hover:bg-[#162336] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    )}
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => (
  <div
    className="bg-white border border-[#0B1524]/8 rounded-[6px] overflow-hidden"
    aria-busy="true"
    aria-label="Loading records"
  >
    <div className="px-4 py-2.5 border-b border-[#0B1524]/8 bg-[#FBFBFA] flex gap-4">
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="skeleton-block h-3 flex-1" />
      ))}
    </div>
    <div className="divide-y divide-[#0B1524]/6">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="px-4 py-3 flex items-center gap-4">
          {Array.from({ length: cols }).map((_, c) => (
            <div
              key={c}
              className="skeleton-block h-3 flex-1"
              style={{ maxWidth: c === 0 ? '120px' : undefined, opacity: 1 - c * 0.06 }}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const SkeletonCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div
    className="bg-white border border-[#0B1524]/8 rounded-[6px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#0B1524]/8"
    aria-busy="true"
  >
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="p-4 space-y-2.5">
        <div className="skeleton-block h-2.5 w-20" />
        <div className="skeleton-block h-6 w-16" />
        <div className="skeleton-block h-2.5 w-28" />
      </div>
    ))}
  </div>
);

interface ChartTooltipPayloadItem {
  name?: string;
  value?: string | number;
  color?: string;
}

export const ChartTooltip: React.FC<{
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
  label?: string;
  unit?: string;
}> = ({ active, payload, label, unit = '' }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-[#0B1524] text-[#FBFBFA] border border-white/10 rounded-[6px] px-3 py-2 shadow-[0_8px_20px_rgba(11,21,36,0.2)] text-[11.5px]">
      {label && <p className="font-display font-semibold text-[#FBFBFA] mb-1">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
              <span
                className="w-1.5 h-1.5 rounded-[1px] shrink-0"
                style={{ backgroundColor: entry.color || '#3AB7A1' }}
              />
              {entry.name}
            </span>
            <span className="font-mono-num font-medium text-white">
              {entry.value}
              {unit ? ` ${unit}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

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
        className={`text-[12px] font-medium tracking-wide mb-2.5 ${
          light ? 'text-[#7DD3C4]' : 'text-[#0F6B5C]'
        }`}
      >
        {label}
      </p>
    )}
    <h2
      className={`font-display text-[clamp(1.75rem,3vw,2.45rem)] font-bold tracking-[-0.028em] leading-[1.12] [text-wrap:balance] ${
        light ? 'text-[#FBFBFA]' : 'text-[#0B1524]'
      }`}
    >
      {title}
    </h2>
    {description && (
      <p
        className={`mt-3.5 text-[15px] leading-[1.6] ${
          light ? 'text-[#CBD5E1]' : 'text-[#4B5563]'
        }`}
      >
        {description}
      </p>
    )}
  </div>
);
