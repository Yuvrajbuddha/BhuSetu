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
import { useTheme } from '../../context/ThemeContext';

const DARK_TEXT_COLOR_MAP: Record<string, string> = {
  '#0B1524': '#E2E8F0',
  '#0F6B5C': '#4CC4AE',
  '#0B5448': '#5CD0BA',
  '#15803D': '#4ADE80',
  '#16A34A': '#4ADE80',
  '#B45309': '#FBBF24',
  '#92400E': '#FCD34D',
  '#D97706': '#FBBF24',
  '#B91C1C': '#F87171',
  '#991B1B': '#FCA5A5',
  '#DC2626': '#F87171',
  '#6D28D9': '#A78BFA',
  '#5B21B6': '#C4B5FD',
  '#2563EB': '#60A5FA',
  '#1D4ED8': '#93C5FD',
  '#475569': '#94A3B8',
  '#64748B': '#94A3B8',
  '#526071': '#94A3B8',
  '#5F6875': '#94A3B8',
};

export const BrandMark: React.FC<{ dark?: boolean; compact?: boolean; iconOnly?: boolean }> = ({
  dark = false,
  compact = false,
  iconOnly = false,
}) => {
  const { isDark } = useTheme();
  const lightInk = dark || isDark;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0">
      <svg
        width={compact ? 20 : 22}
        height={compact ? 20 : 22}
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
          rx="4"
          fill={lightInk ? '#1D2F45' : '#0B1524'}
          stroke={lightInk ? 'rgba(226,232,240,0.18)' : 'none'}
          strokeWidth={lightInk ? '1' : '0'}
        />
        <path
          d="M6.5 14.5L10.5 9L14 12.5L17.5 7.5"
          stroke={lightInk ? '#4CC4AE' : '#3AB7A1'}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.5 17H17.5"
          stroke="#FBFBFA"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
      </svg>
      {!iconOnly && (
        <span
          className={`font-display font-semibold tracking-[-0.02em] ${compact ? 'text-[15.5px]' : 'text-[16.5px]'} ${
            lightInk ? 'text-[#EDF1F5]' : 'text-[#0B1524]'
          }`}
        >
          BhuSetu
        </span>
      )}
    </span>
  );
};

export const StatusText: React.FC<{
  label: string;
  color: string;
  className?: string;
}> = ({ label, color, className = '' }) => {
  const { isDark } = useTheme();
  const resolved = isDark
    ? DARK_TEXT_COLOR_MAP[color.toUpperCase()] ?? DARK_TEXT_COLOR_MAP[color] ?? color
    : color;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap ${className}`}>
      <span
        className="w-1.5 h-1.5 rounded-[1px] shrink-0"
        style={{ backgroundColor: resolved }}
        aria-hidden="true"
      />
      <span style={{ color: resolved }}>{label}</span>
    </span>
  );
};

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
    className={`flex items-center flex-wrap gap-1 text-[12px] text-[#5F6875] dark:text-[#8F9CAE] ${className}`}
  >
    {items.map((item, idx) => {
      const isLast = idx === items.length - 1;
      return (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && (
            <ChevronRight className="w-3 h-3 text-[#A3ABB5] shrink-0" aria-hidden="true" />
          )}
          {item.to && !isLast ? (
            <Link to={item.to} className="hover:text-[#0B1524] dark:hover:text-[#EDF1F5] transition-colors whitespace-nowrap">
              {item.label}
            </Link>
          ) : (
            <span
              className={
                isLast ? 'text-[#0B1524] dark:text-[#EDF1F5] font-medium whitespace-nowrap' : 'whitespace-nowrap'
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
        <h1 className="font-display text-[21px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#0B1524] dark:text-[#EDF1F5] leading-[1.25]">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-[#5F6875] dark:text-[#8F9CAE] mt-1 max-w-2xl leading-[1.5]">{description}</p>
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
            className={`relative z-10 w-full ${maxWidth} bg-white dark:bg-[#111A26] rounded-[6px] border border-[#0B1524]/12 dark:border-slate-200/14 shadow-[0_12px_32px_-12px_rgba(11,21,36,0.16)] overflow-hidden`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E]">
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-[-0.015em]">
                  {title}
                </h3>
                {subtitle && <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 leading-snug">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-1.5 rounded-[4px] text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] transition-colors shrink-0"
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
      <p className="text-[13px] text-[#3A4352] dark:text-[#B9C5D4] leading-[1.55]">{description}</p>
      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="h-8 px-3.5 text-[12.5px] font-medium text-[#3A4352] dark:text-[#B9C5D4] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`h-8 px-4 text-[12.5px] font-medium text-white rounded-[4px] transition-colors ${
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
            className="relative z-10 w-full max-w-xl bg-white dark:bg-[#111A26] h-full border-l border-[#0B1524]/9 dark:border-slate-200/10 shadow-[-8px_0_24px_-14px_rgba(11,21,36,0.14)] flex flex-col"
          >
            <div className="flex items-start justify-between gap-4 px-5 py-3.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] shrink-0">
              <div className="min-w-0">
                <h3 className="font-display text-[15px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] tracking-[-0.015em] truncate">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[12px] text-[#5F6875] dark:text-[#8F9CAE] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="p-1.5 rounded-[4px] text-[#5F6875] dark:text-[#8F9CAE] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] transition-colors shrink-0"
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
            className="pointer-events-auto bg-[#0B1524] text-[#FBFBFA] rounded-[6px] px-3.5 py-2.5 shadow-[0_8px_20px_-8px_rgba(11,21,36,0.22)] border border-white/10 flex items-start gap-2.5"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-medium leading-tight">{t.title}</p>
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
  <div className="py-10 px-6 text-center bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px]">
    <Icon className="w-5 h-5 text-[#939BA6] mx-auto mb-2.5" />
    <h4 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{title}</h4>
    <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-1 max-w-md mx-auto leading-[1.5]">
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
  <div className="py-10 px-6 text-center bg-white dark:bg-[#111A26] border border-[#B91C1C]/20 rounded-[6px]">
    <AlertCircle className="w-5 h-5 text-[#B91C1C] dark:text-[#F87171] mx-auto mb-2.5" />
    <h4 className="font-display text-[14px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">{title}</h4>
    <p className="text-[12.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-1 max-w-md mx-auto leading-[1.5]">
      {description}
    </p>
    {onRetry && (
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onRetry}
          className="ds-btn ds-btn-primary"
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
    className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] overflow-hidden"
    aria-busy="true"
    aria-label="Loading records"
  >
    <div className="px-4 py-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] flex gap-4">
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="skeleton-block h-3 flex-1" />
      ))}
    </div>
    <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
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
    className="bg-white dark:bg-[#111A26] border border-[#0B1524]/8 dark:border-slate-200/9 rounded-[6px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#0B1524]/8 dark:divide-slate-200/9"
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
    <div className="bg-[#0B1524] text-[#FBFBFA] border border-white/10 rounded-[6px] px-3 py-2 shadow-[0_6px_16px_-6px_rgba(11,21,36,0.22)] text-[11.5px]">
      {label && <p className="font-display font-medium text-[#FBFBFA] mb-1">{label}</p>}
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
        className={`text-[12px] font-medium tracking-wide mb-2 ${
          light ? 'text-[#7DD3C4]' : 'text-[#0F6B5C] dark:text-[#4CC4AE]'
        }`}
      >
        {label}
      </p>
    )}
    <h2
      className={`font-display text-[clamp(1.65rem,2.75vw,2.25rem)] font-semibold tracking-[-0.024em] leading-[1.16] [text-wrap:balance] ${
        light ? 'text-[#FBFBFA]' : 'text-[#0B1524] dark:text-[#EDF1F5]'
      }`}
    >
      {title}
    </h2>
    {description && (
      <p
        className={`mt-3 text-[14.5px] leading-[1.6] ${
          light ? 'text-[#CBD5E1]' : 'text-[#4B5563] dark:text-[#9DA9B9]'
        }`}
      >
        {description}
      </p>
    )}
  </div>
);

/* Standardized BhuSetu Design System Controls */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => {
  const variantClass =
    variant === 'primary'
      ? 'ds-btn-primary'
      : variant === 'accent'
      ? 'ds-btn-accent'
      : variant === 'ghost'
      ? 'ds-btn-ghost'
      : variant === 'danger'
      ? 'ds-btn-danger'
      : 'ds-btn-secondary';

  const sizeClass =
    size === 'sm'
      ? 'h-7 px-2.5 text-[12px]'
      : size === 'lg'
      ? 'h-10 px-4 text-[13.5px]'
      : 'h-8 px-3.5 text-[12.5px]';

  return <button type={type} className={`ds-btn ${variantClass} ${sizeClass} ${className}`} {...props} />;
};

export const Field: React.FC<{
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ label, htmlFor, hint, error, children, className = '' }) => (
  <div className={className}>
    <label htmlFor={htmlFor} className="ds-label">
      {label}
    </label>
    {children}
    {error ? (
      <p className="text-[11.5px] text-[#B91C1C] dark:text-[#F87171] mt-1">{error}</p>
    ) : hint ? (
      <p className="text-[11.5px] text-[#727B88] mt-1">{hint}</p>
    ) : null}
  </div>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => <input className={`ds-input ${className}`} {...props} />;

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = ({
  className = '',
  ...props
}) => <select className={`ds-select ${className}`} {...props} />;

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className = '',
  ...props
}) => <textarea className={`ds-textarea ${className}`} {...props} />;

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  padded?: boolean;
}> = ({ children, className = '', padded = false }) => (
  <div className={`ds-card ${padded ? 'p-5' : ''} ${className}`}>{children}</div>
);
