import {
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ShieldCheck, Activity, Cpu, Database, Lock } from "lucide-react";
import { useAutenticacaoLogin } from "@/hooks/useAutenticacaoLogin";
import { LadoHeroLogin } from "@/components/login/LadoHeroLogin";
import { FormularioLogin } from "@/components/login/FormularioLogin";
import { FormularioCadastro } from "@/components/login/FormularioCadastro";
import { BotaoGoogle } from "@/components/login/BotaoGoogle";
import { DialogoRecuperarSenha } from "@/components/login/DialogoRecuperarSenha";
import { SecaoSobrePlataforma } from "@/components/login/SecaoSobrePlataforma";

const TELEMETRIA_CREDENCIAIS = [
  {
    icon: Activity,
    titulo: "Motor Farmacocinético",
    detalhe: "Limites min–max, meia-vida (t½) e triagem de interações em 3 níveis.",
  },
  {
    icon: Cpu,
    titulo: "Escalas & Pós-Dose",
    detalhe: "PHQ-2, GAD-2, CGI-S e resposta subjetiva integradas ao registro.",
  },
  {
    icon: Database,
    titulo: "Spring Boot 3.4 + MongoDB",
    detalhe: "API Java 21 com persistência documental isolada em nuvem Atlas.",
  },
  {
    icon: Lock,
    titulo: "Firebase JWT & Multi-Clínica",
    detalhe: "Autenticação RS256, convites de equipe e controle estrito de papéis.",
  },
] as const;

/**
 * Página de Login (/login):
 * 1. Hero 3D Full-Viewport (100dvh) com globo em vídeo duplo cross-fade e UI Sellix.
 * 2. Portal de Autenticação Dark-Glass (#acesso-clinico) + Núcleo Orbital 3D interativo.
 * 3. Vitrine Completa do Projeto (#sobre-plataforma, #modulos-clinicos, #arquitetura-sistema, #governanca-clinica).
 */
export default function Login() {
  const [abaAtiva, setAbaAtiva] = useState<"login" | "signup">("login");
  const [abaAlterada, setAbaAlterada] = useState(false);
  const tabLoginRef = useRef<HTMLButtonElement>(null);
  const tabSignupRef = useRef<HTMLButtonElement>(null);
  const orbitalRef = useRef<HTMLDivElement>(null);
  const rafTiltRef = useRef<number>(0);

  const {
    email,
    senha,
    carregando,
    setEmail,
    setSenha,
    handleEntrar,
    handleCriarConta,
    handleEntrarComGoogle,
    recuperacaoSenha,
  } = useAutenticacaoLogin();

  const handleTrocarAba = (novaAba: "login" | "signup", focarBotao = false) => {
    if (novaAba !== abaAtiva) {
      setAbaAlterada(true);
      setAbaAtiva(novaAba);
    }
    if (focarBotao) {
      (novaAba === "login" ? tabLoginRef.current : tabSignupRef.current)?.focus();
    }
  };

  const handleTecladoAbas = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      handleTrocarAba(abaAtiva === "login" ? "signup" : "login", true);
    } else if (e.key === "Home") {
      e.preventDefault();
      handleTrocarAba("login", true);
    } else if (e.key === "End") {
      e.preventDefault();
      handleTrocarAba("signup", true);
    }
  };

  const rolarParaSecao = (secaoId: string) => {
    const alvo = document.getElementById(secaoId);
    if (!alvo) return;
    const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    alvo.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
  };

  const irParaAcesso = (modo: "login" | "signup") => {
    handleTrocarAba(modo);
    const alvo = document.getElementById("acesso-clinico");
    const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (alvo) {
      alvo.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
    }
    window.setTimeout(
      () => {
        const inputId = modo === "login" ? "login-email" : "signup-email";
        document.getElementById(inputId)?.focus({ preventScroll: true });
      },
      reduzido ? 0 : 420
    );
  };

  const handleOrbitalMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = orbitalRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

    if (rafTiltRef.current) {
      window.cancelAnimationFrame(rafTiltRef.current);
    }
    rafTiltRef.current = window.requestAnimationFrame(() => {
      el.style.setProperty("--orb-rx", `${(-ny * 8).toFixed(2)}deg`);
      el.style.setProperty("--orb-ry", `${(nx * 10).toFixed(2)}deg`);
    });
  };

  const handleOrbitalLeave = () => {
    const el = orbitalRef.current;
    if (!el) return;
    if (rafTiltRef.current) {
      window.cancelAnimationFrame(rafTiltRef.current);
    }
    el.style.setProperty("--orb-rx", "0deg");
    el.style.setProperty("--orb-ry", "0deg");
  };

  return (
    <div className="login-shell">
      {/* 1. Hero 3D Full-Viewport (100dvh) — Referência Sellix adaptada ao NeuroDose */}
      <LadoHeroLogin
        aoIrParaLogin={() => irParaAcesso("login")}
        aoIrParaCadastro={() => irParaAcesso("signup")}
        aoIrParaSecao={rolarParaSecao}
      />

      {/* 2. Portal de Autenticação Clínica Dark-Glass + Palco Orbital 3D */}
      <section
        id="acesso-clinico"
        aria-label="Portal de autenticação clínica"
        className="sx-auth-section"
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 sm:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Coluna esquerda: Contexto de acesso + Escultura Orbital 3D interativa */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <span className="sx-eyebrow">
                <span className="sx-eyebrow-dot" aria-hidden="true" />
                Portal Clínico · Acesso Autenticado
              </span>

              <h2 className="sx-section-title text-[30px] sm:text-[42px] leading-[1.08]">
                Ambiente integrado para decisão neuropsiquiátrica.
              </h2>

              <p className="text-[15.5px] sm:text-[16.5px] font-light leading-[1.65] text-[#c8c8d4] max-w-[56ch]">
                Autentique-se para acessar prontuários longitudinais, calculadora de janela
                terapêutica, agenda médica, analytics de 7 e 30 dias e gestão compartilhada
                de clínica.
              </p>
            </div>

            {/* Palco 3D interativo em CSS preserve-3d (sem cards aninhados) */}
            <div
              ref={orbitalRef}
              onPointerMove={handleOrbitalMove}
              onPointerLeave={handleOrbitalLeave}
              className="sx-orbital-stage hidden sm:flex"
              aria-hidden="true"
            >
              <div className="sx-orbital-rig">
                <div className="sx-orbital-ring sx-orbital-ring-a" />
                <div className="sx-orbital-ring sx-orbital-ring-b" />
                <div className="sx-orbital-ring sx-orbital-ring-c" />
                <div className="sx-orbital-core">
                  <span className="sx-orbital-core-label">ND · 3D</span>
                </div>
                <span className="sx-orbital-node sx-orbital-node-1">t½ Plasmática</span>
                <span className="sx-orbital-node sx-orbital-node-2">PHQ-2 · GAD-2</span>
                <span className="sx-orbital-node sx-orbital-node-3">JWT RS256</span>
              </div>
            </div>

            {/* 4 Pilares técnicos separados apenas por fios hairline (zero nested cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 pt-6 border-t border-white/[0.09]">
              {TELEMETRIA_CREDENCIAIS.map((item) => (
                <div key={item.titulo} className="space-y-1.5">
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-white">
                    <item.icon
                      className="w-4 h-4 text-[#a78bfa] shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{item.titulo}</span>
                  </div>
                  <p className="text-[13.5px] text-[#a1a1b0] leading-[1.55] max-w-[44ch]">
                    {item.detalhe}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Coluna direita: Card único em vidro obsidiana para Login / Cadastro */}
          <main className="lg:col-span-5 w-full">
            <div className="login-auth-card">
              <div className="login-form-container">
                <div>
                  <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.15] text-white">
                    {abaAtiva === "login" ? "Identificação clínica" : "Novo cadastro"}
                  </h2>
                  <p className="mt-2 text-[14px] font-normal leading-[1.55] text-[#a6a6b5] max-w-[46ch]">
                    {abaAtiva === "login"
                      ? "Acesse o sistema de decisão e telemetria\u00A0farmacológica."
                      : "Registre suas credenciais profissionais para iniciar na\u00A0plataforma."}
                  </p>
                </div>

                {/* Controle de abas hairline com indicador em GPU */}
                <div
                  role="tablist"
                  aria-label="Modo de acesso"
                  onKeyDown={handleTecladoAbas}
                  className="login-tabs mt-6"
                >
                  <span
                    aria-hidden="true"
                    className="login-tab-indicator"
                    style={{
                      transform:
                        abaAtiva === "signup" ? "translateX(100%)" : "translateX(0)",
                    }}
                  />

                  <button
                    ref={tabLoginRef}
                    type="button"
                    role="tab"
                    id="tab-login"
                    tabIndex={abaAtiva === "login" ? 0 : -1}
                    aria-selected={abaAtiva === "login"}
                    aria-controls="panel-login"
                    onClick={() => handleTrocarAba("login")}
                    className="login-tab-trigger"
                  >
                    Entrar
                  </button>

                  <button
                    ref={tabSignupRef}
                    type="button"
                    role="tab"
                    id="tab-signup"
                    tabIndex={abaAtiva === "signup" ? 0 : -1}
                    aria-selected={abaAtiva === "signup"}
                    aria-controls="panel-signup"
                    onClick={() => handleTrocarAba("signup")}
                    className="login-tab-trigger"
                  >
                    Novo cadastro
                  </button>
                </div>

                {/* Conteúdo das abas */}
                <div className="mt-6 min-h-[288px]">
                  {abaAtiva === "login" ? (
                    <div
                      key="login"
                      id="panel-login"
                      role="tabpanel"
                      aria-labelledby="tab-login"
                      className={abaAlterada ? "login-tab-panel" : undefined}
                    >
                      <FormularioLogin
                        email={email}
                        senha={senha}
                        carregando={carregando}
                        aoMudarEmail={setEmail}
                        aoMudarSenha={setSenha}
                        aoEnviar={handleEntrar}
                        aoEsqueceuSenha={recuperacaoSenha.abrir}
                      />
                    </div>
                  ) : (
                    <div
                      key="signup"
                      id="panel-signup"
                      role="tabpanel"
                      aria-labelledby="tab-signup"
                      className={abaAlterada ? "login-tab-panel" : undefined}
                    >
                      <FormularioCadastro
                        email={email}
                        senha={senha}
                        carregando={carregando}
                        aoMudarEmail={setEmail}
                        aoMudarSenha={setSenha}
                        aoEnviar={handleCriarConta}
                      />
                    </div>
                  )}
                </div>

                {/* Divisor "ou" */}
                <div className="my-6 flex items-center gap-4" aria-hidden="true">
                  <span className="flex-1 h-px bg-white/[0.09]" />
                  <span className="text-[13px] font-normal text-[#8e8ea0]">ou</span>
                  <span className="flex-1 h-px bg-white/[0.09]" />
                </div>

                {/* Login com Google */}
                <BotaoGoogle
                  carregando={carregando}
                  aoClicar={handleEntrarComGoogle}
                />

                {/* Selo de conformidade */}
                <div className="mt-6 flex items-center justify-center gap-2 text-[12.5px] text-[#9b9bab]">
                  <ShieldCheck
                    className="w-4 h-4 text-[#a78bfa] shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Ambiente seguro · Conformidade LGPD</span>
                </div>
              </div>
            </div>
          </main>
        </div>
      </section>

      {/* 3. Vitrine Completa do Projeto NeuroDose Assist (UI Sellix + Superfícies 3D) */}
      <SecaoSobrePlataforma
        aoVoltarParaLogin={() => irParaAcesso("login")}
        aoIrParaCadastro={() => irParaAcesso("signup")}
      />

      {/* Diálogo de recuperação de senha */}
      <DialogoRecuperarSenha
        aberto={recuperacaoSenha.aberto}
        email={recuperacaoSenha.email}
        enviando={recuperacaoSenha.enviando}
        aoMudarAberto={recuperacaoSenha.aoMudarAberto}
        aoMudarEmail={recuperacaoSenha.setEmail}
        aoEnviar={recuperacaoSenha.enviar}
      />
    </div>
  );
}
