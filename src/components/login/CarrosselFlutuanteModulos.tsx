import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ArrowLeft, ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModuloClinicoItem {
  indice: string;
  icon: LucideIcon;
  dominio: string;
  titulo: string;
  descricao: string;
  escopo: string;
}

export interface CarrosselFlutuanteModulosProps {
  modulos: readonly ModuloClinicoItem[];
  /** Profundidade da redução dos cards de trás (0..150) */
  depth?: number;
  /** Amplitude da flutuação em repouso (0..100) */
  float?: number;
  /** Intensidade do afundamento tátil sob o ponteiro (0..100) */
  sink?: number;
  /** Velocidade de acomodação após o arrasto (0..100) */
  settle?: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const out = (t: number) => 1 - (1 - t) ** 4;

/* ── mola calibrada por razão de amortecimento (lab/spring) ── */
const springOf = (tune: number) => ({
  k: 0.08 + (tune / 100) * 0.16,
  d: 0.62 + (tune / 100) * 0.2,
});

function useSpring(target: number, tune = 50, instant = false) {
  const [at, setAt] = useState(target);
  const cur = useRef(target);
  const vel = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (instant) {
      cur.current = target;
      vel.current = 0;
      setAt(target);
      return;
    }

    const { k, d } = springOf(tune);
    let prev = 0;

    const tick = (t: number) => {
      const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1;
      prev = t;
      vel.current += (target - cur.current) * k * dt;
      vel.current *= Math.pow(d, dt);
      cur.current += vel.current * dt;

      if (Math.abs(target - cur.current) < 0.02 && Math.abs(vel.current) < 0.02) {
        cur.current = target;
        vel.current = 0;
        setAt(target);
        raf.current = 0;
        return;
      }

      setAt(cur.current);
      raf.current = requestAnimationFrame(tick);
    };

    raf.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [target, tune, instant]);

  return at;
}

const stillness = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const rate = (speed: number) => 1.6 - (speed / 100) * 1.2;

const DEPTH_DEFAULT = 100;
const DEPTH_MAX = 150;
const FLOAT_DEFAULT = 24;
const SINK_DEFAULT = 50;
const SETTLE_DEFAULT = 52;
const LEAN = 54;
const PULL = 148;
const TOSS = 150;
const MOST = 2;
const BASE_MS = 620;

/* Ângulos orgânicos individuais (sem padrão alternado) para os 8 módulos */
const ANGLE = [-3.4, 2.4, -1.6, 3.1, -2.5, 1.9, -3.1, 2.2];

/* Períodos assíncronos para que nenhum par flutue junto */
const PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1, 5.5, 6.9];

type Spot = { x: number; y: number; s: number; z: number; f: number };

const spotOf = (
  i: number,
  turn: number,
  total: number,
  orbit: number,
  depth: number
): Spot => {
  const th = (i - turn) * ((Math.PI * 2) / total);
  const f = (Math.cos(th) + 1) / 2;
  return {
    x: Math.sin(th) * orbit,
    y: -(1 - f) * LEAN,
    s: mix(1 - clamp(depth, 0, DEPTH_MAX) / 200, 1, f),
    z: Math.round(f * 100),
    f,
  };
};

const write = (el: HTMLElement, sp: Spot, angle: number) => {
  el.style.transform = `translate(-50%, -50%) translate(${sp.x.toFixed(2)}px, ${sp.y.toFixed(2)}px) rotate(${angle}deg) scale(${sp.s.toFixed(4)})`;
  el.style.zIndex = String(sp.z);
  el.dataset.front = sp.f > 0.92 ? "true" : "false";
};

function moduloIndex(n: number, total: number): number {
  return ((n % total) + total) % total;
}

/**
 * CarrosselFlutuanteModulos — Anel infinito de cards flutuantes para os 8 módulos clínicos:
 * - arraste contínuo sem bordas nem rubber-band (sem módulo em `turn`)
 * - três camadas aninhadas (slot orbital -> flutuação -> tilt tátil em mola)
 * - navegação por ponteiro, clique em cards laterais, teclado e botões Anterior / Próximo
 */
export function CarrosselFlutuanteModulos({
  modulos,
  depth = DEPTH_DEFAULT,
  float = FLOAT_DEFAULT,
  sink = SINK_DEFAULT,
  settle = SETTLE_DEFAULT,
}: CarrosselFlutuanteModulosProps) {
  const total = modulos.length;
  const still = stillness();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const turn = useRef(0);
  const raf = useRef(0);
  const drag = useRef<{
    x0: number;
    t0: number;
    last: number;
    t: number;
    vx: number;
    moved: boolean;
  } | null>(null);

  const [held, setHeld] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const [orbit, setOrbit] = useState(320);

  // Ajusta o raio da órbita à largura real do container (responsivo de 320px a 1280px)
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth || el.getBoundingClientRect().width;
      if (w > 0) {
        const nextOrbit = clamp(Math.round(w * 0.34), 128, 390);
        setOrbit(nextOrbit);
      }
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paint = useCallback(() => {
    slots.current.forEach((el, i) => {
      if (!el) return;
      write(el, spotOf(i, turn.current, total, orbit, depth), ANGLE[i % ANGLE.length]);
    });
  }, [total, orbit, depth]);

  useLayoutEffect(paint, [paint]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const glide = useCallback(
    (to: number) => {
      cancelAnimationFrame(raf.current);
      const from = turn.current;
      setAtivo(moduloIndex(Math.round(to), total));

      if (still || from === to) {
        turn.current = to;
        paint();
        return;
      }

      const ms = BASE_MS * rate(clamp(settle, 0, 100));
      const t0 = performance.now();

      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / ms);
        turn.current = mix(from, to, out(p));
        paint();
        if (p < 1) {
          raf.current = requestAnimationFrame(tick);
        } else {
          raf.current = 0;
        }
      };

      raf.current = requestAnimationFrame(tick);
    },
    [paint, settle, still, total]
  );

  const go = useCallback(
    (delta: number) => {
      glide(Math.round(turn.current) + delta);
    },
    [glide]
  );

  // Gira pelo caminho mais curto no anel ao clicar em um card lateral
  const focarCard = useCallback(
    (idx: number) => {
      const atual = Math.round(turn.current);
      const atualMod = moduloIndex(atual, total);
      let diff = idx - atualMod;
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;
      if (diff !== 0) {
        glide(atual + diff);
      }
    },
    [glide, total]
  );

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    cancelAnimationFrame(raf.current);
    drag.current = {
      x0: e.clientX,
      t0: turn.current,
      last: e.clientX,
      t: e.timeStamp,
      vx: 0,
      moved: false,
    };
    setHeld(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* JSDOM ou ponteiro sintético */
    }
  };

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x0;
    if (!g.moved && Math.abs(dx) > 4) g.moved = true;

    const dt = Math.max(1, e.timeStamp - g.t);
    g.vx = (g.vx + (e.clientX - g.last) / dt) / 2;
    g.last = e.clientX;
    g.t = e.timeStamp;

    turn.current = g.t0 - dx / PULL;
    paint();
  };

  const up = () => {
    const g = drag.current;
    if (!g) return;
    const wasMoved = g.moved;
    drag.current = null;
    setHeld(false);

    if (!wasMoved) {
      glide(Math.round(turn.current));
      return;
    }

    const carry = clamp((-g.vx * TOSS) / PULL, -MOST, MOST);
    const to = Math.round(turn.current + carry);
    glide(to);
  };

  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    go(d);
  };

  const moduloAtual = modulos[ativo] ?? modulos[0];

  return (
    <div
      role="region"
      aria-label="Carrossel de ferramentas clínicas"
      aria-roledescription="carousel"
      className="rim-orbit-wrapper"
    >
      <div className="rim-carousel-toolbar">
        <div className="flex flex-col gap-3">
          <h2 id="titulo-modulos-clinicos">
            Todas as ferramentas clínicas em uma única plataforma.
          </h2>
          <p className="rim-section-intro">
            Arraste o anel ou clique em qualquer cartão para trazer o módulo à frente.
          </p>
        </div>

        <div className="rim-carousel-controls">
          <span
            className="rim-orbit-counter"
            aria-live="polite"
            aria-atomic="true"
            aria-label={`Módulo ${ativo + 1} de ${total}: ${moduloAtual.dominio}`}
          >
            {String(ativo + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <button
            type="button"
            aria-label="Módulo anterior"
            onClick={() => go(-1)}
            className="rim-btn rim-orbit-nav-btn"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Próximo módulo"
            onClick={() => go(1)}
            className="rim-btn rim-orbit-nav-btn"
          >
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={stageRef} className="rim-car-stage">
        <div
          className="rim-car-track"
          data-held={held ? "true" : "false"}
          tabIndex={0}
          role="group"
          aria-label={`Módulo em destaque: ${moduloAtual.dominio}`}
          onKeyDown={key}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {modulos.map((modulo, i) => (
            <div
              key={modulo.indice}
              ref={(el) => {
                slots.current[i] = el;
              }}
              className="rim-car-slot"
              data-front={i === ativo ? "true" : "false"}
            >
              <div
                className="rim-car-float"
                style={
                  {
                    animationName: float <= 0 || still ? "none" : undefined,
                    animationDuration: `${PERIOD[i % PERIOD.length]}s`,
                    "--lift": `${((clamp(float, 0, 100) / 100) * 14).toFixed(2)}px`,
                    "--sway": `${((clamp(float, 0, 100) / 100) * 1.4).toFixed(2)}deg`,
                  } as CSSProperties
                }
              >
                <FloatingModuleCard
                  modulo={modulo}
                  sink={sink}
                  off={held || still}
                  destaque={i === ativo}
                  aoSelecionar={() => {
                    if (!drag.current?.moved) {
                      focarCard(i);
                    }
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FloatingModuleCard({
  modulo,
  sink,
  off,
  destaque,
  aoSelecionar,
}: {
  modulo: ModuloClinicoItem;
  sink: number;
  off: boolean;
  destaque: boolean;
  aoSelecionar: () => void;
}) {
  const skin = useRef<HTMLElement | null>(null);
  const [pt, setPt] = useState({ x: 0, y: 0 });
  const [on, setOn] = useState(false);
  const still = stillness();

  const live = on && !off;
  const sx = useSpring(live ? pt.x : 0, 50, still);
  const sy = useSpring(live ? pt.y : 0, 50, still);
  const lit = useSpring(live ? 1 : 0, 50, still);

  const deep = clamp(sink, 0, 100) / 100;
  const maxTilt = deep * 11;
  const rx = -sy * maxTilt;
  const ry = sx * maxTilt;

  const px = ((sx + 1) / 2) * 100;
  const py = ((sy + 1) / 2) * 100;
  const dark = deep * 0.42 * lit;
  const rim = deep * 0.14 * lit;

  const track = (e: ReactPointerEvent<HTMLElement>) => {
    const el = skin.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height) return;
    setPt({
      x: clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1),
      y: clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1),
    });
    setOn(true);
  };

  return (
    <article
      ref={skin}
      aria-current={destaque ? "true" : undefined}
      onClick={aoSelecionar}
      onPointerMove={track}
      onPointerOut={(e) => {
        const el = skin.current;
        const to = e.relatedTarget as Node | null;
        if (!el || !to || !el.contains(to)) setOn(false);
      }}
      onPointerCancel={() => setOn(false)}
      className={cn("rim-car-card", destaque && "is-front")}
      style={
        {
          transform: `translateZ(${(-10 * deep * lit).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`,
          "--sheen-x": `${px.toFixed(1)}%`,
          "--sheen-y": `${py.toFixed(1)}%`,
          "--sheen-ix": `${(100 - px).toFixed(1)}%`,
          "--sheen-iy": `${(100 - py).toFixed(1)}%`,
          "--sheen-dark": dark.toFixed(3),
          "--sheen-rim": rim.toFixed(3),
        } as CSSProperties
      }
    >
      <span className="rim-car-sheen" aria-hidden="true" />

      <div className="rim-module-top">
        <div className="rim-module-meta">
          <span className="rim-module-domain">
            <span className="rim-module-idx">{modulo.indice}</span>
            <span>{modulo.dominio}</span>
          </span>
          <modulo.icon
            className={destaque ? "rim-icon-signal" : "rim-icon-muted"}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>

        <div>
          <h3>{modulo.titulo}</h3>
          <p className="rim-module-desc">{modulo.descricao}</p>
        </div>
      </div>

      <p className="rim-module-foot">{modulo.escopo}</p>
    </article>
  );
}
