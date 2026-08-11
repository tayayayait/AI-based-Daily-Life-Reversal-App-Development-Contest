import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { AlertTriangle, CalendarOff, CheckCircle2, Clock, Info, X } from "lucide-react";
import type { ExpiryState } from "@/lib/types";

/* 상세서 7.2 버튼 */
type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg" | "sm";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-strong active:scale-[0.98] shadow-[var(--shadow-1)]",
  secondary: "bg-surface text-foreground border border-border hover:bg-muted active:scale-[0.98]",
  ghost: "text-primary-strong hover:bg-primary-softer",
  danger: "bg-danger text-primary-foreground hover:brightness-95",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-[14px] font-semibold rounded-[var(--radius-sm)]",
  md: "h-11 px-4 text-[16px] font-semibold rounded-[var(--radius-md)]",
  lg: "h-13 px-5 text-[16px] font-semibold rounded-[var(--radius-md)]",
};

export function Btn({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-200 ease-out disabled:pointer-events-none disabled:opacity-45",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function IconBtn({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      className={cn(
        "tap-target inline-flex items-center justify-center rounded-[var(--radius-md)] text-foreground transition-colors duration-100 hover:bg-muted",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* 상세서 7.5 칩과 배지 */
export function Chip({
  active,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1 rounded-[var(--radius-pill)] border px-3 text-[14px] font-semibold transition-colors duration-200",
        active
          ? "border-primary bg-primary-softer text-primary-strong"
          : "border-border bg-surface text-muted-foreground hover:bg-muted",
      )}
      {...props}
    >
      {children}
    </button>
  );
}

type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const tones: Record<Tone, string> = {
  success: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-danger-bg text-danger",
  info: "bg-info-bg text-info",
  neutral: "bg-muted text-muted-foreground",
};

export function Badge({
  tone = "neutral",
  icon,
  children,
  className,
}: {
  tone?: Tone | undefined;
  icon?: ReactNode | undefined;
  children: ReactNode;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "text-micro inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2 py-1",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** 상세서 8.4 — 색만으로 구분하지 않고 아이콘과 텍스트를 함께 사용한다. */
export function ExpiryBadge({ state, text }: { state: ExpiryState; text?: string }) {
  const map: Record<ExpiryState, { tone: Tone; icon: ReactNode }> = {
    지남: { tone: "danger", icon: <AlertTriangle size={12} aria-hidden /> },
    오늘까지: { tone: "warning", icon: <Clock size={12} aria-hidden /> },
    임박: { tone: "warning", icon: <Clock size={12} aria-hidden /> },
    여유: { tone: "success", icon: <CheckCircle2 size={12} aria-hidden /> },
    "날짜 없음": { tone: "neutral", icon: <CalendarOff size={12} aria-hidden /> },
  };
  const conf = map[state];
  return (
    <Badge tone={conf.tone} icon={conf.icon}>
      {text ?? state}
    </Badge>
  );
}

export function Card({
  as: As = "div",
  className,
  children,
}: {
  as?: ("div" | "li" | "section" | "article") | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  return <As className={cn("surface-card p-4", className)}>{children}</As>;
}

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode | undefined;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2>{children}</h2>
      {action}
    </div>
  );
}

/* 상세서 7.3 입력 필드 */
export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-label text-foreground">
        {label}
        {required && (
          <span className="text-danger" aria-hidden>
            {" "}
            *
          </span>
        )}
        {required && <span className="sr-only">필수</span>}
      </span>
      <span className="mt-1 block">{children}</span>
      {hint && !error && <span className="text-caption text-muted-foreground mt-1 block">{hint}</span>}
      {error && (
        <span className="text-caption text-danger mt-1 flex items-center gap-1">
          <AlertTriangle size={13} aria-hidden />
          {error}
        </span>
      )}
    </label>
  );
}

export const inputClass =
  "h-11 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-[16px] text-foreground placeholder:text-placeholder";

export const selectClass = inputClass;

/* 상세서 7.10 모달과 바텀시트 */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode | undefined;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(23,34,27,0.45)] p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-surface max-h-[90vh] w-full overflow-y-auto rounded-t-[var(--radius-xl)] shadow-[var(--shadow-3)] sm:max-w-lg sm:rounded-[var(--radius-lg)]"
      >
        <div className="border-border bg-surface sticky top-0 flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-[20px]">{title}</h2>
          <IconBtn label="닫기" onClick={onClose}>
            <X size={20} aria-hidden />
          </IconBtn>
        </div>
        <div className="p-4">{children}</div>
        {footer && (
          <div className="border-border bg-surface sticky bottom-0 flex flex-wrap justify-end gap-2 border-t px-4 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* 상세서 7.12 배너 */
export function Banner({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: Tone | undefined;
  title: string;
  children?: ReactNode | undefined;
  action?: ReactNode | undefined;
}) {
  const icons: Record<Tone, ReactNode> = {
    info: <Info size={20} aria-hidden />,
    success: <CheckCircle2 size={20} aria-hidden />,
    warning: <AlertTriangle size={20} aria-hidden />,
    danger: <AlertTriangle size={20} aria-hidden />,
    neutral: <Info size={20} aria-hidden />,
  };
  return (
    <div
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-[var(--radius-md)] px-4 py-3",
        tones[tone],
      )}
    >
      <span className="mt-[2px] shrink-0">{icons[tone]}</span>
      <div className="min-w-40 flex-1">
        <p className="text-label">{title}</p>
        {children && <p className="text-caption mt-1">{children}</p>}
      </div>
      {action}
    </div>
  );
}

/* 상세서 7.13 빈 상태 */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string | undefined;
  action?: ReactNode | undefined;
}) {
  return (
    <div className="surface-card flex flex-col items-center px-6 py-10 text-center">
      <span className="text-primary-strong mb-3">{icon}</span>
      <h3>{title}</h3>
      {description && <p className="text-muted-foreground mt-2 max-w-sm text-[15px]">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number | string; tone?: Tone | undefined }) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-md)] px-3 py-2 text-center",
        tone ? tones[tone] : "bg-muted text-foreground",
      )}
    >
      <p className="tnum text-[22px] font-bold">{value}</p>
      <p className="text-caption">{label}</p>
    </div>
  );
}

export function AiLabel({ children = "AI 추천" }: { children?: ReactNode }) {
  return (
    <span className="text-micro text-info bg-info-bg inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2 py-1">
      {children}
    </span>
  );
}
