import { memo, useEffect, useRef, useState, type AnimationEvent } from "react";
import { cn } from "@/lib/utils";
import { TextReveal } from "@/components/ui/text-reveal";

/**
 * Exact 3D background video & poster URLs preserved verbatim.
 */
export const HERO_3D_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260912_104036_bd6924f6-3c8e-417e-8465-6d03c8c2e9e6.mp4";
export const HERO_3D_POSTER_URL =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/82e7eb75-c65f-490a-99b5-f3d1cad54200.webp";

const NAV_ITEMS = [
  { id: "sobre-plataforma", label: "Fluxo clínico" },
  { id: "modulos-clinicos", label: "Módulos" },
  { id: "governanca-clinica", label: "Governança LGPD" },
] as const;

export function SellixArrow({ className = "sx-arw" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 12 10" fill="none" aria-hidden="true">
      <path
        d="M0.8 5h10M7.1 1.4 10.9 5l-3.8 3.6"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface LadoHeroLoginProps {
  aoIrParaLogin: () => void;
  aoIrParaCadastro: () => void;
  aoIrParaSecao: (secaoId: string) => void;
}

type FaseEntrada = "done" | "armed" | "go";

function detectarMovimentoReduzido(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * LadoHeroLogin — Palco 3D em vídeo duplo (cross-fade contínuo no ponto de loop)
 * sobre estrutura de instrumento Rim: barra superior enxuta, tira de telemetria em Geist Mono,
 * controle explícito de pausa e bloco tipográfico inferior em Switzer 500.
 */
export const LadoHeroLogin = memo(function LadoHeroLogin({
  aoIrParaLogin,
  aoIrParaCadastro,
  aoIrParaSecao,
}: LadoHeroLoginProps) {
  const [faseEntrada, setFaseEntrada] = useState<FaseEntrada>(() =>
    detectarMovimentoReduzido() ? "done" : "armed"
  );
  const [menuAberto, setMenuAberto] = useState(false);
  const [videoPausado, setVideoPausado] = useState<boolean>(() => detectarMovimentoReduzido());

  const heroRef = useRef<HTMLElement>(null);
  const videoARef = useRef<HTMLVideoElement>(null);
  const videoBRef = useRef<HTMLVideoElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const pausadoRef = useRef<boolean>(videoPausado);
  const visivelRef = useRef<boolean>(true);
  pausadoRef.current = videoPausado;

  useEffect(() => {
    if (faseEntrada !== "armed") return;

    if (detectarMovimentoReduzido()) {
      setFaseEntrada("done");
      return;
    }

    let iniciado = false;
    let cancelado = false;

    const clean = () => {
      if (cancelado) return;
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      setFaseEntrada("done");
    };

    const start = () => {
      if (iniciado || cancelado) return;
      iniciado = true;
      window.clearTimeout(bootCeiling);
      setFaseEntrada("go");
      safetyTimerRef.current = window.setTimeout(clean, 1200);
    };

    const bootCeiling = window.setTimeout(start, 600);

    const fontsApi = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts;
    if (fontsApi && fontsApi.ready && typeof fontsApi.ready.then === "function") {
      fontsApi.ready.then(start, start);
    } else {
      start();
    }

    return () => {
      cancelado = true;
      window.clearTimeout(bootCeiling);
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnimationEnd = (e: AnimationEvent<HTMLElement>) => {
    if (
      faseEntrada === "go" &&
      e.animationName === "sxPillIn" &&
      (e.target as HTMLElement).classList?.contains("sx-btn-ghost")
    ) {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
      setFaseEntrada("done");
    }
  };

  useEffect(() => {
    if (!menuAberto) return;

    const handleDocClick = (e: MouseEvent) => {
      const alvo = e.target as Node | null;
      if (!alvo) return;
      if (menuRef.current?.contains(alvo) || burgerRef.current?.contains(alvo)) {
        return;
      }
      setMenuAberto(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuAberto(false);
        burgerRef.current?.focus();
      }
    };

    document.addEventListener("click", handleDocClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleDocClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuAberto]);

  useEffect(() => {
    const videoA = videoARef.current;
    const videoB = videoBRef.current;
    if (!videoA || !videoB) return;

    const pausarSeguro = (v: HTMLVideoElement) => {
      try {
        if (typeof v.pause === "function") {
          v.pause();
        }
      } catch {
        // Ignora ambientes sem suporte a HTMLMediaElement (JSDOM)
      }
    };

    const rebobinarSeguro = (v: HTMLVideoElement) => {
      try {
        v.currentTime = 0;
      } catch {
        // Ignora caso o metadata ainda não esteja carregado
      }
    };

    if (detectarMovimentoReduzido()) {
      videoA.removeAttribute("autoplay");
      pausarSeguro(videoA);
      pausarSeguro(videoB);
      rebobinarSeguro(videoA);
      return;
    }

    const FADE = 0.9;
    let cur: HTMLVideoElement = videoA;
    let nxt: HTMLVideoElement = videoB;
    let swapping = false;
    let swapTimer: number | null = null;

    const playSeguro = (v: HTMLVideoElement) => {
      if (pausadoRef.current || !visivelRef.current) return;
      try {
        if (typeof v.play === "function") {
          const p = v.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {});
          }
        }
      } catch {
        // Ignora bloqueios de autoplay ou JSDOM
      }
    };

    const sincronizarVisibilidade = () => {
      const ativo = videoB.classList.contains("is-active") ? videoB : videoA;
      const deveRodar =
        visivelRef.current &&
        !pausadoRef.current &&
        document.visibilityState !== "hidden";

      if (deveRodar) {
        playSeguro(ativo);
      } else {
        pausarSeguro(videoA);
        pausarSeguro(videoB);
      }
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && heroRef.current) {
      io = new IntersectionObserver(
        ([entry]) => {
          visivelRef.current = entry ? entry.isIntersecting : true;
          sincronizarVisibilidade();
        },
        { threshold: 0.05 }
      );
      io.observe(heroRef.current);
    }

    document.addEventListener("visibilitychange", sincronizarVisibilidade);
    playSeguro(videoA);

    const tick = () => {
      if (
        pausadoRef.current ||
        !visivelRef.current ||
        swapping ||
        !cur.duration ||
        Number.isNaN(cur.duration)
      ) {
        return;
      }
      if (cur.duration - cur.currentTime > FADE) return;

      swapping = true;
      const out = cur;
      rebobinarSeguro(nxt);
      playSeguro(nxt);
      nxt.classList.add("is-active");
      out.classList.remove("is-active");

      cur = nxt;
      nxt = out;

      swapTimer = window.setTimeout(() => {
        pausarSeguro(out);
        rebobinarSeguro(out);
        swapping = false;
        swapTimer = null;
      }, FADE * 1000 + 100);
    };

    videoA.addEventListener("timeupdate", tick);
    videoB.addEventListener("timeupdate", tick);

    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", sincronizarVisibilidade);
      videoA.removeEventListener("timeupdate", tick);
      videoB.removeEventListener("timeupdate", tick);
      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
      }
    };
  }, []);

  const alternarPausaVideo = () => {
    const proximo = !videoPausado;
    setVideoPausado(proximo);
    const ativo = videoBRef.current?.classList.contains("is-active")
      ? videoBRef.current
      : videoARef.current;
    try {
      if (proximo) {
        videoARef.current?.pause();
        videoBRef.current?.pause();
      } else {
        const p = ativo?.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    } catch {
      // JSDOM fallback
    }
  };

  const navegarSecao = (secaoId: string) => {
    setMenuAberto(false);
    aoIrParaSecao(secaoId);
  };

  const acionarLogin = () => {
    setMenuAberto(false);
    aoIrParaLogin();
  };

  const acionarCadastro = () => {
    setMenuAberto(false);
    aoIrParaCadastro();
  };

  return (
    <section
      ref={heroRef}
      aria-label="Apresentação 3D NeuroDose Assist"
      onAnimationEnd={handleAnimationEnd}
      className={cn(
        "sx-hero",
        faseEntrada === "armed" && "sx-anim",
        faseEntrada === "go" && "sx-anim sx-go"
      )}
    >
      <div
        className="sx-bg"
        role="img"
        aria-label="Globo em malha orbital sobre fundo escuro com rotação contínua"
      >
        <video
          ref={videoARef}
          className="sx-bg-video is-active"
          id="bgVideoA"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
          poster={HERO_3D_POSTER_URL}
        >
          <source src={HERO_3D_VIDEO_URL} type="video/mp4" />
        </video>

        <video
          ref={videoBRef}
          className="sx-bg-video"
          id="bgVideoB"
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-hidden="true"
          poster={HERO_3D_POSTER_URL}
        >
          <source src={HERO_3D_VIDEO_URL} type="video/mp4" />
        </video>
      </div>

      <div className="sx-hero-vignette" aria-hidden="true" />

      {/* Barra superior de instrumento */}
      <header className="sx-nav">
        <div className="sx-nav-inner">
          <a
            href="#acesso-clinico"
            aria-label="NeuroDose Assist, abrir identificação clínica"
            onClick={(e) => { e.preventDefault(); acionarLogin(); }}
            className="sx-logo"
          >
            NeuroDose
          </a>

          <nav className="sx-nav-links" aria-label="Seções do projeto">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => { e.preventDefault(); navegarSecao(item.id); }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="sx-nav-actions">
            <button
              type="button"
              onClick={acionarCadastro}
              className="rim-btn rim-btn--sm"
            >
              <span>Criar Conta</span>
              <SellixArrow />
            </button>
          </div>

          <button
            ref={burgerRef}
            type="button"
            id="burger"
            className="sx-burger"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuAberto}
            aria-controls="menu"
            onClick={(e) => { e.stopPropagation(); setMenuAberto((prev) => !prev); }}
          >
            <span />
          </button>
        </div>
      </header>

      <nav
        ref={menuRef}
        id="menu"
        aria-label="Menu mobile"
        className={cn("sx-menu", menuAberto && "open")}
      >
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(e) => { e.preventDefault(); navegarSecao(item.id); }}
          >
            {item.label}
          </a>
        ))}

        <a
          href="#acesso-clinico"
          onClick={(e) => { e.preventDefault(); acionarLogin(); }}
        >
          Entrar na plataforma
        </a>

        <a
          href="#acesso-clinico"
          className="sx-m-start"
          onClick={(e) => { e.preventDefault(); acionarCadastro(); }}
        >
          <span>Criar Conta</span>
          <SellixArrow />
        </a>
      </nav>

      {/* Controle visível de pausa do vídeo em loop (WCAG 2.2.2 / Gate 18) */}
      <div className="sx-hero-loop-bar">
        <button
          type="button"
          onClick={alternarPausaVideo}
          aria-pressed={videoPausado}
          className="rim-btn rim-btn--sm"
        >
          {videoPausado ? "Retomar vídeo" : "Pausar vídeo"}
        </button>
      </div>

      {/* Tira de telemetria na base da captura orbital (Rim § Surfaces) */}
      <div className="sx-hero-telemetry">
        <dl className="rim-container sx-hero-telemetry-grid">
          <div className="sx-hero-datum">
            <dt>Formulário padrão</dt>
            <dd>22 fármacos / 8 classes</dd>
          </div>
          <div className="sx-hero-datum">
            <dt>Motor de interações</dt>
            <dd>3 níveis de gravidade</dd>
          </div>
          <div className="sx-hero-datum">
            <dt>Leitura longitudinal</dt>
            <dd>0h UTC a +30d UTC</dd>
          </div>
        </dl>
      </div>

      {/* Ledge tipográfico principal */}
      <div className="sx-hero-inner">
        <div className="rim-container sx-hero-ledge">
          <h1>
            <span className="sx-ln">
              <span className="sx-ln-i">
                <TextReveal mode="hero" initialRevealedWords={2} scrollDistancePx={220}>
                  Decisão clínica em tempo real.
                </TextReveal>
              </span>
            </span>
          </h1>

          <div className="sx-hero-copy">
            <p className="sx-sub">
              Faixas terapêuticas validadas, interações rastreadas e resposta pós-dose em um único prontuário.
            </p>

            <div className="sx-ctas">
              <button
                type="button"
                onClick={acionarLogin}
                className="rim-btn rim-btn--primary"
              >
                <span>Acessar Plataforma</span>
                <SellixArrow />
              </button>

              <button
                type="button"
                onClick={() => navegarSecao("sobre-plataforma")}
                className="rim-btn sx-btn-ghost"
              >
                <span>Explorar o Projeto</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
