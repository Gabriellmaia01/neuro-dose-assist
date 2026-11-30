import { useState } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { type PropriedadesFormularioCadastro } from "@/lib/tiposLogin";

/**
 * Formulário de criação de conta profissional.
 */
export function FormularioCadastro({
  email,
  senha,
  carregando,
  aoMudarEmail,
  aoMudarSenha,
  aoEnviar,
  idPrefix = "",
}: PropriedadesFormularioCadastro) {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const emailId = `${idPrefix}signup-email`;
  const passwordId = `${idPrefix}signup-password`;

  return (
    <form onSubmit={aoEnviar} className="rim-form">
      <div className="rim-field">
        <label htmlFor={emailId} className="rim-label">
          E-mail profissional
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
        <label htmlFor={passwordId} className="rim-label">
          Chave de acesso
        </label>
        <div className="rim-input-wrap">
          <Lock className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
          <input
            id={passwordId}
            type={mostrarSenha ? "text" : "password"}
            autoComplete="new-password"
            placeholder="******"
            value={senha}
            onChange={(e) => aoMudarSenha(e.target.value)}
            className="login-input login-input--with-toggle"
            required
            minLength={6}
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
        <p className="rim-help-line">Utilize pelo menos 6 caracteres.</p>
      </div>

      <div className="pt-1">
        <button
          type="submit"
          className="rim-btn rim-btn--primary w-full"
          disabled={carregando}
          aria-busy={carregando}
        >
          {carregando ? (
            <>
              <span className="login-spinner" aria-hidden="true" />
              <span className="sr-only">Criando conta</span>
            </>
          ) : (
            <>
              <span>Criar conta profissional</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
