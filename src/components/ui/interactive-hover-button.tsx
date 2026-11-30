import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InteractiveHoverButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Texto exibido em repouso */
  children: ReactNode;
  /** Texto exibido junto à seta para direita durante o hover */
  hoverText?: string;
  /** Estado de carregamento (exibe apenas o conteúdo de loading sem morph no hover) */
  loading?: boolean;
  /** Conteúdo alternativo exibido quando loading=true */
  loadingContent?: ReactNode;
}

/**
 * InteractiveHoverButton — Em repouso exibe indicador + rótulo sem seta;
 * no hover/focus-visible preenche todo o botão em preto com transição rápida (220ms)
 * e revela "Entrar" acompanhado da seta para a direita.
 */
export const InteractiveHoverButton = forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(
  (
    {
      children,
      hoverText = "Entrar",
      loading = false,
      loadingContent,
      className,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    const interativo = !disabled && !loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        data-interactive={interativo ? "true" : "false"}
        className={cn("rim-auth-submit", className)}
        {...props}
      >
        {loading ? (
          loadingContent
        ) : (
          <>
            <span className="rim-auth-rest">
              <span aria-hidden="true" className="rim-auth-dot" />
              <span className="rim-auth-rest-label">{children}</span>
            </span>

            <span aria-hidden="true" className="rim-auth-overlay">
              <span>{hoverText}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </span>
          </>
        )}
      </button>
    );
  }
);

InteractiveHoverButton.displayName = "InteractiveHoverButton";
