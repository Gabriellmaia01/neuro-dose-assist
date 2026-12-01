import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { type RetornoAutenticacaoLogin } from "@/lib/tiposLogin";

/**
 * Hook que encapsula toda a lógica de autenticação da página de login.
 * - Protege contra submissão concorrente e vazamento de timer/setState após unmount.
 * - Preserva a janela de animação "Conta criada" após signUp bem-sucedido antes de navegar.
 */
export function useAutenticacaoLogin(): RetornoAutenticacaoLogin {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [contaCriada, setContaCriada] = useState(false);
  const [recuperacaoAberta, setRecuperacaoAberta] = useState(false);
  const [emailRecuperacao, setEmailRecuperacao] = useState("");
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);

  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();

  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
        redirectTimerRef.current = null;
      }
    };
  }, []);

  const handleEntrar = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (busyRef.current) return;
      busyRef.current = true;
      setCarregando(true);
      try {
        await signIn(email.trim(), senha);
        if (mountedRef.current) {
          navigate("/");
        }
      } catch {
        // Erro já tratado e notificado no AuthContext
      } finally {
        busyRef.current = false;
        if (mountedRef.current) {
          setCarregando(false);
        }
      }
    },
    [email, navigate, senha, signIn]
  );

  const handleCriarConta = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (busyRef.current) return;
      busyRef.current = true;
      setCarregando(true);
      setContaCriada(false);
      try {
        await signUp(email.trim(), senha);
        if (!mountedRef.current) return;
        setContaCriada(true);
        const reduzido =
          typeof window !== "undefined" &&
          window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        await new Promise<void>((resolve) => {
          redirectTimerRef.current = window.setTimeout(() => {
            redirectTimerRef.current = null;
            resolve();
          }, reduzido ? 250 : 1150);
        });
        if (mountedRef.current) {
          navigate("/");
        }
      } catch {
        if (mountedRef.current) {
          setContaCriada(false);
        }
      } finally {
        busyRef.current = false;
        if (mountedRef.current) {
          setCarregando(false);
        }
      }
    },
    [email, navigate, senha, signUp]
  );

  const handleEntrarComGoogle = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setCarregando(true);
    try {
      await signInWithGoogle();
      if (mountedRef.current) {
        navigate("/");
      }
    } catch {
      // Erro já tratado no AuthContext
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setCarregando(false);
      }
    }
  }, [navigate, signInWithGoogle]);

  const abrirRecuperacaoSenha = useCallback(() => {
    setEmailRecuperacao(email);
    setRecuperacaoAberta(true);
  }, [email]);

  const handleEnviarRecuperacao = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setEnviandoRecuperacao(true);
      try {
        await resetPassword(emailRecuperacao.trim());
        if (mountedRef.current) {
          setRecuperacaoAberta(false);
        }
      } catch {
        // Erro já tratado no contexto; o diálogo permanece aberto para nova tentativa.
      } finally {
        if (mountedRef.current) {
          setEnviandoRecuperacao(false);
        }
      }
    },
    [emailRecuperacao, resetPassword]
  );

  return {
    email,
    senha,
    carregando,
    contaCriada,
    setEmail,
    setSenha,
    handleEntrar,
    handleCriarConta,
    handleEntrarComGoogle,
    recuperacaoSenha: {
      aberto: recuperacaoAberta,
      email: emailRecuperacao,
      enviando: enviandoRecuperacao,
      setEmail: setEmailRecuperacao,
      abrir: abrirRecuperacaoSenha,
      aoMudarAberto: setRecuperacaoAberta,
      enviar: handleEnviarRecuperacao,
    },
  };
}
