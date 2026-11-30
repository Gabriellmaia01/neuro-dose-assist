import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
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
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { CatalogoComentariosLogin } from "./CatalogoComentariosLogin";

interface SecaoSobrePlataformaProps {
  aoVoltarParaLogin?: () => void;
  aoIrParaCadastro?: () => void;
}

const ETAPAS_FLUXO = [
  {
    id: "prontuario",
    numero: "01",
    tempo: "00:00 UTC / Prontuário",
    coordX: 54,
    coordY: 94,
    titulo: "Prontuário longitudinal, alergias e notas evolutivas",
    resumo:
      "Centralize condição principal, histórico clínico, alergias e prescrições ativas vinculadas ao catálogo em uma ficha rastreável.",
  },
  {
    id: "seguranca",
    anchorId: "motor-farmacologico",
    numero: "02",
    tempo: "+06:00 UTC / Janela segura",
    coordX: 168,
    coordY: 40,
    titulo: "Limites posológicos (mg), meia-vida (t½) e interações",
    resumo:
      "Confronta cada dose contra o intervalo mínimo e máximo do formulário padrão e sinaliza combinações leves, moderadas ou graves.",
  },
  {
    id: "analise",
    numero: "03",
    tempo: "+12:00 UTC / Pós-dose",
    coordX: 296,
    coordY: 48,
    titulo: "Registro pós-dose com escalas PHQ-2, GAD-2 e CGI-S",
    resumo:
      "Associa a tomada registrada ao humor, energia diurna, qualidade do sono e escalas psicométricas padronizadas.",
  },
  {
    id: "telemetria",
    numero: "04",
    tempo: "+7d a +30d UTC / Relatórios",
    coordX: 454,
    coordY: 44,
    titulo: "Telemetria semanal e exportação clínica em PDF ou CSV",
    resumo:
      "Acompanha curvas de eficácia por dosagem, agenda de retornos e exporta dossiês estruturados com log completo de auditoria.",
  },
] as const;

const MODULOS_ECOSSISTEMA = [
  {
    indice: "01",
    icon: LayoutDashboard,
    dominio: "Dashboard Clínico",
    titulo: "Visão imediata da carteira ativa",
    descricao:
      "Indicadores de pacientes ativos, aderência, eficácia média, curva de 7 dias e alertas prioritários logo após o acesso.",
    escopo: "Indicadores / Curva 7d / Alertas",
  },
  {
    indice: "02",
    icon: Stethoscope,
    dominio: "Pacientes e Notas",
    titulo: "Prontuário estruturado por consulta",
    descricao:
      "Ficha clínica com alergias monitoradas, medicações ativas vinculadas ao catálogo e caderno cronológico de evolução.",
    escopo: "Alergias / Prescrição ativa / Notas",
  },
  {
    indice: "03",
    icon: Calendar,
    dominio: "Agenda Médica",
    titulo: "Calendário mensal e fila diária",
    descricao:
      "Agendamento de consultas, retornos e exames sincronizado ao fuso da clínica, com atualização direta de comparecimento.",
    escopo: "Agendada / Confirmada / Concluída",
  },
  {
    indice: "04",
    icon: Pill,
    dominio: "Catálogo Farmacológico",
    titulo: "Formulário neuropsiquiátrico padrão",
    descricao:
      "Base pré-carregada de ISRS, IRSN, tricíclicos, antipsicóticos, estabilizadores e psicoestimulantes com meia-vida em horas.",
    escopo: "8 classes / Faixa em mg / t½ (h)",
  },
  {
    indice: "05",
    icon: ClipboardList,
    dominio: "Registrar Dose",
    titulo: "Fluxo guiado em três etapas",
    descricao:
      "Checagem imediata de interações medicamentosas, escalas PHQ-2, GAD-2 e CGI-S e síntese pós-dose registrada no prontuário.",
    escopo: "PHQ-2 / GAD-2 / CGI-S / Alertas",
  },
  {
    indice: "06",
    icon: History,
    dominio: "Histórico e Auditoria",
    titulo: "Linha do tempo e trilha de equipe",
    descricao:
      "Filtros combinados por paciente, período e categoria clínica, somados ao registro auditável de criações e alterações.",
    escopo: "Doses / Sintomas / Log clínico",
  },
  {
    indice: "07",
    icon: BarChart3,
    dominio: "Analytics e Relatórios",
    titulo: "Correlação longitudinal e dossiês",
    descricao:
      "Cruzamento de eficácia por dosagem, evolução de humor e sono e exportação direta em PDF clínico ou CSV (UTF-8).",
    escopo: "Tendência 30d / PDF / CSV",
  },
  {
    indice: "08",
    icon: Building2,
    dominio: "Clínica Multi-usuário",
    titulo: "Operação individual ou compartilhada",
    descricao:
      "Isolamento por conta ou compartilhamento controlado por clínica, com convites formais e papéis distintos de permissão.",
    escopo: "Proprietário / Admin / Membro",
  },
] as const;

function DetalheEtapaClinica({ etapaIndex }: { etapaIndex: number }) {
  if (etapaIndex === 0) {
    return (
      <div key="stage-0" className="rim-stage-pane">
        <div className="rim-stage-top">
          <div>
            <p className="rim-stage-title">Prontuário demonstrativo, 42{"\u00A0"}anos</p>
            <p className="rim-stage-sub">
              Transtorno depressivo maior em acompanhamento ambulatorial
            </p>
          </div>
          <span className="rim-status-live" role="status">
            <CheckCircle2 className="rim-icon-muted" aria-hidden="true" />
            <span>Ativo</span>
          </span>
        </div>

        <dl className="rim-dl">
          <div className="rim-dl-row">
            <dt>Prescrição vinculada</dt>
            <dd className="rim-measure">Venlafaxina 150 mg/dia</dd>
          </div>
          <div className="rim-dl-row">
            <dt>Alergias monitoradas</dt>
            <dd>Dipirona registrada em ficha</dd>
          </div>
          <div className="rim-dl-row">
            <dt>Notas evolutivas</dt>
            <dd>Cronologia vinculada por consulta</dd>
          </div>
        </dl>
      </div>
    );
  }

  if (etapaIndex === 1) {
    return (
      <div key="stage-1" className="rim-stage-pane">
        <div className="rim-stage-top">
          <div>
            <p className="rim-stage-title">Verificação de faixa terapêutica e meia-vida</p>
            <p className="rim-stage-sub">
              Conferência determinística entre dose mínima, dose máxima e t½
            </p>
          </div>
          <span className="rim-status-live" role="status">
            <CheckCircle2 className="rim-icon-muted" aria-hidden="true" />
            <span>Dentro da janela</span>
          </span>
        </div>

        <div className="rim-range-box">
          <div className="rim-range-Scale">
            <span>Mín 75 mg</span>
            <span className="rim-range-current">150 mg / t½ 11h</span>
            <span>Máx 225 mg</span>
          </div>
          <div className="rim-track" aria-hidden="true">
            <div className="rim-track-window" />
            <div className="rim-track-pin" />
          </div>
        </div>

        <div className="rim-dl-row">
          <dt className="flex items-center gap-2">
            <AlertTriangle className="rim-icon-signal" aria-hidden="true" />
            <span>Triagem de interações</span>
          </dt>
          <dd>Checagem serotoninérgica e sedativa ativa</dd>
        </div>
      </div>
    );
  }

  if (etapaIndex === 2) {
    return (
      <div key="stage-2" className="rim-stage-pane">
        <div className="rim-stage-top">
          <div>
            <p className="rim-stage-title">Resposta subjetiva e escalas clínicas</p>
            <p className="rim-stage-sub">
              Pontuações estruturadas registradas junto à administração da dose
            </p>
          </div>
          <span className="rim-status-live">Escalas PHQ-2, GAD-2 e CGI-S</span>
        </div>

        <div className="rim-meter-list">
          {[
            { label: "Estabilidade de humor (escala 1 a 5)", valor: "4 / 5", largura: "80%" },
            { label: "Energia diurna (escala 0 a 10)", valor: "7 / 10", largura: "70%" },
            { label: "Qualidade do sono (escala 0 a 10)", valor: "8 / 10", largura: "80%" },
          ].map((metrica) => (
            <div key={metrica.label} className="rim-meter-row">
              <div className="rim-meter-head">
                <span>{metrica.label}</span>
                <span className="rim-meter-val">{metrica.valor}</span>
              </div>
              <div className="rim-meter-bar" aria-hidden="true">
                <div className="rim-meter-fill" style={{ width: metrica.largura }} />
              </div>
            </div>
          ))}
        </div>

        <div className="rim-dl-row">
          <dt>Registro pós-dose</dt>
          <dd className="rim-measure">Amostra ilustrativa sem efeitos adversos</dd>
        </div>
      </div>
    );
  }

  return (
    <div key="stage-3" className="rim-stage-pane">
      <div className="rim-stage-top">
        <div>
          <p className="rim-stage-title">Série de 7 dias e exportação documental</p>
          <p className="rim-stage-sub">
            Curva demonstrativa pronta para revisão clínica ou encaminhamento
          </p>
        </div>
        <span className="rim-status-live rim-status-live--signal">
          <FileText className="rim-icon-signal" aria-hidden="true" />
          <span>Arquivos PDF e CSV</span>
        </span>
      </div>

      <div className="rim-range-box">
        <div className="rim-bars-7d" aria-hidden="true">
          {[56, 68, 64, 80, 76, 88, 84].map((altura, idx) => (
            <div key={idx} className="rim-bar-col">
              <div
                className={cn("rim-bar-rect", idx === 5 && "is-peak")}
                style={{ height: `${Math.round(altura * 0.6)}px` }}
              />
              <span className="rim-bar-day">D{idx + 1}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rim-dl-row">
        <dt>Trilha de auditoria</dt>
        <dd>Rastreável por profissional e clínica</dd>
      </div>
    </div>
  );
}

/**
 * SecaoSobrePlataforma — Vitrine técnica do NeuroDose Assist no tema Hallmark Rim:
 * diagrama farmacocinético com eixo UTC, carrossel Embla de 8 módulos, governança médica e
 * marquee duplo de protocolos farmacológicos reais.
 */
export function SecaoSobrePlataforma(_props: SecaoSobrePlataformaProps) {
  const [etapaAtiva, setEtapaAtiva] = useState(0);

  const stageTabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const chapterRefs = useRef<(HTMLLIElement | null)[]>([]);

  const selecionarEtapa = (
    idx: number,
    opcoes?: { rolarNoMobile?: boolean; focarAba?: boolean }
  ) => {
    setEtapaAtiva(idx);
    if (opcoes?.focarAba) {
      stageTabRefs.current[idx]?.focus();
    }
    if (opcoes?.rolarNoMobile && typeof window !== "undefined" && window.innerWidth < 960) {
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

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const chapterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) {
              setEtapaAtiva(idx);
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

    return () => {
      chapterObserver.disconnect();
    };
  }, []);

  const etapaCorrente = ETAPAS_FLUXO[etapaAtiva];

  return (
    <div>
      {/* FAIXA 1: Fluxo Clínico e Diagrama Farmacocinético */}
      <section
        id="sobre-plataforma"
        aria-labelledby="titulo-fluxo-clinico"
        className="rim-section rim-section--band"
      >
        <div className="rim-container">
          <div className="rim-section-head">
            <h2 id="titulo-fluxo-clinico">
              Da prescrição validada à telemetria longitudinal.
            </h2>
            <p className="rim-section-intro">
              Quatro etapas encadeadas conectam o prontuário individual aos limites seguros do
              catálogo farmacológico e às escalas pós-dose.
            </p>
          </div>

          <div className="rim-stage-layout">
            <div className="rim-stage-pin">
              <div id="palco-etapas" className="rim-well rim-ticks">
                <div className="rim-stage-header">
                  <div
                    className="rim-tablist"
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
                          className="rim-tab-step"
                        >
                          {etapa.numero}
                        </button>
                      );
                    })}
                  </div>

                  <span className="rim-stage-window-label">{etapaCorrente.tempo}</span>
                </div>

                {/* Diagrama farmacocinético em eixo UTC (Rim § Range) */}
                <div className="rim-pk-frame">
                  <svg
                    viewBox="0 0 500 116"
                    className="rim-pk-svg"
                    role="img"
                    aria-label={`Diagrama farmacocinético na etapa ${etapaCorrente.numero}: ${etapaCorrente.tempo}`}
                  >
                    <rect
                      id="sx-pk-window"
                      x="28"
                      y="24"
                      width="452"
                      height="48"
                      className="rim-pk-window"
                    />
                    <line
                      x1="28"
                      y1="24"
                      x2="480"
                      y2="24"
                      className="rim-pk-bound-hi"
                    />
                    <line
                      x1="28"
                      y1="72"
                      x2="480"
                      y2="72"
                      className="rim-pk-bound-lo"
                    />

                    <text x="2" y="28" className="rim-pk-axis-label">
                      Máx
                    </text>
                    <text x="2" y="76" className="rim-pk-axis-label">
                      Mín
                    </text>

                    <path
                      id="sx-pk-line"
                      d="M 54 94 C 98 94, 122 36, 168 40 C 218 44, 246 66, 296 48 C 348 30, 400 54, 454 44"
                      className="rim-pk-curve"
                    />

                    {ETAPAS_FLUXO.map((ponto, idx) => (
                      <circle
                        key={ponto.id}
                        cx={ponto.coordX}
                        cy={ponto.coordY}
                        r="3.5"
                        className={cn("rim-pk-dot", idx <= etapaAtiva && "is-reached")}
                      />
                    ))}

                    <g
                      className="rim-pk-pin"
                      style={{
                        transform: `translate(${etapaCorrente.coordX}px, ${etapaCorrente.coordY}px)`,
                      }}
                    >
                      <circle r="10" className="rim-pk-pin-halo" />
                      <circle r="4.5" className="rim-pk-pin-core" />
                    </g>

                    <g className="rim-pk-axis-label">
                      <text x="34" y="110">00:00 UTC</text>
                      <text x="142" y="110">+06:00 UTC</text>
                      <text x="266" y="110">+12:00 UTC</text>
                      <text x="416" y="110">+7d UTC</text>
                    </g>
                  </svg>
                </div>

                <div
                  id="painel-palco-etapa"
                  role="tabpanel"
                  aria-labelledby={`stage-tab-${etapaCorrente.numero}`}
                >
                  <DetalheEtapaClinica etapaIndex={etapaAtiva} />
                </div>
              </div>
            </div>

            <ol className="rim-chapters">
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
                    className={cn("rim-chapter", ativa && "is-active")}
                  >
                    <div className="rim-chapter-row">
                      <span className="rim-chapter-num">{etapa.numero}</span>

                      <div className="rim-chapter-body">
                        <h3>
                          <button
                            type="button"
                            aria-current={ativa ? "step" : undefined}
                            onClick={(e) => { e.stopPropagation(); selecionarEtapa(idx, { rolarNoMobile: true }); }}
                            className="rim-chapter-btn"
                          >
                            {etapa.titulo}
                          </button>
                        </h3>

                        <p className="rim-chapter-desc">{etapa.resumo}</p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* FAIXA 2: Carrossel Embla com todos os 8 módulos clínicos */}
      <section
        id="modulos-clinicos"
        aria-labelledby="titulo-modulos-clinicos"
        className="rim-section"
      >
        <div className="rim-container">
          <Carousel
            opts={{
              align: "start",
            }}
            className="w-full"
            aria-label="Carrossel de ferramentas clínicas"
          >
            <div className="rim-carousel-toolbar">
              <div className="flex flex-col gap-3">
                <h2 id="titulo-modulos-clinicos">
                  Todas as ferramentas clínicas em uma única plataforma.
                </h2>
                <p className="rim-section-intro">
                  Oito módulos operacionais sobre a mesma base de prontuários, formulário
                  farmacológico, escalas e permissões de clínica.
                </p>
              </div>

              <div className="rim-carousel-controls">
                <CarouselPrevious
                  aria-label="Módulo anterior"
                  className="rim-carousel-arrow"
                />
                <CarouselNext
                  aria-label="Próximo módulo"
                  className="rim-carousel-arrow"
                />
              </div>
            </div>

            <CarouselContent className="-ml-4">
              {MODULOS_ECOSSISTEMA.map((modulo) => (
                <CarouselItem
                  key={modulo.indice}
                  className="pl-4 basis-[85%] sm:basis-1/2 lg:basis-1/3"
                >
                  <article className="rim-module-card">
                    <div className="rim-module-top">
                      <div className="rim-module-meta">
                        <span className="rim-module-domain">
                          <span className="rim-module-idx">{modulo.indice}</span>
                          <span>{modulo.dominio}</span>
                        </span>
                        <modulo.icon
                          className="rim-icon-muted"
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
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </div>
      </section>

      {/* FAIXA 3: Governança Clínica e Conformidade LGPD */}
      <section
        id="governanca-clinica"
        aria-labelledby="titulo-governanca-clinica"
        className="rim-section"
      >
        <div className="rim-container">
          <div className="rim-gov-copy">
            <h2 id="titulo-governanca-clinica">
              Suporte tecnológico projetado para fortalecer o julgamento médico.
            </h2>
            <p className="rim-gov-body">
              O NeuroDose Assist organiza posologia, escalas e histórico clínico sob isolamento de
              dados compatível com a LGPD. Análises farmacocinéticas e alertas de interação atuam
              como instrumentos de conferência e jamais substituem a avaliação presencial nem a
              autonomia de prescrição do médico habilitado.
            </p>
          </div>
        </div>
      </section>

      {/* FAIXA FINAL: Catálogo animado de protocolos farmacológicos reais (duas filas em direções opostas) */}
      <CatalogoComentariosLogin />

      <footer className="rim-footer">
        <div className="rim-container rim-footer-inner">
          <span>
            NeuroDose Assist: sistema de decisão posológica e telemetria para neurologia e
            psiquiatria.
          </span>
          <span>Autenticação JWT RS256, isolamento por clínica e conformidade LGPD.</span>
        </div>
      </footer>
    </div>
  );
}
