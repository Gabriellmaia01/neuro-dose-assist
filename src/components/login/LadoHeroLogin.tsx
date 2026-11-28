import { useEffect, useRef, useState, type AnimationEvent } from "react";
import { cn } from "@/lib/utils";

/**
 * Exact 3D background video & poster URLs from the reference specification (verbatim).
 */
export const HERO_3D_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260912_104036_bd6924f6-3c8e-417e-8465-6d03c8c2e9e6.mp4";
export const HERO_3D_POSTER_URL =
  "https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/82e7eb75-c65f-490a-99b5-f3d1cad54200.webp";

const NAV_ITEMS = [
  { id: "acesso-clinico", label: "Acesso Clínico" },
  { id: "sobre-plataforma", label: "Fluxo Clínico" },
  { id: "motor-farmacologico", label: "Farmacocinética" },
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
 * LadoHeroLogin — Hero full-viewport (100dvh) com globo 3D em loop contínuo (cross-fade duplo),
 * tipografia Plus Jakarta Sans escalada pela unidade de referência (--u), menu glass responsivo
 * e coreografia de entrada única que se auto-remove ao finalizar.
 */
export function LadoHeroLogin({
  aoIrParaLogin,
  aoIrParaCadastro,
  aoIrParaSecao,
}: LadoHeroLoginProps) {
  // Arma sincronamente na primeira pintura apenas se não houver prefers-reduced-motion
  const [faseEntrada, setFaseEntrada] = useState<FaseEntrada>(() =>
    detectarMovimentoReduzido() ? "done" : "armed"
  );
  const [menuAberto, setMenuAberto] = useState(false);

  const videoARef = useRef<HTMLVideoElement>(null);
  const videoBRef = useRef<HTMLVideoElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const safetyTimerRef = useRef<number | null>(null);

  // A) Sequência de entrada — aguarda document.fonts.ready (teto 900ms) e limpa-se ao concluir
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
      safetyTimerRef.current = window.setTimeout(clean, 2600);
    };

    const bootCeiling = window.setTimeout(start, 900);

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
    // Executa apenas na montagem inicial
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

  // B) Menu mobile — fechar ao clicar fora ou pressionar Escape (devolvendo foco ao burger)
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

  // C) Cross-fade contínuo entre os dois elementos <video> no ponto de loop (FADE = 0.9s)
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
        // Ignora ambientes sem suporte a HTMLMediaElement (ex.: JSDOM)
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

    playSeguro(videoA);

    const tick = () => {
      if (swapping || !cur.duration || Number.isNaN(cur.duration)) return;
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
      videoA.removeEventListener("timeupdate", tick);
      videoB.removeEventListener("timeupdate", tick);
      if (swapTimer !== null) {
        window.clearTimeout(swapTimer);
      }
    };
  }, []);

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
      aria-label="Apresentação 3D NeuroDose Assist"
      onAnimationEnd={handleAnimationEnd}
      className={cn(
        "sx-hero",
        faseEntrada === "armed" && "sx-anim",
        faseEntrada === "go" && "sx-anim sx-go"
      )}
    >
      {/* Palco 3D em vídeo duplo com cross-fade invisível no ponto de loop */}
      <div
        className="sx-bg"
        role="img"
        aria-label="Globo estilizado em matriz de pontos violeta com arcos luminosos pulsantes e malha 3D em rotação suave sobre campo estelar"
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
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
          poster={HERO_3D_POSTER_URL}
        >
          <source src={HERO_3D_VIDEO_URL} type="video/mp4" />
        </video>
      </div>

      {/* Vinheta inferior sutil para transição contínua rumo ao portal clínico */}
      <div className="sx-hero-vignette" aria-hidden="true" />

      {/* Barra de navegação superior */}
      <header className="sx-nav">
        <a
          href="#acesso-clinico"
          onClick={(e) => {
            e.preventDefault();
            acionarLogin();
          }}
          className="sx-logo"
        >
          NeuroDose
        </a>

        <nav className="sx-nav-links" aria-label="Seções do projeto">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                navegarSecao(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="sx-nav-actions">
          <button
            type="button"
            onClick={acionarLogin}
            className="sx-btn sx-btn-login"
          >
            Entrar
          </button>

          <button
            type="button"
            onClick={acionarCadastro}
            className="sx-btn sx-btn-nav-start"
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
          onClick={(e) => {
            e.stopPropagation();
            setMenuAberto((prev) => !prev);
          }}
        >
          <span />
        </button>
      </header>

      {/* Painel mobile em vidro fosco */}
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
            onClick={(e) => {
              e.preventDefault();
              navegarSecao(item.id);
            }}
          >
            {item.label}
          </a>
        ))}

        <div className="sx-divider" role="separator" />

        <a
          href="#acesso-clinico"
          onClick={(e) => {
            e.preventDefault();
            acionarLogin();
          }}
        >
          Entrar na plataforma
        </a>

        <a
          href="#acesso-clinico"
          className="sx-m-start"
          onClick={(e) => {
            e.preventDefault();
            acionarCadastro();
          }}
        >
          <span>Criar Conta</span>
          <SellixArrow />
        </a>
      </nav>

      {/* Conteúdo central do Hero */}
      <div className="sx-hero-inner">
        <h1>
          <span className="sx-ln">
            <span className="sx-ln-i">Decisão clínica</span>
          </span>
          <span className="sx-ln">
            <span className="sx-ln-i">em tempo real</span>
          </span>
        </h1>

        <p className="sx-sub">
          Valide faixas terapêuticas seguras, monitore interações medicamentosas,
          <br />
          acompanhe escalas clínicas e estado subjetivo pós-dose com precisão,
          <br />e opere em consultório individual ou equipe médica integrada.
        </p>

        <div className="sx-ctas">
          <button
            type="button"
            onClick={acionarLogin}
            className="sx-btn sx-btn-lg sx-btn-primary"
          >
            <span>Acessar Plataforma</span>
            <SellixArrow />
          </button>

          <button
            type="button"
            onClick={() => navegarSecao("sobre-plataforma")}
            className="sx-btn sx-btn-lg sx-btn-ghost"
          >
            <span>Explorar o Projeto</span>
            <SellixArrow />
          </button>
        </div>
      </div>

      {/* Indicador discreto de rolagem para o portal de login e documentação do projeto */}
      <div className="sx-scroll-hint" aria-hidden="true">
        <span className="sx-scroll-dot" />
        <span>Autenticação clínica &amp; arquitetura completa abaixo</span>
      </div>
    </section>
  );
}
