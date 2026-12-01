import { lazy, Suspense, useRef, useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { type PropriedadesFormularioCadastro } from "@/lib/tiposLogin";

const SlideToCreateButton = lazy(() => import("@/components/ui/slide-to-create-button"));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarEmailCadastro(valor: string): string | null {
  const limpo = valor.trim();
  if (!limpo) return "Informe seu e-mail profissional para continuar.";
  if (!EMAIL_RE.test(limpo)) return "Digite um endereço de e-mail válido (ex.: nome@clinica.med.br).";
  return null;
}

function validarSenhaCadastro(valor: string): string | null {
  if (!valor) return "Crie uma chave de acesso para proteger sua conta.";
  if (valor.length < 6) return "A chave de acesso precisa ter pelo menos 6 caracteres.";
  return null;
}

/**
 * Formulário de criação de conta profissional com validação inline acessível (WCAG 2.1 AA)
 * e botão deslizável líquido carregado sob demanda via React.lazy.
 */
export function FormularioCadastro({
  email,
  senha,
  carregando,
  contaCriada = false,
  aoMudarEmail,
  aoMudarSenha,
  aoEnviar,
  idPrefix = "",
}: PropriedadesFormularioCadastro) {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [tocado, setTocado] = useState({ email: false, senha: false });
  const formRef = useRef<HTMLFormElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  const emailId = `${idPrefix}signup-email`;
  const passwordId = `${idPrefix}signup-password`;
  const emailHelpId = `${emailId}-help`;
  const passwordHelpId = `${passwordId}-help`;

  const erroEmail = tocado.email ? validarEmailCadastro(email) : null;
  const erroSenha = tocado.senha ? validarSenhaCadastro(senha) : null;

  const confirmarDeslize = () => {
    const form = formRef.current;
    if (!form) return false;

    const eEmail = validarEmailCadastro(email);
    const eSenha = validarSenhaCadastro(senha);
    if (eEmail || eSenha) {
      setTocado({ email: true, senha: true });
      if (eEmail) {
        emailRef.current?.focus();
      } else {
        senhaRef.current?.focus();
      }
      return false;
    }

    if (typeof form.requestSubmit === "function") {
      form.requestSubmit();
    } else {
      form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    }
    return true;
  };

  return (
    <form ref={formRef} onSubmit={aoEnviar} className="rim-form" noValidate>
      <div className="rim-field">
        <label htmlFor={emailId} className="rim-label">
          E-mail profissional
        </label>
        <div className="rim-input-wrap">
          <Mail className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
          <input
            ref={emailRef}
            id={emailId}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="nome@clinica.med.br"
            value={email}
            onChange={(e) => aoMudarEmail(e.target.value)}
            onBlur={() => setTocado((prev) => ({ ...prev, email: true }))}
            aria-invalid={erroEmail ? "true" : undefined}
            aria-describedby={emailHelpId}
            aria-required="true"
            className="login-input"
            required
            disabled={carregando || contaCriada}
          />
        </div>
        <p
          id={emailHelpId}
          role={erroEmail ? "alert" : undefined}
          className={erroEmail ? "rim-help-line rim-help-line--error" : "rim-help-line"}
        >
          {erroEmail ?? ""}
        </p>
      </div>

      <div className="rim-field">
        <label htmlFor={passwordId} className="rim-label">
          Chave de acesso
        </label>
        <div className="rim-input-wrap">
          <Lock className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
          <input
            ref={senhaRef}
            id={passwordId}
            type={mostrarSenha ? "text" : "password"}
            autoComplete="new-password"
            placeholder="******"
            value={senha}
            onChange={(e) => aoMudarSenha(e.target.value)}
            onBlur={() => setTocado((prev) => ({ ...prev, senha: true }))}
            aria-invalid={erroSenha ? "true" : undefined}
            aria-describedby={passwordHelpId}
            aria-required="true"
            className="login-input login-input--with-toggle"
            required
            minLength={6}
            disabled={carregando || contaCriada}
          />
          <button
            type="button"
            onClick={() => setMostrarSenha((prev) => !prev)}
            className="login-icon-btn"
            aria-label={mostrarSenha ? "Ocultar chave de acesso" : "Mostrar chave de acesso"}
            disabled={carregando || contaCriada}
          >
            {mostrarSenha ? (
              <EyeOff className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
        <p
          id={passwordHelpId}
          role={erroSenha ? "alert" : undefined}
          className={erroSenha ? "rim-help-line rim-help-line--error" : "rim-help-line"}
        >
          {erroSenha ?? "Utilize pelo menos 6 caracteres."}
        </p>
      </div>

      <div className="pt-1">
        <Suspense
          fallback={
            <div
              className="rim-slide-skeleton"
              role="status"
              aria-label="Preparando botão de criação de conta"
            >
              <span>Deslize para criar conta</span>
            </div>
          }
        >
          <SlideToCreateButton
            label="Deslize para criar conta"
            successLabel="Conta criada"
            loading={carregando}
            created={contaCriada}
            disabled={carregando && !contaCriada}
            onConfirm={confirmarDeslize}
          />
        </Suspense>
      </div>
    </form>
  );
}
