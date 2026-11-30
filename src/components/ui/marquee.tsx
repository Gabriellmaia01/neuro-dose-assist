import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface MarqueeProps extends ComponentPropsWithoutRef<"div"> {
  className?: string;
  reverse?: boolean;
  pauseOnHover?: boolean;
  children: ReactNode;
  vertical?: boolean;
  repeat?: number;
}

/**
 * Marquee — Faixa infinita animada em GPU (transform), com direção reversa,
 * pausa no hover/foco e respeito integral a prefers-reduced-motion.
 */
export function Marquee({
  className,
  reverse = false,
  pauseOnHover = false,
  children,
  vertical = false,
  repeat = 4,
  ...props
}: MarqueeProps) {
  return (
    <div
      {...props}
      className={cn(
        "sx-marquee",
        vertical ? "flex-col" : "flex-row",
        pauseOnHover && "sx-marquee-pause",
        className
      )}
    >
      {Array.from({ length: repeat }).map((_, index) => (
        <div
          key={index}
          aria-hidden={index > 0 || undefined}
          className={cn(
            "sx-marquee-track",
            vertical ? "sx-marquee-vertical flex-col" : "flex-row",
            reverse && "sx-marquee-reverse"
          )}
        >
          {children}
        </div>
      ))}
    </div>
  );
}
