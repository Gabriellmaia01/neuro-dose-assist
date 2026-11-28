import { Mail, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type PropriedadesDialogoRecuperarSenha } from "@/lib/tiposLogin";

/**
 * Diálogo de recuperação de senha em vidro obsidiana alinhado à tela de login.
 * Recebe estado e handlers via props: não conhece Firebase nem o AuthContext.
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
      <DialogContent className="bg-[#0e0e14] border border-white/[0.12] text-white shadow-2xl sm:max-w-md rounded-[22px] p-6 sm:p-7">
        <DialogHeader>
          <DialogTitle className="text-[19px] font-semibold tracking-[-0.015em] text-white">
            Recuperar senha
          </DialogTitle>
          <DialogDescription className="text-[14px] text-[#a6a6b8]">
            Informe o email da sua conta. Enviaremos um link para você criar uma nova senha.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={aoEnviar} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recuperar-email" className="text-[13px] font-medium text-[#d4d4e2]">
              Email da conta
            </Label>
            <div className="relative">
              <Mail
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#8e8ea0] pointer-events-none"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <Input
                id="recuperar-email"
                type="email"
                autoComplete="email"
                placeholder="nome@clinica.med.br"
                value={email}
                onChange={(e) => aoMudarEmail(e.target.value)}
                className="h-12 pl-[42px] pr-3.5 rounded-xl bg-[#161621] border-white/[0.12] text-white placeholder:text-[#6f6f82] focus-visible:ring-2 focus-visible:ring-[#a78bfa] focus-visible:border-[#a78bfa]"
                required
                disabled={enviando}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-10 rounded-full border-white/[0.14] bg-transparent text-[#d4d4e2] hover:bg-white/[0.06] hover:text-white"
              onClick={() => aoMudarAberto(false)}
              disabled={enviando}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="h-11 sm:h-10 rounded-full px-5 bg-[#fdfdfd] hover:bg-white text-[#050505] font-semibold shadow-none"
              disabled={enviando || email.trim() === ""}
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden="true" />
                  Enviando...
                </>
              ) : (
                "Enviar link"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
