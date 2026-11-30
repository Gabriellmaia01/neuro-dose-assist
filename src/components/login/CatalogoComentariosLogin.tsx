import { memo, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Marquee } from "@/components/ui/marquee";

interface ProtocoloClinicoReal {
  nome: string;
  classe: string;
  parametro: string;
  tipo: "janela" | "alerta";
  resumo: string;
}

/**
 * Protocolos reais extraídos diretamente de src/services/standardFormulary.ts
 * e src/services/drugInteractions.ts (zero depoimentos fictícios — Gate 46a).
 */
const PROTOCOLOS_REAIS: readonly ProtocoloClinicoReal[] = [
  {
    nome: "Sertralina",
    classe: "ISRS",
    parametro: "50 a 200 mg/dia / t½ 26h",
    tipo: "janela",
    resumo:
      "Janela diária validada no formulário padrão com bloqueio automático de associação junto a inibidores da MAO.",
  },
  {
    nome: "Venlafaxina",
    classe: "IRSN",
    parametro: "75 a 225 mg/dia / t½ 11h",
    tipo: "janela",
    resumo:
      "Monitoramento de meia-vida curta e orientação clínica para controle pressórico em doses acima de 150 mg/dia.",
  },
  {
    nome: "Carbonato de Lítio",
    classe: "Estabilizador",
    parametro: "600 a 1200 mg/dia / t½ 24h",
    tipo: "alerta",
    resumo:
      "Índice terapêutico estreito com alerta grave para anti-inflamatórios não esteroides e diuréticos tiazídicos.",
  },
  {
    nome: "Lamotrigina",
    classe: "Anticonvulsivante",
    parametro: "100 a 200 mg/dia / t½ 29h",
    tipo: "janela",
    resumo:
      "Controle de titulação gradual e sinalização imediata de ajuste quando prescrita junto ao valproato.",
  },
  {
    nome: "IMAO + ISRS ou IRSN",
    classe: "Interação grave",
    parametro: "Risco serotoninérgico",
    tipo: "alerta",
    resumo:
      "Regra determinística de segurança que exige período de lavagem farmacológica entre princípios ativos incompatíveis.",
  },
  {
    nome: "Clonazepam + Opioide",
    classe: "Interação grave",
    parametro: "0.5 a 4 mg/dia / t½ 35h",
    tipo: "alerta",
    resumo:
      "Alerta prioritário para depressão aditiva do sistema nervoso central e vigilância respiratória antes do registro.",
  },
  {
    nome: "Quetiapina",
    classe: "Antipsicótico atípico",
    parametro: "150 a 800 mg/dia / t½ 7h",
    tipo: "janela",
    resumo:
      "Acompanhamento integrado de sedação residual, qualidade do sono e evolução clínica em 7 e 30 dias.",
  },
  {
    nome: "PHQ-2, GAD-2 e CGI-S",
    classe: "Escalas pós-dose",
    parametro: "0 a 6 pts / 1 a 7 pts",
    tipo: "janela",
    resumo:
      "Rastreamento psicométrico de humor deprimido, ansiedade e gravidade global acoplado à curva posológica.",
  },
] as const;

const PRIMEIRA_FILA = PROTOCOLOS_REAIS.slice(0, PROTOCOLOS_REAIS.length / 2);
const SEGUNDA_FILA = PROTOCOLOS_REAIS.slice(PROTOCOLOS_REAIS.length / 2);

function CartaoProtocolo({
  nome,
  classe,
  parametro,
  tipo,
  resumo,
}: ProtocoloClinicoReal) {
  return (
    <figure className="sx-review-card">
      <div className="rim-protocol-head">
        <figcaption className="rim-protocol-name">{nome}</figcaption>
        <span
          className={cn(
            "rim-protocol-code",
            tipo === "janela" && "rim-protocol-code--window"
          )}
        >
          {classe}
        </span>
      </div>

      <p className="rim-protocol-spec">{parametro}</p>
      <p className="rim-protocol-body">{resumo}</p>
    </figure>
  );
}

/**
 * CatalogoComentariosLogin — Duas faixas animadas em direções opostas (Marquee + reverse)
 * exibindo regras reais do motor farmacológico NeuroDose, com pausa em hover/foco,
 * botão visível e suspensão automática fora do viewport via IntersectionObserver.
 */
export const CatalogoComentariosLogin = memo(function CatalogoComentariosLogin() {
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const secaoRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = secaoRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisivel(entry ? entry.isIntersecting : true);
      },
      { threshold: 0.02 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const faixaRetida = pausado || !visivel;

  return (
    <section
      ref={secaoRef}
      id="comentarios-clinicos"
      aria-labelledby="titulo-comentarios-clinicos"
      className="rim-section rim-section--band"
    >
      <div className="rim-container">
        <div className="rim-carousel-toolbar">
          <div className="flex flex-col gap-3">
            <h2 id="titulo-comentarios-clinicos">
              Parâmetros ativos no motor farmacológico.
            </h2>
            <p className="rim-section-intro">
              Recorte real de janelas posológicas, meias-vidas plasmáticas e alertas de interação
              verificados a cada prescrição.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPausado((prev) => !prev)}
            aria-pressed={pausado}
            className="rim-btn rim-btn--sm"
          >
            {pausado ? "Retomar faixa" : "Pausar faixa"}
          </button>
        </div>
      </div>

      <div
        className="rim-marquee-stage"
        aria-label="Catálogo animado de parâmetros clínicos"
      >
        <Marquee
          pauseOnHover
          className={cn("[--duration:36s]", faixaRetida && "sx-marquee-held")}
        >
          {PRIMEIRA_FILA.map((item) => (
            <CartaoProtocolo key={item.nome} {...item} />
          ))}
        </Marquee>

        <Marquee
          reverse
          pauseOnHover
          className={cn("[--duration:40s]", faixaRetida && "sx-marquee-held")}
        >
          {SEGUNDA_FILA.map((item) => (
            <CartaoProtocolo key={item.nome} {...item} />
          ))}
        </Marquee>

        <div aria-hidden="true" className="rim-marquee-fade-l" />
        <div aria-hidden="true" className="rim-marquee-fade-r" />
      </div>
    </section>
  );
});
