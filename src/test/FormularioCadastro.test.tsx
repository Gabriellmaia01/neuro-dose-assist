import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FormularioCadastro } from "@/components/login/FormularioCadastro";

describe("FormularioCadastro com botão deslizável líquido", () => {
  it("renderiza campos de e-mail/senha e o controle deslizável de criação de conta", async () => {
    render(
      <FormularioCadastro
        email=""
        senha=""
        carregando={false}
        aoMudarEmail={vi.fn()}
        aoMudarSenha={vi.fn()}
        aoEnviar={vi.fn((e) => e.preventDefault())}
      />
    );

    expect(screen.getByLabelText("E-mail profissional")).toBeInTheDocument();
    expect(screen.getByLabelText("Chave de acesso")).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Criar conta profissional" }, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(screen.getByText("Deslize para criar conta")).toBeInTheDocument();
  });

  it("aciona o envio quando o formulário é válido e o usuário confirma via teclado", async () => {
    const aoEnviar = vi.fn((e) => e.preventDefault());

    render(
      <FormularioCadastro
        email="medico@clinica.med.br"
        senha="segura123"
        carregando={false}
        aoMudarEmail={vi.fn()}
        aoMudarSenha={vi.fn()}
        aoEnviar={aoEnviar}
      />
    );

    const slider = await screen.findByRole("button", { name: "Criar conta profissional" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });

    expect(aoEnviar).toHaveBeenCalledTimes(1);
  });

  it("não envia quando o formulário está incompleto, exibe erro inline e foca o primeiro campo inválido", async () => {
    const aoEnviar = vi.fn((e) => e.preventDefault());

    render(
      <FormularioCadastro
        email=""
        senha="123"
        carregando={false}
        aoMudarEmail={vi.fn()}
        aoMudarSenha={vi.fn()}
        aoEnviar={aoEnviar}
      />
    );

    const slider = await screen.findByRole("button", { name: "Criar conta profissional" });
    fireEvent.keyDown(slider, { key: "Enter" });

    expect(aoEnviar).not.toHaveBeenCalled();
    const campoEmail = screen.getByLabelText("E-mail profissional");
    expect(campoEmail).toHaveAttribute("aria-invalid", "true");
    expect(document.activeElement).toBe(campoEmail);
    expect(screen.getByText(/Informe seu e-mail profissional/i)).toBeInTheDocument();
  });

  it("exibe estado de carregamento e animação de conta criada", async () => {
    const { rerender } = render(
      <FormularioCadastro
        email="medico@clinica.med.br"
        senha="segura123"
        carregando
        contaCriada={false}
        aoMudarEmail={vi.fn()}
        aoMudarSenha={vi.fn()}
        aoEnviar={vi.fn((e) => e.preventDefault())}
      />
    );

    const loadingSlider = await screen.findByRole("button", { name: "Criando conta" });
    expect(loadingSlider).toHaveAttribute("aria-busy", "true");
    expect(loadingSlider).toHaveAttribute("data-state", "loading");

    rerender(
      <FormularioCadastro
        email="medico@clinica.med.br"
        senha="segura123"
        carregando={false}
        contaCriada
        aoMudarEmail={vi.fn()}
        aoMudarSenha={vi.fn()}
        aoEnviar={vi.fn((e) => e.preventDefault())}
      />
    );

    const createdSlider = await screen.findByRole("button", { name: "Conta criada" });
    expect(createdSlider).toHaveAttribute("data-state", "created");
    expect(screen.getByText("Conta criada")).toBeInTheDocument();
  });
});
