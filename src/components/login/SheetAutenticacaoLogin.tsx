import { useRef, type FormEvent, type KeyboardEvent } from "react";
import { ShieldCheck } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FormularioLogin } from "@/components/login/FormularioLogin";
import { FormularioCadastro } from "@/components/login/FormularioCadastro";
import { BotaoGoogle } from "@/components/login/BotaoGoogle";

export interface SheetAutenticacaoLoginProps {
  aberto: boolean;
  abaAtiva: "login" | "signup";
  abaAlterada: boolean;
  email: string;
  senha: string;
  carregando: boolean;
  contaCriada?: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  aoTrocarAba: (aba: "login" | "signup") => void;
  aoMudarEmail: (valor: string) => void;
  aoMudarSenha: (valor: string) => void;
  aoEntrar: (e: FormEvent) => void;
  aoCriarConta: (e: FormEvent) => void;
  aoEntrarComGoogle: () => void;
  aoEsqueceuSenha: () => void;
}

/**
 * SheetAutenticacaoLogin — Gaveta lateral (da direita para a esquerda) no tema Hallmark Rim,
 * reunindo Identificação clínica, Novo cadastro e autenticação federada Google.
 */
export function SheetAutenticacaoLogin({
  aberto,
  abaAtiva,
  email,
  senha,
  carregando,
  contaCriada = false,
  aoMudarAberto,
  aoTrocarAba,
  aoMudarEmail,
  aoMudarSenha,
  aoEntrar,
  aoCriarConta,
  aoEntrarComGoogle,
  aoEsqueceuSenha,
}: SheetAutenticacaoLoginProps) {
  const tabLoginRef = useRef<HTMLButtonElement>(null);
  const tabSignupRef = useRef<HTMLButtonElement>(null);

  const trocarComFoco = (novaAba: "login" | "signup", focarBotao = false) => {
    aoTrocarAba(novaAba);
    if (focarBotao) {
      (novaAba === "login" ? tabLoginRef.current : tabSignupRef.current)?.focus();
    }
  };

  const handleTecladoAbas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      trocarComFoco(abaAtiva === "login" ? "signup" : "login", true);
    } else if (e.key === "Home") {
      e.preventDefault();
      trocarComFoco("login", true);
    } else if (e.key === "End") {
      e.preventDefault();
      trocarComFoco("signup", true);
    }
  };

  return (
    <Sheet open={aberto} onOpenChange={aoMudarAberto}>
      <SheetContent
        side="right"
        className="login-sheet-theme rim-sheet-panel"
      >
        <div className="mt-2">
          <SheetHeader className="text-left pr-8">
            <SheetTitle className="rim-sheet-title">
              {abaAtiva === "login" ? "Identificação clínica" : "Novo cadastro"}
            </SheetTitle>
            <SheetDescription className="rim-sheet-desc">
              {abaAtiva === "login"
                ? "Acesse o sistema de decisão posológica e telemetria\u00A0farmacológica."
                : "Registre suas credenciais profissionais para iniciar na\u00A0plataforma."}
            </SheetDescription>
          </SheetHeader>

          <div
            role="tablist"
            aria-label="Modo de acesso na gaveta lateral"
            onKeyDown={handleTecladoAbas}
            className="login-tabs"
          >
            <span
              aria-hidden="true"
              className="login-tab-indicator"
              style={{
                transform: abaAtiva === "signup" ? "translateX(100%)" : "translateX(0)",
              }}
            />

            <button
              ref={tabLoginRef}
              type="button"
              role="tab"
              id="sheet-tab-login"
              tabIndex={abaAtiva === "login" ? 0 : -1}
              aria-selected={abaAtiva === "login"}
              aria-controls="sheet-panel-login"
              onClick={() => trocarComFoco("login")}
              className="login-tab-trigger"
            >
              Entrar
            </button>

            <button
              ref={tabSignupRef}
              type="button"
              role="tab"
              id="sheet-tab-signup"
              tabIndex={abaAtiva === "signup" ? 0 : -1}
              aria-selected={abaAtiva === "signup"}
              aria-controls="sheet-panel-signup"
              onClick={() => trocarComFoco("signup")}
              className="login-tab-trigger"
            >
              Novo cadastro
            </button>
          </div>

          <div className="mt-6">
            {abaAtiva === "login" ? (
              <div
                key="sheet-login"
                id="sheet-panel-login"
                role="tabpanel"
                aria-labelledby="sheet-tab-login"
              >
                <FormularioLogin
                  idPrefix="sheet-"
                  email={email}
                  senha={senha}
                  carregando={carregando}
                  aoMudarEmail={aoMudarEmail}
                  aoMudarSenha={aoMudarSenha}
                  aoEnviar={aoEntrar}
                  aoEsqueceuSenha={aoEsqueceuSenha}
                />
              </div>
            ) : (
              <div
                key="sheet-signup"
                id="sheet-panel-signup"
                role="tabpanel"
                aria-labelledby="sheet-tab-signup"
              >
                <FormularioCadastro
                  idPrefix="sheet-"
                  email={email}
                  senha={senha}
                  carregando={carregando}
                  contaCriada={contaCriada}
                  aoMudarEmail={aoMudarEmail}
                  aoMudarSenha={aoMudarSenha}
                  aoEnviar={aoCriarConta}
                />
              </div>
            )}
          </div>

          <div className="rim-sheet-divider" aria-hidden="true">
            <span>ou</span>
          </div>

          <BotaoGoogle carregando={carregando} aoClicar={aoEntrarComGoogle} />
        </div>

        <div className="rim-sheet-foot">
          <ShieldCheck
            className="rim-icon-signal"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>Sessão isolada sob conformidade LGPD.</span>
        </div>
      </SheetContent>
    </Sheet>
  );
}
