import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { Liquid } from "liquid-gooey";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Correção de escala 1/k do exemplo de referência:
 * liquid-gooey mede itens em screen px via getBoundingClientRect; dividir pela
 * escala efetiva do ancestral garante que o silhouette acompanhe exatamente o puxador.
 */
function useGooScale() {
  const box = useRef<HTMLDivElement | null>(null);
  const [k, setK] = useState(1);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;

    const read = () => {
      const r = el.getBoundingClientRect();
      const next = r.width / (el.offsetWidth || r.width) || 1;
      setK((was) => (Math.abs(was - next) < 0.001 ? was : next));
    };

    read();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(read);
      ro.observe(el);
    }

    // Releitura única após o slide-in da gaveta lateral (500ms) sem polling contínuo
    const settleTimer = window.setTimeout(read, 520);
    return () => {
      ro?.disconnect();
      window.clearTimeout(settleTimer);
    };
  }, []);

  return { box, k };
}

export interface SlideToCreateButtonProps {
  /** Rótulo exibido ao longo do trilho em repouso */
  label?: string;
  /** Rótulo exibido quando o cadastro termina com sucesso */
  successLabel?: string;
  /** Estado de envio em andamento */
  loading?: boolean;
  /** Estado de conta criada com sucesso (dispara a animação celebratória) */
  created?: boolean;
  /** Desabilita o arrasto */
  disabled?: boolean;
  /** Deformação elástica durante o movimento (0..100), padrão 36 */
  stretch?: number;
  /** Velocidade de recuperação elástica (0..100), padrão 50 */
  give?: number;
  /** Intensidade de aperto ao segurar (0..100), padrão 50 */
  grip?: number;
  /** Diâmetro do puxador líquido em px, padrão 44 */
  knobSize?: number;
  /**
   * Callback chamado quando o usuário desliza até o fim da trilha (ou confirma via teclado).
   * Se retornar false (ex.: formulário inválido), o puxador retorna com mola ao início.
   */
  onConfirm: () => boolean | void;
  className?: string;
}

const SWELL = 0.06;
const TRACK_PAD = 8;
const TRIGGER_RATIO = 0.76;

/**
 * SlideToCreateButton — Botão deslizável para a direita com puxador líquido
 * (framer-motion + liquid-gooey) que deforma com velocidade, aperta ao segurar
 * (swell no hover, pinch no press, mola ao soltar) e dispara a animação de
 * "Conta criada" ao confirmar o cadastro.
 */
export function SlideToCreateButton({
  label = "Deslize para criar conta",
  successLabel = "Conta criada",
  loading = false,
  created = false,
  disabled = false,
  stretch = 36,
  give = 50,
  grip = 50,
  knobSize = 44,
  onConfirm,
  className,
}: SlideToCreateButtonProps) {
  const g = Math.min(1, Math.max(0, grip / 100));
  const { box, k } = useGooScale();
  const [maxDrag, setMaxDrag] = useState(240);
  const [dragging, setDragging] = useState(false);
  const armedRef = useRef(false);
  const triggeredRef = useRef(false);

  const x = useMotionValue(0);
  const safeMax = Math.max(1, maxDrag);
  const fillScale = useTransform(x, [0, safeMax], [0, 1]);
  const promptOpacity = useTransform(x, [0, safeMax * 0.55], [1, 0]);
  const readyOpacity = useTransform(x, [safeMax * 0.45, safeMax * 0.9], [0, 1]);

  // Mede a largura disponível do trilho para limitar o arrasto exato da bolinha
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;

    const measure = () => {
      const width = el.clientWidth || el.getBoundingClientRect().width;
      if (width > 0) {
        setMaxDrag(Math.max(0, width - knobSize - TRACK_PAD * 2));
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [box, knobSize]);

  // Mantém a posição do puxador sincronizada com loading / created / reset em erro
  useEffect(() => {
    if (created || loading) {
      animate(x, maxDrag, {
        type: "spring",
        stiffness: 420,
        damping: 26,
        mass: 0.7,
      });
      return;
    }

    triggeredRef.current = false;
    animate(x, 0, {
      type: "spring",
      stiffness: 460,
      damping: 24,
      mass: 0.65,
    });
  }, [created, loading, maxDrag, x]);

  const grab = useCallback(() => {
    if (armedRef.current || disabled || loading || created) return;
    armedRef.current = true;
    setDragging(true);
  }, [created, disabled, loading]);

  const snapBack = useCallback(() => {
    animate(x, 0, {
      type: "spring",
      stiffness: 500,
      damping: 22,
      mass: 0.6,
    });
  }, [x]);

  const triggerConfirm = useCallback(() => {
    if (disabled || loading || created || triggeredRef.current) return;
    triggeredRef.current = true;

    const accepted = onConfirm();
    if (accepted === false) {
      triggeredRef.current = false;
      snapBack();
      return;
    }

    animate(x, maxDrag, {
      type: "spring",
      stiffness: 440,
      damping: 26,
      mass: 0.65,
    });
  }, [created, disabled, loading, maxDrag, onConfirm, snapBack, x]);

  const drop = useCallback(() => {
    if (!armedRef.current) return;
    armedRef.current = false;
    setDragging(false);

    if (disabled || loading || created) return;

    const currentX = x.get();
    if (maxDrag > 0 && currentX >= maxDrag * TRIGGER_RATIO) {
      triggerConfirm();
    } else {
      snapBack();
    }
  }, [created, disabled, loading, maxDrag, snapBack, triggerConfirm, x]);

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || loading || created) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      triggerConfirm();
    }
  };

  const interativo = !disabled && !loading && !created;
  const estado = created ? "created" : loading ? "loading" : dragging ? "dragging" : "idle";

  return (
    <div
      ref={box}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={created ? successLabel : loading ? "Criando conta" : "Criar conta profissional"}
      aria-disabled={disabled || loading || undefined}
      aria-busy={loading || undefined}
      data-state={estado}
      onKeyDown={handleKeyDown}
      style={{ "--k": k } as CSSProperties}
      className={cn("rim-slide-track", className)}
    >
      {/* Faixa de preenchimento que acompanha o arrasto em GPU */}
      <motion.div
        aria-hidden="true"
        className="rim-slide-fill"
        style={{ scaleX: created ? 1 : fillScale }}
      />

      {/* Onda celebratória ao concluir a criação da conta */}
      <AnimatePresence>
        {created && (
          <motion.span
            aria-hidden="true"
            className="rim-slide-burst"
            initial={{ scale: 0.35, opacity: 0.7 }}
            animate={{ scale: 2.2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </AnimatePresence>

      {/* Rótulos de orientação e estado centralizados */}
      <div className="rim-slide-labels" aria-live="polite">
        <AnimatePresence initial={false}>
          {created ? (
            <motion.span
              key="created"
              className="rim-slide-label rim-slide-label--success"
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 24 }}
            >
              <svg
                className="rim-slide-check-svg"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M4.5 10.5L8.2 14.2L15.5 6.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.36, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <span>{successLabel}</span>
            </motion.span>
          ) : loading ? (
            <motion.span
              key="loading"
              className="rim-slide-label rim-slide-label--loading"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
            >
              <span className="login-spinner" aria-hidden="true" />
              <span>Criando conta</span>
            </motion.span>
          ) : (
            <span key="idle" className="rim-slide-label-stack">
              <motion.span
                className="rim-slide-label rim-slide-label--idle"
                style={{ opacity: promptOpacity }}
              >
                {label}
              </motion.span>
              <motion.span
                aria-hidden="true"
                className="rim-slide-label rim-slide-label--ready"
                style={{ opacity: readyOpacity }}
              >
                Solte para confirmar
              </motion.span>
            </span>
          )}
        </AnimatePresence>
      </div>

      {/* Camada líquida com puxador em flow (obedecendo às regras do liquid-gooey) */}
      <Liquid
        className="rim-slide-goo"
        blur={4.5}
        contrast={16}
        fill={created ? "var(--color-success)" : "var(--color-accent)"}
        filterPadding={48}
      >
        <Liquid.Item
          effect="move"
          move={{
            springiness: give / 100,
            stretch: stretch / 100,
            wobble: 0.35,
            trail: created ? 0 : 0.24,
          }}
        >
          <motion.span
            className="rim-slide-ball"
            style={{ width: knobSize, height: knobSize, x }}
            drag={interativo ? "x" : false}
            dragConstraints={{ left: 0, right: maxDrag }}
            dragElastic={0.08}
            dragMomentum={false}
            whileHover={
              interativo
                ? { scaleX: 1 + SWELL * g, scaleY: 1 + SWELL * g }
                : undefined
            }
            whileTap={
              interativo
                ? { scaleX: 1 - 0.16 * g, scaleY: 1 + 0.08 * g }
                : undefined
            }
            transition={{ type: "spring", stiffness: 500, damping: 18, mass: 0.6 }}
            onPointerDown={grab}
            onDragStart={grab}
            onPointerUp={drop}
            onPointerCancel={drop}
            onDragEnd={drop}
          >
            {created ? (
              <svg
                className="rim-slide-knob-icon"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <motion.path
                  d="M4.5 10.5L8.2 14.2L15.5 6.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
            ) : (
              <ArrowRight
                className="rim-slide-knob-icon"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
          </motion.span>
        </Liquid.Item>
      </Liquid>
    </div>
  );
}

export default SlideToCreateButton;
