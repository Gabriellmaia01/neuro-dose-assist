import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Activity, Cpu, Database, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAutenticacaoLogin } from "@/hooks/useAutenticacaoLogin";
import { LadoHeroLogin } from "@/components/login/LadoHeroLogin";
import { DialogoRecuperarSenha } from "@/components/login/DialogoRecuperarSenha";
import { SecaoSobrePlataforma } from "@/components/login/SecaoSobrePlataforma";
import { SheetAutenticacaoLogin } from "@/components/login/SheetAutenticacaoLogin";
import "@/components/login/login.css";

const TELEMETRIA_CREDENCIAIS = [
  {
    icon: Activity,
    titulo: "Motor farmacocinético",
    detalhe: "Limites mínimo e máximo em mg, meia-vida plasmática (t½) e triagem em três\u00A0níveis.",
  },
  {
    icon: Cpu,
    titulo: "Escalas e pós-dose",
    detalhe: "PHQ-2, GAD-2, CGI-S e resposta clínica acopladas a cada tomada registrada.",
  },
  {
    icon: Database,
    titulo: "Spring Boot 3.4 e MongoDB",
    detalhe: "API Java 21 com persistência documental isolada por conta ou clínica.",
  },
  {
    icon: Lock,
    titulo: "Firebase JWT e papéis",
    detalhe: "Autenticação RS256, convites formais de equipe e trilha auditável.",
  },
] as const;

const preloadSlideToCreate = () => {
  void import("@/components/ui/slide-to-create-button");
};

/**
 * Página de Login (/login) no tema Hallmark Rim:
 * 1. Hero 3D (100dvh) com vídeo duplo em cross-fade, barra de instrumento e faixa de telemetria.
 * 2. Quantidades reais do sistema (#acesso-clinico) em Geist Mono tabular sobre superfícies com fios de 1px.
 * 3. Ciclo clínico sincronizado, carrossel orbital flutuante de 8 módulos, governança LGPD e marquee de protocolos reais.
 * 4. Gaveta lateral direita (Sheet) para Identificação clínica e Novo cadastro com code-splitting do slider líquido.
 */
export default function Login() {
  const { user, loading: authLoading } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<"login" | "signup">("login");
  const [abaAlterada, setAbaAlterada] = useState(false);
  const [sheetAcessoAberto, setSheetAcessoAberto] = useState(false);

  const {
    email,
    senha,
    carregando,
    contaCriada,
    setEmail,
    setSenha,
    handleEntrar,
    handleCriarConta,
    handleEntrarComGoogle,
    recuperacaoSenha,
  } = useAutenticacaoLogin();

  useEffect(() => {
    const tituloAnterior = document.title;
    document.title = "Acesso Clínico | NeuroDose Assist";
    return () => {
      document.title = tituloAnterior;
    };
  }, []);

  const handleTrocarAba = useCallback((novaAba: "login" | "signup") => {
    if (novaAba === "signup") {
      preloadSlideToCreate();
    }
    setAbaAtiva((atual) => {
      if (atual !== novaAba) {
        setAbaAlterada(true);
      }
      return novaAba;
    });
  }, []);

  const rolarParaSecao = useCallback((secaoId: string) => {
    const alvo = document.getElementById(secaoId);
    if (!alvo) return;
    const reduzido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    alvo.scrollIntoView({ behavior: reduzido ? "auto" : "smooth", block: "start" });
  }, []);

  const abrirLogin = useCallback(() => {
    handleTrocarAba("login");
    setSheetAcessoAberto(true);
  }, [handleTrocarAba]);

  const abrirCadastro = useCallback(() => {
    handleTrocarAba("signup");
    setSheetAcessoAberto(true);
  }, [handleTrocarAba]);

  const abrirRecuperacaoDaGaveta = useCallback(() => {
    setSheetAcessoAberto(false);
    recuperacaoSenha.abrir();
  }, [recuperacaoSenha]);

  // Redireciona apenas se o profissional já chegou autenticado (sem interromper a animação "Conta criada")
  if (!authLoading && user && !carregando && !contaCriada) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="login-shell">
      <a href="#conteudo-principal" className="rim-skip-link">
        Pular para o conteúdo principal
      </a>

      <main id="conteudo-principal" tabIndex={-1}>
        <LadoHeroLogin
          aoIrParaLogin={abrirLogin}
          aoIrParaCadastro={abrirCadastro}
          aoIrParaSecao={rolarParaSecao}
        />

        <section
          id="acesso-clinico"
          aria-labelledby="titulo-acesso-clinico"
          className="rim-section"
        >
          <div className="rim-container">
            <div className="rim-section-head">
              <h2 id="titulo-acesso-clinico" className="break-words min-w-0">
                Ambiente integrado para neurologia e psiquiatria.
              </h2>
              <p className="rim-section-intro">
                Autentique-se na barra superior para abrir prontuários longitudinais, calculadora
                de janela terapêutica, agenda médica e dossiês compartilhados em equipe.
              </p>
            </div>

            <div className="rim-figures" role="group" aria-label="Parâmetros reais da plataforma">
              <div className="rim-figure-cell">
                <p className="rim-figure-num">
                  <span>22</span>
                  <span className="rim-figure-unit">fármacos</span>
                </p>
                <p className="rim-figure-caption">
                  Formulário neuropsiquiátrico padrão com faixa mínima, máxima e meia-vida em horas.
                </p>
              </div>

              <div className="rim-figure-cell">
                <p className="rim-figure-num">
                  <span>3</span>
                  <span className="rim-figure-unit">escalas</span>
                </p>
                <p className="rim-figure-caption">
                  PHQ-2, GAD-2 e CGI-S aplicadas junto ao registro clínico de cada tomada.
                </p>
              </div>

              <div className="rim-figure-cell">
                <p className="rim-figure-num rim-figure-num--signal">
                  <span>7/30</span>
                  <span className="rim-figure-unit">dias</span>
                </p>
                <p className="rim-figure-caption">
                  Janelas de análise longitudinal para eficácia, aderência e exportação PDF ou CSV.
                </p>
              </div>
            </div>

            <dl className="rim-pillars">
              {TELEMETRIA_CREDENCIAIS.map((item) => (
                <div key={item.titulo} className="rim-pillar">
                  <dt>
                    <item.icon
                      className="rim-icon-signal"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{item.titulo}</span>
                  </dt>
                  <dd>{item.detalhe}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <SecaoSobrePlataforma
          aoVoltarParaLogin={abrirLogin}
          aoIrParaCadastro={abrirCadastro}
        />
      </main>

      <SheetAutenticacaoLogin
        aberto={sheetAcessoAberto}
        abaAtiva={abaAtiva}
        abaAlterada={abaAlterada}
        email={email}
        senha={senha}
        carregando={carregando}
        contaCriada={contaCriada}
        aoMudarAberto={setSheetAcessoAberto}
        aoTrocarAba={handleTrocarAba}
        aoMudarEmail={setEmail}
        aoMudarSenha={setSenha}
        aoEntrar={handleEntrar}
        aoCriarConta={handleCriarConta}
        aoEntrarComGoogle={handleEntrarComGoogle}
        aoEsqueceuSenha={abrirRecuperacaoDaGaveta}
      />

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
