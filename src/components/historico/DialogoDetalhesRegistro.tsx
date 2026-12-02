import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { PostDoseInsightCard } from "@/components/dashboard/PostDoseInsightCard";
import { Clock } from "lucide-react";
import { ItemHistorico, formatadorDataHoraLongo } from "@/lib/tiposHistorico";

/**
 * Modal com detalhes completos de um registro selecionado.
 * Princípio SOLID:
 *  - Responsabilidade Única (S): apenas exibição de detalhes em modal
 *  - Segregação de Interfaces (I): recebe item selecionado e callback de fechar
 */

interface PropriedadesDialogo {
  itemSelecionado: ItemHistorico | null;
  onFechar: () => void;
}

export function DialogoDetalhesRegistro({
  itemSelecionado,
  onFechar,
}: PropriedadesDialogo) {
  return (
    <Dialog
      open={!!itemSelecionado}
      onOpenChange={(aberto) => !aberto && onFechar()}
    >
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        {itemSelecionado && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock
                  className="w-5 h-5 text-primary"
                  aria-hidden="true"
                />
                Detalhes do Registro
              </DialogTitle>
              <DialogDescription>
                {formatadorDataHoraLongo.format(
                  new Date(itemSelecionado.timestamp)
                )}
              </DialogDescription>
            </DialogHeader>

            {/* Paciente e Medicamento */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Paciente
                </p>
                <p className="mt-1 font-semibold">
                  {itemSelecionado.patientName}
                </p>
              </div>
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Medicamento & Dose
                </p>
                <p className="mt-1 font-semibold">
                  {itemSelecionado.medicationName} •{" "}
                  <span className="tabular-nums">
                    {itemSelecionado.doseAmount}mg
                  </span>
                </p>
              </div>
            </div>

            {/* Estado Subjetivo */}
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Estado Subjetivo
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {typeof itemSelecionado.subjectiveState?.mood === "number" && (
                  <Badge variant="outline" className="bg-secondary/50">
                    Humor:{" "}
                    <span className="ml-1 font-semibold tabular-nums">
                      {itemSelecionado.subjectiveState.mood}/5
                    </span>
                  </Badge>
                )}
                {typeof itemSelecionado.subjectiveState?.energy ===
                  "number" && (
                    <Badge variant="outline" className="bg-secondary/50">
                      Energia:{" "}
                      <span className="ml-1 font-semibold tabular-nums">
                        {itemSelecionado.subjectiveState.energy}/10
                      </span>
                    </Badge>
                  )}
                {typeof itemSelecionado.subjectiveState?.sleep === "number" && (
                  <Badge variant="outline" className="bg-secondary/50">
                    Sono:{" "}
                    <span className="ml-1 font-semibold tabular-nums">
                      {itemSelecionado.subjectiveState.sleep}/10
                    </span>
                  </Badge>
                )}
                {typeof itemSelecionado.subjectiveState?.phq2Score === "number" && (
                  <Badge variant="outline" className="bg-secondary/50">
                    PHQ-2:{" "}
                    <span className="ml-1 font-semibold tabular-nums">
                      {itemSelecionado.subjectiveState.phq2Score}/6
                    </span>
                  </Badge>
                )}
                {typeof itemSelecionado.subjectiveState?.gad2Score === "number" && (
                  <Badge variant="outline" className="bg-secondary/50">
                    GAD-2:{" "}
                    <span className="ml-1 font-semibold tabular-nums">
                      {itemSelecionado.subjectiveState.gad2Score}/6
                    </span>
                  </Badge>
                )}
                {typeof itemSelecionado.subjectiveState?.cgiSeverity === "number" && (
                  <Badge variant="outline" className="bg-secondary/50">
                    CGI-S:{" "}
                    <span className="ml-1 font-semibold tabular-nums">
                      {itemSelecionado.subjectiveState.cgiSeverity}/7
                    </span>
                  </Badge>
                )}
              </div>
              {itemSelecionado.subjectiveState?.effects && (
                <p className="mt-3 text-sm text-muted-foreground break-words">
                  <span className="font-semibold text-foreground/80">
                    Efeitos:
                  </span>{" "}
                  {itemSelecionado.subjectiveState.effects}
                </p>
              )}
            </div>

            {/* Análise */}
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Análise
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {typeof itemSelecionado.analysis?.efficacyPrediction ===
                  "number" && (
                    <Badge
                      variant="outline"
                      className="bg-success/10 text-success border-success/20"
                    >
                      Eficácia prevista:{" "}
                      <span className="ml-1 font-semibold tabular-nums">
                        {itemSelecionado.analysis.efficacyPrediction}%
                      </span>
                    </Badge>
                  )}
              </div>
              {itemSelecionado.analysis?.recommendation && (
                <p className="mt-3 text-sm break-words">
                  <span className="font-semibold">Recomendação:</span>{" "}
                  {itemSelecionado.analysis.recommendation}
                </p>
              )}
              {itemSelecionado.analysis?.riskAssessment?.length ? (
                <div className="mt-3">
                  <p className="text-sm font-semibold">Risco</p>
                  <ul className="mt-2 space-y-2">
                    {itemSelecionado.analysis.riskAssessment.map((r, idx) => (
                      <li
                        key={`${r.category}-${idx}`}
                        className="text-sm text-muted-foreground break-words"
                      >
                        <span className="font-semibold text-foreground/80">
                          {r.category}:
                        </span>{" "}
                        {r.level} — {r.description}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {/* Insights Pós-Dose */}
            {itemSelecionado.analysis?.postDoseInsights &&
              itemSelecionado.analysis.postDoseInsights.length > 0 && (
                <div className="rounded-xl border bg-card p-4">
                  <PostDoseInsightCard
                    insights={itemSelecionado.analysis.postDoseInsights}
                    compact
                  />
                </div>
              )}

            {/* Parecer Complementar de IA salvo no histórico */}
            {itemSelecionado.analysis?.aiNarrative && (
              <div className="rounded-xl border bg-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-primary">
                      Parecer complementar (IA)
                    </p>
                    {itemSelecionado.analysis.aiNarrative.triageLevel && (
                      <Badge variant="outline" className="text-xs capitalize">
                        Triagem: {itemSelecionado.analysis.aiNarrative.triageLevel}
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {itemSelecionado.analysis.aiNarrative.model}
                  </span>
                </div>
                <p className="text-sm leading-relaxed max-w-[65ch]">
                  {itemSelecionado.analysis.aiNarrative.summary}
                </p>
                {itemSelecionado.analysis.aiNarrative.pharmacologicalRationale && (
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-[65ch]">
                    <span className="font-semibold text-foreground/80">
                      Racional farmacológico:
                    </span>{" "}
                    {itemSelecionado.analysis.aiNarrative.pharmacologicalRationale}
                  </p>
                )}
                {itemSelecionado.analysis.aiNarrative.longitudinalTrend && (
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-[65ch]">
                    <span className="font-semibold text-foreground/80">
                      Evolução longitudinal:
                    </span>{" "}
                    {itemSelecionado.analysis.aiNarrative.longitudinalTrend}
                  </p>
                )}
                {itemSelecionado.analysis.aiNarrative.clinicalHighlights?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground/80">
                      Pontos de atenção
                    </p>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                      {itemSelecionado.analysis.aiNarrative.clinicalHighlights.map((h, idx) => (
                        <li key={idx}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {itemSelecionado.analysis.aiNarrative.monitoringSuggestions?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-foreground/80">
                      Monitoramento sugerido
                    </p>
                    <ul className="mt-1.5 list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                      {itemSelecionado.analysis.aiNarrative.monitoringSuggestions.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {itemSelecionado.analysis.aiNarrative.questionsForConsultation &&
                  itemSelecionado.analysis.aiNarrative.questionsForConsultation.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-foreground/80">
                        Perguntas sugeridas para a próxima consulta
                      </p>
                      <ul className="mt-1.5 list-disc pl-4 space-y-1 text-sm text-muted-foreground">
                        {itemSelecionado.analysis.aiNarrative.questionsForConsultation.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                <p className="text-xs text-muted-foreground pt-2 border-t max-w-[65ch]">
                  {itemSelecionado.analysis.aiNarrative.disclaimer}
                </p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
