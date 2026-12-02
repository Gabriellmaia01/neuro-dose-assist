import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CardParecerIA } from "@/components/dose/CardParecerIA";

describe("CardParecerIA", () => {
  it("exibe CTA sob demanda no estado inicial e dispara callback ao clicar", () => {
    const onGerar = vi.fn();
    render(
      <CardParecerIA
        parecer={undefined}
        carregando={false}
        erro={null}
        salvoNoHistorico={false}
        onGerarParecer={onGerar}
      />
    );

    const button = screen.getByRole("button", {
      name: /gerar parecer complementar com ia/i,
    });
    fireEvent.click(button);
    expect(onGerar).toHaveBeenCalledTimes(1);
  });

  it("exibe parecer neuropsiquiátrico v2 completo e aciona regeneração manual", () => {
    const onRegenerar = vi.fn();
    render(
      <CardParecerIA
        parecer={{
          summary: "Dose compatível com faixa terapêutica.",
          pharmacologicalRationale: "IRSN com ação noradrenérgica em 150mg.",
          longitudinalTrend: "Humor em melhora (atual 4/5 vs média prévia 2.5/5).",
          clinicalHighlights: ["Sem interações graves identificadas"],
          monitoringSuggestions: ["Monitorar pressão arterial (PA) e FC"],
          questionsForConsultation: ["Houve alterações de sono ou agitação?"],
          evidenceBasis: ["Classe IRSN (PA/FC)", "Titulação rápida"],
          triageLevel: "atencao",
          confidence: "alta",
          model: "nvidia/nemotron-3.5-lightning:free",
          disclaimer: "Apoio à decisão clínica.",
          generatedAt: "2026-12-02T04:00:00Z",
        }}
        carregando={false}
        erro={null}
        salvoNoHistorico={true}
        onGerarParecer={vi.fn()}
        onRegenerarParecer={onRegenerar}
      />
    );

    expect(screen.getByText("Triagem: Atenção")).toBeInTheDocument();
    expect(screen.getByText("Confiança dos dados: alta")).toBeInTheDocument();
    expect(screen.getByText("Dose compatível com faixa terapêutica.")).toBeInTheDocument();
    expect(screen.getByText("IRSN com ação noradrenérgica em 150mg.")).toBeInTheDocument();
    expect(screen.getByText(/Humor em melhora/i)).toBeInTheDocument();
    expect(screen.getByText("Houve alterações de sono ou agitação?")).toBeInTheDocument();
    expect(screen.getByText("Classe IRSN (PA/FC)")).toBeInTheDocument();
    expect(screen.getByText("Salvo no histórico")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /atualizar parecer/i }));
    expect(onRegenerar).toHaveBeenCalledTimes(1);
  });

  it("exibe fallback não-bloqueante em caso de erro 429/timeout", () => {
    const onRetry = vi.fn();
    render(
      <CardParecerIA
        parecer={undefined}
        carregando={false}
        erro="Limite temporário atingido."
        salvoNoHistorico={false}
        onGerarParecer={onRetry}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Limite temporário atingido.");
    fireEvent.click(screen.getByRole("button", { name: /tentar novamente/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
