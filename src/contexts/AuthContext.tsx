import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { authService, type AuthUser } from "@/services";
import { toast } from "@/hooks/use-toast";

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

function getErrorMessage(error: unknown): string | undefined {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }
  return undefined;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("AuthProvider initialized");
    const unsubscribe = authService.onAuthStateChanged((user) => {
      console.log("Auth state changed:", user ? "User logged in" : "No user");
      setUser(user);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      await authService.signInWithEmail(email, password);
      toast({
        title: "Login realizado com sucesso!",
        description: "Bem-vindo de volta.",
      });
    } catch (error: unknown) {
      const code = getErrorCode(error);
      const errorMessage =
        code === "auth/user-not-found"
          ? "Usuário não encontrado."
          : code === "auth/wrong-password"
            ? "Senha incorreta."
            : code === "auth/invalid-email"
              ? "Email inválido."
              : "Erro ao fazer login. Tente novamente.";
      toast({
        title: "Erro ao fazer login",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      await authService.signUpWithEmail(email, password);
      toast({
        title: "Conta criada com sucesso!",
        description: "Bem-vindo ao Neuro Dose Assist.",
      });
    } catch (error: unknown) {
      const code = getErrorCode(error);
      const errorMessage =
        code === "auth/email-already-in-use"
          ? "Este email já está em uso."
          : code === "auth/weak-password"
            ? "A senha deve ter pelo menos 6 caracteres."
            : code === "auth/invalid-email"
              ? "Email inválido."
              : "Erro ao criar conta. Tente novamente.";
      toast({
        title: "Erro ao criar conta",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signInWithGoogle = async () => {
    try {
      await authService.signInWithGoogle();
      toast({
        title: "Login realizado com sucesso!",
        description: "Bem-vindo de volta.",
      });
    } catch (error: unknown) {
      console.error("Erro no login com Google:", error);
      const code = getErrorCode(error);
      const rawMessage = getErrorMessage(error);
      let errorMessage = "Erro ao fazer login com Google. Tente novamente.";

      if (code === "auth/popup-closed-by-user") {
        errorMessage = "Login cancelado.";
      } else if (code === "auth/popup-blocked") {
        errorMessage = "Popup bloqueado pelo navegador. Por favor, permita popups para este site.";
      } else if (code === "auth/unauthorized-domain") {
        const currentDomain = window.location.hostname;
        errorMessage = `Domínio não autorizado: ${currentDomain}. Adicione este domínio em Firebase Console > Authentication > Settings > Authorized domains.`;
      } else if (code === "auth/operation-not-allowed") {
        errorMessage = "Login com Google não está habilitado. Verifique as configurações do Firebase.";
      } else if (code === "auth/network-request-failed") {
        errorMessage = "Erro de rede. Verifique sua conexão com a internet.";
      } else if (rawMessage) {
        errorMessage = rawMessage;
      }

      toast({
        title: "Erro ao fazer login",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authService.signOut();
      toast({
        title: "Logout realizado",
        description: "Você foi desconectado com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro ao fazer logout",
        description: "Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user || !user.email) {
      throw new Error("Usuário não autenticado");
    }

    try {
      await authService.updatePassword(currentPassword, newPassword);

      toast({
        title: "Senha atualizada com sucesso!",
        description: "Sua senha foi alterada.",
      });
    } catch (error: unknown) {
      const code = getErrorCode(error);
      const errorMessage =
        code === "auth/wrong-password"
          ? "Senha atual incorreta."
          : code === "auth/weak-password"
            ? "A nova senha deve ter pelo menos 6 caracteres."
            : code === "auth/requires-recent-login"
              ? "Por segurança, faça login novamente antes de alterar a senha."
              : "Erro ao atualizar senha. Tente novamente.";
      toast({
        title: "Erro ao atualizar senha",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  const resetPassword = async (email: string) => {
    try {
      await authService.sendPasswordReset(email);
      // Mensagem neutra: não revela se o email possui (ou não) uma conta cadastrada.
      toast({
        title: "Verifique seu email",
        description:
          "Se existir uma conta com este email, enviaremos um link para redefinir a senha.",
      });
    } catch (error: unknown) {
      const code = getErrorCode(error);
      const errorMessage =
        code === "auth/invalid-email"
          ? "Email inválido."
          : code === "auth/too-many-requests"
            ? "Muitas tentativas. Aguarde alguns minutos e tente novamente."
            : code === "auth/network-request-failed"
              ? "Erro de rede. Verifique sua conexão com a internet."
              : "Não foi possível enviar o email de recuperação. Tente novamente.";
      toast({
        title: "Erro ao recuperar senha",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        logout,
        updatePassword: changePassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  }
  return context;
}
