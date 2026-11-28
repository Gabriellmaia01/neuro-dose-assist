import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  LayoutDashboard,
  Pill,
  Stethoscope,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SellixArrow } from "./LadoHeroLogin";

interface SecaoSobrePlataformaProps {
  aoVoltarParaLogin: () => void;
  aoIrParaCadastro?: () => void;
}

const ETAPAS_FLUXO = [
  {
    id: "prontuario",
    numero: "01",
    tempo: "0h · Prontuário & Notas",
    coordX: 54,
    coordY: 94,
    titulo: "Prontuário longitudinal, alergias e notas clínicas evolutivas",
    resumo:
      "Centralize condição principal, histórico clínico, alergias, medicações ativas vinculadas e caderno de notas por consulta em uma única ficha estruturada.",
  },
  {
    id: "seguranca",
    anchorId: "motor-farmacologico",
    numero: "02",
    tempo: "6h · Faixa Segura & t½",
    coordX: 168,
    coordY: 40,
    titulo: "Guardrails posológicos (min–max), meia-vida (t½) e interações",
    resumo:
      "Valida automaticamente cada prescrição contra os limites seguros do catálogo farmacológico, estima janela de meia-vida plasmática e cruza interações leves, moderadas e graves.",
  },
  {
    id: "analise",
    numero: "03",
    tempo: "12h · Pós-Dose & Escalas",
    coordX: 296,
    coordY: 48,
    titulo: "Registro pós-dose guiado com escalas PHQ-2, GAD-2 e CGI-S",
    resumo:
      "O fluxo em 3 etapas combina dosagem administrada com humor, energia, sono, efeitos adversos e escalas psicométricas para calcular eficácia e orientações clínicas imediatas.",
  },
  {
    id: "telemetria",
    numero: "04",
    tempo: "7d–30d · Analytics & PDF",
    coordX: 454,
    coordY: 44,
    titulo: "Telemetria longitudinal, previsão semanal e dossiês PDF/CSV",
    resumo:
      "Monitore curvas de eficácia × dose, aderência terapêutica, agenda de retornos e exporte dossiês clínicos em PDF ou CSV (UTF-8) com trilha de auditoria completa.",
  },
] as const;

const MODULOS_ECOSSISTEMA = [
  {
    indice: "01",
    icon: LayoutDashboard,
    dominio: "Dashboard Clínico",
    titulo: "Comando em tempo real do consultório",
    descricao:
      "KPIs de pacientes ativos, aderência, eficácia média, curva farmacológica de 7 dias e alertas prioritários logo após o login.",
    escopo: "KPIs · Curva 7d · Alertas",
  },
  {
    indice: "02",
    icon: Stethoscope,
    dominio: "Pacientes & Notas",
    titulo: "Prontuário estruturado e anotações",
    descricao:
      "Ficha clínica com alergias, prescrições ativas vinculadas ao catálogo e aba dedicada para registro cronológico de notas evolutivas.",
    escopo: "Alergias · Vínculo ativo · Notas",
  },
  {
    indice: "03",
    icon: Calendar,
    dominio: "Agenda Médica",
    titulo: "Calendário mensal e fila diária",
    descricao:
      "Agendamento de consultas, retornos e exames sincronizado ao fuso local, com transição rápida de status clínico do atendimento.",
    escopo: "Agendada · Confirmada · Concluída",
  },
  {
    indice: "04",
    icon: Pill,
    dominio: "Catálogo Farmacológico",
    titulo: "Formulário neuropsiquiátrico padrão",
    descricao:
      "Base pré-carregada para ISRS, IRSN, tricíclicos, antipsicóticos, estabilizadores e psicoestimulantes com meia-vida (t½) e min–max.",
    escopo: "8 classes · min–max · t½ (horas)",
  },
  {
    indice: "05",
    icon: ClipboardList,
    dominio: "Registrar Dose",
    titulo: "Wizard clínico em 3 etapas com IA/regras",
    descricao:
      "Triagem instantânea de interações medicamentosas, escalas PHQ-2, GAD-2 e CGI-S e geração de insights pós-dose personalizados.",
    escopo: "PHQ-2 · GAD-2 · CGI-S · Insights",
  },
  {
    indice: "06",
    icon: History,
    dominio: "Histórico & Auditoria",
    titulo: "Linha do tempo e trilha rastreável",
    descricao:
      "Filtros combinados por paciente, data e categoria clínica, somados ao log completo de criações, edições e exclusões da equipe.",
    escopo: "Doses · Sintomas · Log de equipe",
  },
  {
    indice: "07",
    icon: BarChart3,
    dominio: "Analytics & Relatórios",
    titulo: "Tendências preditivas e exportação",
    descricao:
      "Correlação longitudinal de eficácia × dosagem, radar de humor/energia e gerador de relatórios clínicos em PDF e CSV (UTF-8).",
    escopo: "Forecast · PDF clínico · CSV",
  },
  {
    indice: "08",
    icon: Building2,
    dominio: "Clínica Multi-usuário",
    titulo: "Operação individual ou em equipe",
    descricao:
      "Compartilhamento controlado de prontuários por clínica, convites formais por link/e-mail e papéis diferenciados de permissão.",
    escopo: "Proprietário · Admin · Membro",
  },
] as const;

/**
 * Card único de primeiro nível com inclinação 3D suave guiada pelo ponteiro (zero layout thrash).
 */
function Superficie3D({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);

    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(() => {
      el.style.setProperty("--tilt-x", `${((0.5 - py) * 7).toFixed(2)}deg`);
      el.style.setProperty("--tilt-y", `${((px - 0.5) * 8).toFixed(2)}deg`);
      el.style.setProperty("--spot-x", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--spot-y", `${(py * 100).toFixed(1)}%`);
    });
  };

  const handleLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
    }
    el.style.setProperty("--tilt-x", "0deg");
    el.style.setProperty("--tilt-y", "0deg");
  };

  return (
    <div
      ref={cardRef}
      id={id}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn("sx-card-3d", className)}
    >
      {children}
    </div>
  );
}

/**
 * Detalhe da estação clínica ativa — usa exclusivamente divisores hairline (zero nested cards).
 */
function DetalheEtapaClinica({ etapaIndex, animar }: { etapaIndex: number; animar: boolean }) {
  const classePalco = animar ? "login-stage-pane" : undefined;

  if (etapaIndex === 0) {
    return (
      <div key="stage-0" className={classePalco}>
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-white leading-snug">
              Prontuário Ilustrativo · 42{"\u00A0"}anos
            </p>
            <p className="text-[13px] text-[#a1a1b2] leading-snug mt-1 max-w-[46ch]">
              Transtorno Depressivo Maior · Em acompanhamento contínuo
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#6ee7b7] shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ativo</span>
          </span>
        </div>

        <dl className="divide-y divide-white/[0.08] text-[13px]">
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-[#9b9bad]">Prescrição vinculada</dt>
            <dd className="font-semibold text-white text-right">Venlafaxina · IRSN</dd>
          </div>
          <div className="py-3 flex items-baseline justify-between gap-4">
            <dt className="text-[#9b9bad]">Alergias registradas</dt>
            <dd className="font-semibold text-white text-right">Dipirona · Monitorada</dd>
          </div>
          <div className="pt-3 flex items-baseline justify-between gap-4">
            <dt className="text-[#9b9bad]">Notas evolutivas</dt>
            <dd className="font-medium text-[#c4b5fd] text-right">
              Histórico cronológico por consulta
            </dd>
          </div>
        </dl>
      </div>
    );
  }

  if (etapaIndex === 1) {
    return (
      <div key="stage-1" className={classePalco}>
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
          <div>
            <p className="text-[15px] font-semibold text-white">
              Verificação de Faixa Segura &amp; Meia-Vida
            </p>
            <p className="text-[13px] text-[#a1a1b2] max-w-[46ch]">
              Cruzamento imediato entre minDose, maxDose, t½ e princípios ativos
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#6ee7b7] shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Janela segura</span>
          </span>
        </div>

        <div className="py-4 border-b border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between text-[12px] text-[#b4b4c4] nd-tabular">
            <span>Mín: 37.5 mg</span>
            <span className="text-[#c4b5fd] font-semibold">Dose: 150 mg · t½ ~11h</span>
            <span>Máx: 225 mg</span>
          </div>
          <div className="relative h-2 rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="absolute inset-y-0 left-[14%] right-[12%] rounded-full bg-[#8b5cf6]/35"
              aria-hidden="true"
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 left-[58%] w-3 h-3 rounded-full bg-white"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="pt-3.5 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#fbbf24] mt-0.5 shrink-0" aria-hidden="true" />
          <p className="text-[13px] text-[#b4b4c4] leading-relaxed max-w-[52ch]">
            <strong className="font-semibold text-white">Detector de interações:</strong>{" "}
            alerta combinações serotoninérgicas, sedativas ou cardiovasculares antes da confirmação.
          </p>
        </div>
      </div>
    );
  }

  if (etapaIndex === 2) {
    return (
      <div key="stage-2" className={classePalco}>
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
          <div>
            <p className="text-[15px] font-semibold text-white">
              Estado Subjetivo &amp; Escalas Clínicas
            </p>
            <p className="text-[13px] text-[#a1a1b2] max-w-[46ch]">
              Métricas psicométricas estruturadas junto à tomada da dose
            </p>
          </div>
          <span className="text-[12px] font-semibold text-[#c4b5fd] nd-tabular shrink-0">
            PHQ-2 · GAD-2 · CGI-S
          </span>
        </div>

        <div className="py-4 border-b border-white/[0.08] space-y-3">
          {[
            { label: "Estabilidade de humor (1–5)", valor: "4 / 5", largura: "80%" },
            { label: "Nível de energia diurna (0–10)", valor: "7 / 10", largura: "70%" },
            { label: "Qualidade reparadora do sono", valor: "8 / 10", largura: "80%" },
          ].map((metrica) => (
            <div key={metrica.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px] nd-tabular">
                <span className="text-[#b4b4c4]">{metrica.label}</span>
                <span className="font-semibold text-white">{metrica.valor}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#38bdf8]"
                  style={{ width: metrica.largura }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3.5 flex items-center justify-between gap-3 text-[13px]">
          <span className="text-[#9b9bad]">Síntese pós-dose</span>
          <span className="font-semibold text-[#6ee7b7]">
            Eficácia prevista 84% · Risco baixo
          </span>
        </div>
      </div>
    );
  }

  return (
    <div key="stage-3" className={classePalco}>
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
        <div>
          <p className="text-[15px] font-semibold text-white">
            Telemetria de 7 Dias &amp; Exportação Clínica
          </p>
          <p className="text-[13px] text-[#a1a1b2] max-w-[46ch]">
            Evolução longitudinal pronta para prontuário ou discussão em equipe
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#c4b5fd] shrink-0">
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>PDF &amp; CSV</span>
        </span>
      </div>

      <div className="py-4 border-b border-white/[0.08]">
        <div className="flex items-end justify-between gap-2 h-20 pt-1">
          {[58, 72, 68, 84, 78, 88, 85].map((altura, idx) => (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1.5">
              <div
                className={cn(
                  "w-full max-w-[22px] rounded-full",
                  idx === 5
                    ? "bg-white"
                    : "bg-gradient-to-t from-[#7c3aed]/70 to-[#a78bfa]"
                )}
                style={{ height: `${Math.round(altura * 0.62)}px` }}
              />
              <span className="text-[11.5px] text-[#9b9bad] nd-tabular">D{idx + 1}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-3.5 flex items-center justify-between gap-4 text-[13px]">
        <span className="text-[#9b9bad]">Auditoria por usuário e clínica</span>
        <span className="font-semibold text-white">Rastreabilidade integral</span>
      </div>
    </div>
  );
}

/**
 * SecaoSobrePlataforma — Documentação viva e interativa de toda a plataforma NeuroDose Assist,
 * unificando estética dark-glass Sellix e superfícies com perspectiva 3D.
 */
export function SecaoSobrePlataforma({
  aoVoltarParaLogin,
  aoIrParaCadastro,
}: SecaoSobrePlataformaProps) {
  const [etapaAtiva, setEtapaAtiva] = useState(0);
  const [etapaAlterada, setEtapaAlterada] = useState(false);
  const [barraVisivel, setBarraVisivel] = useState(false);
  const [blocosVisiveis, setBlocosVisiveis] = useState<Record<string, boolean>>({});

  const progressBarRef = useRef<HTMLDivElement>(null);
  const stageTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const chapterRefs = useRef<(HTMLLIElement | null)[]>([]);
  const revealRefs = useRef<(HTMLElement | null)[]>([]);

  const selecionarEtapa = (
    idx: number,
    opcoes?: { rolarNoMobile?: boolean; focarAba?: boolean }
  ) => {
    setEtapaAtiva((atual) => {
      if (atual !== idx) {
        setEtapaAlterada(true);
      }
      return idx;
    });
    if (opcoes?.focarAba) {
      stageTabRefs.current[idx]?.focus();
    }
    if (opcoes?.rolarNoMobile && typeof window !== "undefined" && window.innerWidth < 1024) {
      const palco = document.getElementById("palco-etapas");
      if (palco) {
        const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        palco.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "nearest" });
      }
    }
  };

  const handleTecladoEtapas = (e: KeyboardEvent<HTMLDivElement>) => {
    const total = ETAPAS_FLUXO.length;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      selecionarEtapa((etapaAtiva + 1) % total, { focarAba: true });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      selecionarEtapa((etapaAtiva - 1 + total) % total, { focarAba: true });
    } else if (e.key === "Home") {
      e.preventDefault();
      selecionarEtapa(0, { focarAba: true });
    } else if (e.key === "End") {
      e.preventDefault();
      selecionarEtapa(total - 1, { focarAba: true });
    }
  };

  // Barra de progresso compositada em GPU (scaleX)
  useEffect(() => {
    let rafId = 0;

    const atualizarScroll = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const progresso = Math.min(1, Math.max(0, scrollTop / maxScroll));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progresso})`;
      }
      const limiteHero = Math.max(420, window.innerHeight * 0.72);
      const visivel = scrollTop > limiteHero;
      setBarraVisivel((prev) => (prev === visivel ? prev : visivel));
    };

    const aoRolar = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(atualizarScroll);
      }
    };

    atualizarScroll();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
    };
  }, []);

  // Sincronização do palco 3D sticky conforme rolagem pelos capítulos
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const chapterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) {
              setEtapaAtiva((atual) => {
                if (atual !== idx) {
                  setEtapaAlterada(true);
                }
                return idx;
              });
            }
          }
        });
      },
      {
        rootMargin: "-32% 0px -38% 0px",
        threshold: 0.2,
      }
    );

    chapterRefs.current.forEach((el) => {
      if (el) chapterObserver.observe(el);
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const key = entry.target.getAttribute("data-reveal-key");
            if (key) {
              setBlocosVisiveis((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
            }
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    revealRefs.current.forEach((el) => {
      if (el) revealObserver.observe(el);
    });

    return () => {
      chapterObserver.disconnect();
      revealObserver.disconnect();
    };
  }, []);

  const rolarParaSecao = (id: string) => {
    const alvo = document.getElementById(id);
    if (!alvo) return;
    const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    alvo.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
  };

  const etapaCorrente = ETAPAS_FLUXO[etapaAtiva];

  return (
    <>
      {/* Barra superior flutuante dark-glass ao rolar abaixo do Hero 3D */}
      <div
        className="login-scroll-bar"
        data-visible={barraVisivel ? "true" : "false"}
        aria-hidden={!barraVisivel}
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            tabIndex={barraVisivel ? 0 : -1}
            onClick={aoVoltarParaLogin}
            className="text-[18px] font-extrabold tracking-[0.015em] text-white shrink-0 bg-transparent border-0 cursor-pointer"
          >
            NeuroDose
          </button>

          <nav aria-label="Atalhos da plataforma" className="hidden md:flex items-center gap-1">
            {[
              { id: "acesso-clinico", label: "Autenticação" },
              { id: "sobre-plataforma", label: "Fluxo Clínico" },
              { id: "modulos-clinicos", label: "Módulos" },
              { id: "governanca-clinica", label: "Governança" },
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                tabIndex={barraVisivel ? 0 : -1}
                onClick={() => rolarParaSecao(link.id)}
                className="min-h-[38px] px-3.5 rounded-full text-[12.5px] font-medium text-[#c4c4d4] hover:text-white hover:bg-white/[0.06] transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            tabIndex={barraVisivel ? 0 : -1}
            onClick={aoVoltarParaLogin}
            className="sx-pill-white-cta"
          >
            <span>Entrar</span>
            <SellixArrow className="w-[12px] h-[10px]" />
          </button>
        </div>

        <div className="w-full h-[2px] bg-white/[0.06]">
          <div
            ref={progressBarRef}
            className="login-progress-fill"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>

      {/* Vitrine Dark-Cosmos completa do projeto */}
      <div className="sx-showcase-wrap">
        {/* FAIXA 1: Fluxo Clínico & Motor Farmacocinético Sincronizado */}
        <section
          id="sobre-plataforma"
          aria-labelledby="titulo-fluxo-clinico"
          className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-28 border-t border-white/[0.08]"
        >
          <div className="max-w-[60ch] mb-14 sm:mb-16 space-y-4">
            <span className="sx-eyebrow">
              <span className="sx-eyebrow-dot" aria-hidden="true" />
              Ciclo Clínico · 4 Estações Integradas
            </span>
            <h2
              id="titulo-fluxo-clinico"
              className="sx-section-title text-[28px] sm:text-[40px] leading-[1.1]"
            >
              Como o NeuroDose Assist opera da prescrição à telemetria.
            </h2>
            <p className="text-[16px] font-light text-[#b8b8c8] leading-[1.65] max-w-[58ch]">
              Desenvolvido para neurologistas, psiquiatras e equipes multidisciplinares
              acompanharem tratamentos com validação posológica determinística e rastreabilidade.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Palco 3D sticky à esquerda */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <Superficie3D id="palco-etapas" className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                  <div
                    className="flex items-center gap-1.5"
                    role="tablist"
                    aria-label="Etapas do ciclo posológico"
                    onKeyDown={handleTecladoEtapas}
                  >
                    {ETAPAS_FLUXO.map((etapa, idx) => {
                      const selecionada = etapaAtiva === idx;
                      return (
                        <button
                          key={etapa.id}
                          ref={(el) => {
                            stageTabRefs.current[idx] = el;
                          }}
                          id={`stage-tab-${etapa.numero}`}
                          type="button"
                          role="tab"
                          tabIndex={selecionada ? 0 : -1}
                          aria-selected={selecionada}
                          aria-controls="painel-palco-etapa"
                          onClick={() => selecionarEtapa(idx)}
                          className={cn(
                            "min-h-[40px] min-w-[42px] px-3.5 rounded-full text-[12.5px] font-semibold nd-tabular transition-colors",
                            selecionada
                              ? "bg-[#fdfdfd] text-[#050505]"
                              : "bg-white/[0.05] text-[#b4b4c4] hover:bg-white/[0.1] hover:text-white"
                          )}
                        >
                          {etapa.numero}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[12px] font-medium text-[#a1a1b2] nd-tabular">
                    {etapaCorrente.tempo}
                  </span>
                </div>

                {/* Curva farmacocinética viva em gradiente violeta-ciano */}
                <div className="py-4 border-b border-white/[0.08]">
                  <svg
                    viewBox="0 0 500 116"
                    className="w-full h-auto"
                    role="img"
                    aria-label={`Curva farmacocinética na etapa ${etapaCorrente.numero}: ${etapaCorrente.tempo}`}
                  >
                    <defs>
                      <linearGradient id="sx-pk-window" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.04" />
                      </linearGradient>
                      <linearGradient id="sx-pk-line" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="55%" stopColor="#c4b5fd" />
                        <stop offset="100%" stopColor="#ffffff" />
                      </linearGradient>
                    </defs>

                    <rect x="28" y="24" width="452" height="48" rx="6" fill="url(#sx-pk-window)" />
                    <line
                      x1="28"
                      y1="24"
                      x2="480"
                      y2="24"
                      stroke="#a78bfa"
                      strokeOpacity="0.45"
                      strokeDasharray="4 4"
                    />
                    <line
                      x1="28"
                      y1="72"
                      x2="480"
                      y2="72"
                      stroke="#38bdf8"
                      strokeOpacity="0.35"
                      strokeDasharray="4 4"
                    />

                    <text x="2" y="28" fill="#a1a1b2" fontSize="11.5">
                      Máx
                    </text>
                    <text x="2" y="76" fill="#a1a1b2" fontSize="11.5">
                      Mín
                    </text>

                    <path
                      d="M 54 94 C 98 94, 122 36, 168 40 C 218 44, 246 66, 296 48 C 348 30, 400 54, 454 44"
                      fill="none"
                      stroke="url(#sx-pk-line)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />

                    {ETAPAS_FLUXO.map((ponto, idx) => (
                      <circle
                        key={ponto.id}
                        cx={ponto.coordX}
                        cy={ponto.coordY}
                        r="3.5"
                        fill={idx <= etapaAtiva ? "#fdfdfd" : "rgba(255,255,255,0.22)"}
                      />
                    ))}

                    <g
                      className="login-pk-node"
                      style={{
                        transform: `translate(${etapaCorrente.coordX}px, ${etapaCorrente.coordY}px)`,
                      }}
                    >
                      <circle r="11" fill="#a78bfa" fillOpacity="0.28" />
                      <circle r="5" fill="#ffffff" stroke="#09090f" strokeWidth="2" />
                    </g>

                    <g fill="#8e8ea0" fontSize="11.5">
                      <text x="38" y="110">01 · 0h</text>
                      <text x="148" y="110">02 · 6h</text>
                      <text x="274" y="110">03 · 12h</text>
                      <text x="428" y="110">04 · 7d+</text>
                    </g>
                  </svg>
                </div>

                <div
                  id="painel-palco-etapa"
                  role="tabpanel"
                  aria-labelledby={`stage-tab-${etapaCorrente.numero}`}
                  className="pt-5"
                >
                  <DetalheEtapaClinica etapaIndex={etapaAtiva} animar={etapaAlterada} />
                </div>
              </Superficie3D>
            </div>

            {/* Capítulos sincronizados à direita */}
            <ol className="lg:col-span-6 divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {ETAPAS_FLUXO.map((etapa, idx) => {
                const ativa = etapaAtiva === idx;
                return (
                  <li
                    key={etapa.id}
                    id={"anchorId" in etapa ? etapa.anchorId : undefined}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    data-step-index={idx}
                    onClick={() => selecionarEtapa(idx, { rolarNoMobile: true })}
                    className="py-7 sm:py-9 cursor-pointer"
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={cn(
                          "text-[13.5px] font-semibold nd-tabular shrink-0 pt-1",
                          ativa ? "text-[#a78bfa]" : "text-[#78788a]"
                        )}
                      >
                        {etapa.numero}
                      </span>

                      <div className="space-y-2 min-w-0">
                        <h3 className="text-[18px] sm:text-[19px] font-semibold tracking-[-0.02em] leading-snug">
                          <button
                            type="button"
                            aria-current={ativa ? "step" : undefined}
                            onClick={(e) => {
                              e.stopPropagation();
                              selecionarEtapa(idx, { rolarNoMobile: true });
                            }}
                            className={cn(
                              "block text-left transition-colors bg-transparent border-0 p-0 cursor-pointer",
                              ativa ? "text-white" : "text-[#d4d4e0] hover:text-white"
                            )}
                          >
                            {etapa.titulo}
                          </button>
                        </h3>

                        <p className="text-[15px] font-light text-[#a6a6b8] leading-[1.65] max-w-[56ch]">
                          {etapa.resumo}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* FAIXA 2: Todos os 8 Módulos do Sistema em Grade 3D Interativa */}
        <section
          id="modulos-clinicos"
          aria-labelledby="titulo-modulos-clinicos"
          ref={(el) => {
            revealRefs.current[0] = el;
          }}
          data-reveal-key="modulos"
          data-reveal={blocosVisiveis.modulos ? "visible" : "hidden"}
          className="login-reveal max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-28 border-t border-white/[0.08]"
        >
          <div className="max-w-[60ch] mb-12 sm:mb-16 space-y-4">
            <span className="sx-eyebrow">
              <span className="sx-eyebrow-dot" aria-hidden="true" />
              Ecossistema Completo · 8 Módulos Integrados
            </span>
            <h2
              id="titulo-modulos-clinicos"
              className="sx-section-title text-[28px] sm:text-[40px] leading-[1.1]"
            >
              Todas as ferramentas clínicas em uma única plataforma.
            </h2>
            <p className="text-[16px] font-light text-[#b8b8c8] leading-[1.65] max-w-[58ch]">
              Cada módulo compartilha em tempo real a mesma base de prontuários, catálogo
              farmacológico, escalas clínicas e permissões de equipe.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MODULOS_ECOSSISTEMA.map((modulo) => (
              <Superficie3D
                key={modulo.indice}
                className="p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12.5px] font-semibold text-[#a78bfa] nd-tabular">
                      {modulo.indice} · {modulo.dominio}
                    </span>
                    <modulo.icon
                      className="w-4 h-4 text-[#d8d8e6] shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-white leading-snug">
                      {modulo.titulo}
                    </h3>
                    <p className="text-[14px] font-light text-[#a8a8ba] leading-[1.6] max-w-[44ch]">
                      {modulo.descricao}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.08]">
                  <span className="text-[12px] font-medium text-[#c8c8d8] nd-tabular">
                    {modulo.escopo}
                  </span>
                </div>
              </Superficie3D>
            ))}
          </div>
        </section>

        {/* FAIXA 3: Governança Clínica, Responsabilidade Médica & LGPD */}
        <section
          id="governanca-clinica"
          aria-labelledby="titulo-governanca-clinica"
          ref={(el) => {
            revealRefs.current[1] = el;
          }}
          data-reveal-key="governanca"
          data-reveal={blocosVisiveis.governanca ? "visible" : "hidden"}
          className="login-reveal max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-24 border-t border-white/[0.08]"
        >
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10">
            <div className="space-y-4 max-w-[60ch]">
              <span className="sx-eyebrow">
                <span className="sx-eyebrow-dot" aria-hidden="true" />
                Governança Clínica &amp; Conformidade LGPD
              </span>
              <h2
                id="titulo-governanca-clinica"
                className="sx-section-title text-[26px] sm:text-[34px] leading-[1.12]"
              >
                Suporte tecnológico projetado para fortalecer o julgamento médico.
              </h2>
              <p className="text-[15px] font-light text-[#b0b0c0] leading-[1.68] max-w-[58ch]">
                O NeuroDose Assist é uma plataforma de apoio tecnológico e organização
                posológica. Todas as análises farmacocinéticas, escalas e alertas atuam como
                instrumentos de suporte e não substituem a avaliação presencial, os protocolos
                oficiais nem a autonomia de prescrição do médico habilitado.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={aoVoltarParaLogin}
                className="sx-pill-white-cta sx-pill-lg"
              >
                <span>Acessar Plataforma</span>
                <SellixArrow className="w-[13px] h-[11px]" />
              </button>

              {aoIrParaCadastro && (
                <button
                  type="button"
                  onClick={aoIrParaCadastro}
                  className="sx-pill-ghost-cta sx-pill-lg"
                >
                  <span>Criar Conta</span>
                  <SellixArrow className="w-[13px] h-[11px]" />
                </button>
              )}
            </div>
          </div>

          <footer className="mt-14 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12.5px] text-[#8e8ea0]">
            <span>
              NeuroDose Assist — Sistema de Decisão Posológica e Telemetria para Neurologia e
              Psiquiatria
            </span>
            <span>Spring Boot · MongoDB Atlas · Firebase Auth · LGPD</span>
          </footer>
        </section>
      </div>
    </>
  );
}
