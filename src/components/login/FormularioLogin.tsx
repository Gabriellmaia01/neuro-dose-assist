import { useRef, useState, type FormEvent } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import { type PropriedadesFormularioLogin } from "@/lib/tiposLogin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarEmailLogin(valor: string): string | null {
  const limpo = valor.trim();
  if (!limpo) return "Informe o e-mail clínico para entrar.";
  if (!EMAIL_RE.test(limpo)) return "Digite um endereço de e-mail válido.";
  return null;
}

function validarSenhaLogin(valor: string): string | null {
  if (!valor) return "Informe sua chave de acesso.";
  return null;
}

/**
 * Formulário de login (e-mail clínico e chave de acesso) com validação inline acessível.
 */
export function FormularioLogin({
  email,
  senha,
  carregando,
  aoMudarEmail,
  aoMudarSenha,
  aoEnviar,
  aoEsqueceuSenha,
  idPrefix = "",
}: PropriedadesFormularioLogin) {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [tocado, setTocado] = useState({ email: false, senha: false });
  const emailRef = useRef<HTMLInputElement>(null);
  const senhaRef = useRef<HTMLInputElement>(null);

  const emailId = `${idPrefix}login-email`;
  const passwordId = `${idPrefix}login-password`;
  const emailHelpId = `${emailId}-help`;
  const passwordHelpId = `${passwordId}-help`;

  const erroEmail = tocado.email ? validarEmailLogin(email) : null;
  const erroSenha = tocado.senha ? validarSenhaLogin(senha) : null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    const eEmail = validarEmailLogin(email);
    const eSenha = validarSenhaLogin(senha);
    if (eEmail || eSenha) {
      e.preventDefault();
      setTocado({ email: true, senha: true });
      if (eEmail) {
        emailRef.current?.focus();
      } else {
        senhaRef.current?.focus();
      }
      return;
    }
    aoEnviar(e);
  };

  return (
    <form onSubmit={handleSubmit} className="rim-form" noValidate>
      <div className="rim-field">
        <label htmlFor={emailId} className="rim-label">
          E-mail clínico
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
            disabled={carregando}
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
        <div className="rim-field-head">
          <label htmlFor={passwordId} className="rim-label">
            Chave de acesso
          </label>
          <button
            type="button"
            onClick={aoEsqueceuSenha}
            disabled={carregando}
            className="login-link"
          >
            Recuperar chave
          </button>
        </div>
        <div className="rim-input-wrap">
          <Lock className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
          <input
            ref={senhaRef}
            id={passwordId}
            type={mostrarSenha ? "text" : "password"}
            autoComplete="current-password"
            placeholder="******"
            value={senha}
            onChange={(e) => aoMudarSenha(e.target.value)}
            onBlur={() => setTocado((prev) => ({ ...prev, senha: true }))}
            aria-invalid={erroSenha ? "true" : undefined}
            aria-describedby={passwordHelpId}
            aria-required="true"
            className="login-input login-input--with-toggle"
            required
            disabled={carregando}
          />
          <button
            type="button"
            onClick={() => setMostrarSenha((prev) => !prev)}
            className="login-icon-btn"
            aria-label={mostrarSenha ? "Ocultar chave de acesso" : "Mostrar chave de acesso"}
            disabled={carregando}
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
          {erroSenha ?? ""}
        </p>
      </div>

      <div className="pt-1">
        <InteractiveHoverButton
          type="submit"
          hoverText="Entrar"
          disabled={carregando}
          loading={carregando}
          aria-busy={carregando}
          loadingContent={
            <>
              <span className="login-spinner" aria-hidden="true" />
              <span className="sr-only">Acessando painel clínico</span>
            </>
          }
        >
          Acessar painel clínico
        </InteractiveHoverButton>
      </div>
    </form>
  );
}
