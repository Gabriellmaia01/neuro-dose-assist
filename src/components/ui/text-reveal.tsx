import {
  useRef,
  type ComponentPropsWithoutRef,
  type FC,
  type ReactNode,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

import { cn } from "@/lib/utils";

export interface TextRevealProps extends ComponentPropsWithoutRef<"div"> {
  children: string;
  /**
   * - "scroll": comportamento clássico sticky (200vh) controlado pelo scroll da página.
   * - "hero": primeiras palavras já nítidas + restante em cinza translúcido que acende no scroll.
   */
  mode?: "scroll" | "hero";
  /** Quantidade de palavras iniciais já 100% visíveis no topo (mode="hero"). Padrão: 2 ("Decisão clínica"). */
  initialRevealedWords?: number;
  /** Distância de scroll em px para revelar totalmente as palavras restantes (mode="hero"). */
  scrollDistancePx?: number;
}

export const TextReveal: FC<TextRevealProps> = ({
  children,
  className,
  mode = "scroll",
  initialRevealedWords = 2,
  scrollDistancePx = 220,
  ...rest
}) => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll({
    target: mode === "scroll" ? sectionRef : undefined,
  });

  if (typeof children !== "string") {
    throw new Error("TextReveal: children must be a string");
  }

  const words = children.trim().split(/\s+/);

  if (mode === "hero") {
    const lockedCount = Math.min(Math.max(0, initialRevealedWords), words.length);
    const remainingCount = Math.max(1, words.length - lockedCount);

    return (
      <span
        className={cn("inline-flex flex-wrap gap-x-[0.26em] gap-y-[0.04em]", className)}
        aria-label={children}
      >
        {words.map((word, i) => {
          const isInitiallyRevealed = i < lockedCount;
          const remainingIndex = i - lockedCount;
          const step = scrollDistancePx / remainingCount;
          const startPx = Math.max(0, remainingIndex * step);
          const endPx = startPx + step;

          return (
            <HeroScrollWord
              key={`${word}-${i}`}
              scrollY={scrollY}
              range={[startPx, endPx]}
              initiallyRevealed={isInitiallyRevealed}
              reducedMotion={Boolean(prefersReducedMotion)}
            >
              {word}
            </HeroScrollWord>
          );
        })}
      </span>
    );
  }

  return (
    <div
      ref={sectionRef}
      className={cn("relative z-0 h-[200vh]", className)}
      {...rest}
    >
      <div className="sticky top-0 mx-auto flex h-[50%] max-w-4xl items-center bg-transparent px-4 py-20">
        <span className="flex flex-wrap p-5 text-2xl font-bold text-black/20 md:p-8 md:text-3xl lg:p-10 lg:text-4xl xl:text-5xl dark:text-white/20">
          {words.map((word, i) => {
            const start = i / words.length;
            const end = start + 1 / words.length;
            return (
              <ScrollWord
                key={`${word}-${i}`}
                progress={scrollYProgress}
                range={[start, end]}
                reducedMotion={Boolean(prefersReducedMotion)}
              >
                {word}
              </ScrollWord>
            );
          })}
        </span>
      </div>
    </div>
  );
};

interface ScrollWordProps {
  children: ReactNode;
  progress: MotionValue<number>;
  range: [number, number];
  reducedMotion: boolean;
}

const ScrollWord: FC<ScrollWordProps> = ({
  children,
  progress,
  range,
  reducedMotion,
}) => {
  const opacity = useTransform(progress, range, [0, 1]);
  return (
    <span className="relative mx-1 lg:mx-1.5">
      <span aria-hidden="true" className="absolute inset-0 opacity-30 select-none">
        {children}
      </span>
      <motion.span
        style={{ opacity: reducedMotion ? 1 : opacity }}
        className="relative text-black dark:text-white"
      >
        {children}
      </motion.span>
    </span>
  );
};

interface HeroScrollWordProps {
  children: ReactNode;
  scrollY: MotionValue<number>;
  range: [number, number];
  initiallyRevealed: boolean;
  reducedMotion: boolean;
}

const HeroScrollWord: FC<HeroScrollWordProps> = ({
  children,
  scrollY,
  range,
  initiallyRevealed,
  reducedMotion,
}) => {
  const scrollOpacity = useTransform(scrollY, range, [0, 1]);
  const resolvedOpacity = reducedMotion || initiallyRevealed ? 1 : scrollOpacity;

  return (
    <span className="relative inline-block">
      {/* Camada cinza translúcida sempre legível sobre o fundo preto do hero */}
      <span
        aria-hidden="true"
        className="text-current opacity-[0.28] select-none"
      >
        {children}
      </span>
      <motion.span
        aria-hidden="true"
        style={{ opacity: resolvedOpacity }}
        className="absolute inset-0 text-current"
      >
        {children}
      </motion.span>
    </span>
  );
};
