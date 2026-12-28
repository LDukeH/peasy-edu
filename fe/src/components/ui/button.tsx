import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "default"
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "destructive-outline"
  | "danger"
  | "link"
  | "accent";

export type ButtonSize = "default" | "md" | "sm" | "lg" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const baseStyles =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] font-semibold transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1";

const disabledStyles =
  "disabled:pointer-events-none disabled:bg-[#eaf0f5] disabled:text-[#52677d] disabled:border-transparent disabled:opacity-70";

const loadingStyles: Record<ButtonVariant, string> = {
  default: "pointer-events-none opacity-85",
  primary: "pointer-events-none opacity-85",
  secondary:
    "pointer-events-none bg-[#f5f8fa] border-[#dce4eb] text-[#52677d]",
  outline: "pointer-events-none bg-[#f5f8fa] border-[#dce4eb] text-[#52677d]",
  ghost: "pointer-events-none opacity-75",
  destructive: "pointer-events-none opacity-85",
  "destructive-outline": "pointer-events-none opacity-80",
  danger: "pointer-events-none opacity-85",
  link: "pointer-events-none opacity-75",
  accent: "pointer-events-none opacity-85",
};

const variants: Record<ButtonVariant, string> = {
  default:
    "bg-[#116f7c] text-white hover:bg-[#0e5f6a] active:bg-[#0c535d] focus-visible:ring-[#116f7c]/45",
  /** @deprecated Prefer "default" or "primary" consistently */
  primary:
    "bg-[#116f7c] text-white hover:bg-[#0e5f6a] active:bg-[#0c535d] focus-visible:ring-[#116f7c]/45",
  secondary:
    "bg-white border border-[#dce4eb] text-[#33465c] hover:bg-[#f5f8fa] hover:border-[#bac7d6] active:bg-[#eaf0f5] focus-visible:border-[#116f7c] focus-visible:ring-[#116f7c]/35",
  /** @deprecated Alias of "secondary" */
  outline:
    "bg-white border border-[#dce4eb] text-[#33465c] hover:bg-[#f5f8fa] hover:border-[#bac7d6] active:bg-[#eaf0f5] focus-visible:border-[#116f7c] focus-visible:ring-[#116f7c]/35",
  ghost:
    "bg-transparent text-[#33465c] hover:bg-[#eaf0f5] active:bg-[#dce4eb] focus-visible:bg-[#eef8f9] focus-visible:text-[#116f7c] focus-visible:ring-[#116f7c]/35",
  destructive:
    "bg-[#c93b3b] text-white hover:bg-[#b33232] active:bg-[#9f2424] focus-visible:ring-[#c93b3b]/45",
  "destructive-outline":
    "bg-white border border-[#c93b3b] text-[#9f2424] hover:bg-[#fdeeee] active:bg-[#fbdada] focus-visible:bg-[#fdeeee] focus-visible:ring-[#c93b3b]/40",
  /** @deprecated Alias of "destructive" */
  danger:
    "bg-[#c93b3b] text-white hover:bg-[#b33232] active:bg-[#9f2424] focus-visible:ring-[#c93b3b]/45",
  link: "text-[#116f7c] underline-offset-4 hover:underline p-0 h-auto bg-transparent focus-visible:ring-[#116f7c]/35",
  accent:
    "bg-[#77c5cf] text-[#172b4d] hover:bg-[#66b8c3] active:bg-[#57aab5] focus-visible:ring-[#116f7c]/40",
};

const sizes: Record<ButtonSize, string> = {
  default: "h-10 px-4 text-sm leading-5",
  md: "h-10 px-4 text-sm leading-5",
  sm: "h-8 px-3 text-[13px] leading-[18px] gap-1.5",
  lg: "h-11 px-5 text-sm leading-5",
  icon: "h-10 w-10 p-0",
};

export function buttonClasses(
  variant: ButtonVariant = "default",
  disabled = false,
  size: ButtonSize = "default",
) {
  return cn(
    baseStyles,
    variants[variant],
    sizes[size],
    disabled &&
      "pointer-events-none bg-[#eaf0f5] text-[#52677d] border-transparent opacity-70",
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      type = "button",
      isLoading = false,
      children,
      disabled,
      ...props
    },
    ref,
  ) => {
    const isTrulyDisabled = Boolean(disabled) && !isLoading;

    return (
      <button
        ref={ref}
        type={type}
        aria-busy={isLoading || undefined}
        disabled={Boolean(disabled) || isLoading}
        className={cn(
          baseStyles,
          variants[variant],
          sizes[size],
          isLoading ? loadingStyles[variant] : disabledStyles,
          isTrulyDisabled &&
            "pointer-events-none bg-[#eaf0f5] text-[#52677d] border-transparent opacity-70",
          className,
        )}
        {...props}
      >
        {isLoading && (
          <Loader2
            aria-hidden="true"
            className={cn(
              "shrink-0 animate-spin text-current",
              size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
            )}
          />
        )}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
