import {
  Sparkles,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  Loader2,
  CheckCircle2,
  RefreshCw,
  TrendingUp,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AiDataConfidence, AiDosageNarrative, AiTriageLevel } from "@/services/aiService";

interface CardParecerIAProps {
  parecer: AiDosageNarrative | undefined;
  carregando: boolean;
  erro: string | null;
  salvoNoHistorico: boolean;
  onGerarParecer: () => void;
  onRegenerarParecer?: () => void;
}

const TRIAGE_META: Record<
  AiTriageLevel,
  { label: string; dot: string; badge: string }
> = {
  rotina: {
    label: "Triagem: Rotina",
    dot: "bg-[var(--nd-success)]",
    badge: "border-[var(--nd-success)]/30 bg-[var(--nd-success)]/10 text-[var(--nd-success)]",
  },
  atencao: {
    label: "Triagem: Atenção",
    dot: "bg-[var(--nd-warning)]",
    badge: "border-[var(--nd-warning)]/30 bg-[var(--nd-warning)]/10 text-[var(--nd-warning)]",
  },
  prioritario: {
    label: "Triagem: Prioritário",
    dot: "bg-[var(--nd-danger)]",
    badge: "border-[var(--nd-danger)]/30 bg-[var(--nd-danger)]/10 text-[var(--nd-danger)]",
  },
};

const CONFIDENCE_LABELS: Record<AiDataConfidence, string> = {
  alta: "Confiança dos dados: alta",
  media: "Confiança dos dados: média",
  baixa: "Confiança dos dados: baixa",
};

/**
 * Card editorial de nível único (sem cards aninhados) para parecer clínico neuropsiquiátrico v2.
 * Compatível com Impeccable: sem texto de corpo em caixa alta, largura de leitura <= 65ch, fontes >= 12px.
 */
export function CardParecerIA({
  parecer,
  carregando,
  erro,
  salvoNoHistorico,
  onGerarParecer,
  onRegenerarParecer,
}: CardParecerIAProps) {
  const triage = parecer?.triageLevel ? TRIAGE_META[parecer.triageLevel] : null;
  const confidenceLabel = parecer?.confidence ? CONFIDENCE_LABELS[parecer.confidence] : null;

  return (
    <section
      aria-label="Parecer complementar por inteligência artificial"
      className="nd-card p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-[var(--nd-text)]">
              <Sparkles className="w-4 h-4 shrink-0 text-[var(--nd-primary)]" aria-hidden="true" />
              <span>Parecer complementar (IA clínica)</span>
            </h3>
            {triage && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold",
                  triage.badge
                )}
              >
                <span className={cn("w-2 h-2 rounded-full", triage.dot)} aria-hidden="true" />
                {triage.label}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[var(--nd-text-secondary)] mt-1 leading-relaxed max-w-[65ch]">
            Síntese neuropsiquiátrica sob demanda fundamentada em regras farmacológicas verificadas e dados clínicos anonimizados (LGPD).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nd-border)] bg-[var(--nd-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--nd-text-secondary)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--nd-success)] shrink-0" aria-hidden="true" />
            Sem PII
          </span>

          {!parecer && !carregando && (
            <Button
              type="button"
              variant="default"
              onClick={onGerarParecer}
              className="h-10"
            >
              <Sparkles className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Gerar parecer complementar com IA
            </Button>
          )}

          {parecer && !carregando && onRegenerarParecer && (
            <Button
              type="button"
              variant="outline"
              onClick={onRegenerarParecer}
              className="h-9"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Atualizar parecer
            </Button>
          )}
        </div>
      </div>

      {carregando && (
        <div
          role="status"
          aria-live="polite"
          className="pt-4 border-t border-[var(--nd-border)] space-y-3"
        >
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--nd-text-secondary)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--nd-primary)]" aria-hidden="true" />
            <span>Avaliando histórico longitudinal e regras neuropsiquiátricas...</span>
          </div>
          <div className="space-y-2 max-w-[65ch]">
            <div className="nd-skeleton h-4 w-full rounded-md" />
            <div className="nd-skeleton h-4 w-5/6 rounded-md" />
            <div className="nd-skeleton h-4 w-2/3 rounded-md" />
          </div>
        </div>
      )}

      {!carregando && erro && (
        <div
          role="alert"
          className="pt-4 border-t border-[var(--nd-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle
              className="w-4 h-4 text-[var(--nd-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-[13px] text-[var(--nd-text-secondary)] leading-relaxed max-w-[65ch]">
              <p className="font-medium text-[var(--nd-text)]">
                Parecer de IA indisponível no momento
              </p>
              <p className="mt-0.5">{erro}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onGerarParecer}
            className="h-9 shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
            Tentar novamente
          </Button>
        </div>
      )}

      {!carregando && parecer && (
        <div className="pt-5 border-t border-[var(--nd-border)] space-y-5">
          {/* Resumo + Racional Farmacológico */}
          <div className="border-l-2 border-[var(--nd-primary)] pl-4 space-y-3">
            <div>
              <h4 className="text-[13px] font-semibold text-[var(--nd-text-secondary)]">
                Resumo clínico
              </h4>
              <p className="text-[14px] leading-relaxed text-[var(--nd-text)] mt-1 max-w-[65ch]">
                {parecer.summary}
              </p>
            </div>

            {parecer.pharmacologicalRationale && (
              <div>
                <h4 className="text-[13px] font-semibold text-[var(--nd-text-secondary)]">
                  Racional farmacológico
                </h4>
                <p className="text-[13px] leading-relaxed text-[var(--nd-text-secondary)] mt-1 max-w-[65ch]">
                  {parecer.pharmacologicalRationale}
                </p>
              </div>
            )}

            {parecer.longitudinalTrend && (
              <div className="flex items-start gap-2 pt-1 text-[13px] text-[var(--nd-text)] max-w-[65ch]">
                <TrendingUp
                  className="w-4 h-4 text-[var(--nd-primary)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  <span className="font-semibold">Evolução longitudinal: </span>
                  {parecer.longitudinalTrend}
                </p>
              </div>
            )}
          </div>

          {/* Pontos de Atenção + Monitoramento (exames/escalas) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--nd-border)]">
            {parecer.clinicalHighlights.length > 0 && (
              <div>
                <h4 className="text-[13px] font-semibold text-[var(--nd-text)] mb-2.5">
                  Pontos de atenção clínicos
                </h4>
                <ul className="space-y-2 text-[13px] text-[var(--nd-text)] leading-relaxed max-w-[60ch]">
                  {parecer.clinicalHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--nd-primary)] mt-2 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {parecer.monitoringSuggestions.length > 0 && (
              <div>
                <h4 className="text-[13px] font-semibold text-[var(--nd-text)] mb-2.5">
                  Monitoramento sugerido (exames e escalas)
                </h4>
                <ul className="space-y-2 text-[13px] text-[var(--nd-text)] leading-relaxed max-w-[60ch]">
                  {parecer.monitoringSuggestions.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[var(--nd-success)] mt-2 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Perguntas para a próxima consulta */}
          {parecer.questionsForConsultation && parecer.questionsForConsultation.length > 0 && (
            <div className="pt-4 border-t border-[var(--nd-border)]">
              <h4 className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--nd-text)] mb-2.5">
                <HelpCircle className="w-4 h-4 text-[var(--nd-primary)] shrink-0" aria-hidden="true" />
                <span>Perguntas sugeridas para a próxima consulta</span>
              </h4>
              <ul className="space-y-1.5 text-[13px] text-[var(--nd-text-secondary)] leading-relaxed max-w-[65ch]">
                {parecer.questionsForConsultation.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-semibold text-[var(--nd-text)] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Base de evidência + Confiança */}
          {((parecer.evidenceBasis && parecer.evidenceBasis.length > 0) || confidenceLabel) && (
            <div className="pt-4 border-t border-[var(--nd-border)] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] font-medium text-[var(--nd-text-secondary)] mr-1">
                  Base de evidência:
                </span>
                {(parecer.evidenceBasis || []).map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-md border border-[var(--nd-border)] bg-[var(--nd-bg)] px-2 py-0.5 text-[12px] text-[var(--nd-text-secondary)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {confidenceLabel && (
                <span className="text-[12px] font-medium text-[var(--nd-text-secondary)]">
                  {confidenceLabel}
                </span>
              )}
            </div>
          )}

          {/* Rodapé legal + metadados */}
          <div className="pt-4 border-t border-[var(--nd-border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[12px] text-[var(--nd-text-secondary)]">
            <p className="leading-relaxed max-w-[62ch]">{parecer.disclaimer}</p>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {salvoNoHistorico && (
                <span className="inline-flex items-center gap-1 text-[var(--nd-success)] font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Salvo no histórico
                </span>
              )}
              <span className="font-mono text-[12px] text-[var(--nd-text-secondary)]">
                {parecer.model}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
