import { Mail, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { type PropriedadesDialogoRecuperarSenha } from "@/lib/tiposLogin";

/**
 * Diálogo de recuperação de senha alinhado às superfícies quadradas e tokens do tema Rim.
 */
export function DialogoRecuperarSenha({
  aberto,
  email,
  enviando,
  aoMudarAberto,
  aoMudarEmail,
  aoEnviar,
}: PropriedadesDialogoRecuperarSenha) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudarAberto}>
      <DialogContent className="login-dialog-theme rim-dialog-panel sm:max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle className="rim-sheet-title">Recuperar senha</DialogTitle>
          <DialogDescription className="rim-sheet-desc">
            Informe o email da sua conta. Enviaremos um link para você criar uma nova senha.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={aoEnviar} className="rim-form mt-2">
          <div className="rim-field">
            <label htmlFor="recuperar-email" className="rim-label">
              Email da conta
            </label>
            <div className="rim-input-wrap">
              <Mail className="rim-input-icon" strokeWidth={1.5} aria-hidden="true" />
              <input
                id="recuperar-email"
                type="email"
                autoComplete="email"
                placeholder="nome@clinica.med.br"
                value={email}
                onChange={(e) => aoMudarEmail(e.target.value)}
                className="login-input"
                required
                disabled={enviando}
              />
            </div>
          </div>

          <div className="rim-dialog-actions">
            <button
              type="button"
              className="rim-btn rim-btn--sm"
              onClick={() => aoMudarAberto(false)}
              disabled={enviando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rim-btn rim-btn--sm rim-btn--primary"
              disabled={enviando || email.trim() === ""}
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Enviando...</span>
                </>
              ) : (
                "Enviar link"
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
