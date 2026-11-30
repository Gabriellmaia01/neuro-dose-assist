import { useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import { type PropriedadesFormularioLogin } from "@/lib/tiposLogin";

/**
 * Formulário de login (e-mail clínico e chave de acesso).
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
  const emailId = `${idPrefix}login-email`;
  const passwordId = `${idPrefix}login-password`;

  return (
    <form onSubmit={aoEnviar} className="rim-form">
      <div className="rim-field">
        <label htmlFor={emailId} className="rim-label">
          E-mail clínico
        </label>
        <div className="rim-input-wrap">
          <Mail className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            placeholder="nome@clinica.med.br"
            value={email}
            onChange={(e) => aoMudarEmail(e.target.value)}
            className="login-input"
            required
            disabled={carregando}
          />
        </div>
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
            id={passwordId}
            type={mostrarSenha ? "text" : "password"}
            autoComplete="current-password"
            placeholder="******"
            value={senha}
            onChange={(e) => aoMudarSenha(e.target.value)}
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
