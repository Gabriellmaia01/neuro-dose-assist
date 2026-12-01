/**
 * Tipos compartilhados da página de Login.
 * Centraliza as interfaces de props para os subcomponentes.
 */

/**
 * Props do formulário de login (email/senha).
 */
export interface PropriedadesFormularioLogin {
  email: string;
  senha: string;
  carregando: boolean;
  aoMudarEmail: (valor: string) => void;
  aoMudarSenha: (valor: string) => void;
  aoEnviar: (e: React.FormEvent) => void;
  /** Acionado ao clicar em "Esqueceu a senha?". Opcional para não quebrar usos existentes. */
  aoEsqueceuSenha?: () => void;
  /** Prefixo opcional para evitar colisões de IDs quando montado em Sheet/Modal. */
  idPrefix?: string;
}

/**
 * Props do formulário de cadastro (email/senha).
 */
export interface PropriedadesFormularioCadastro {
  email: string;
  senha: string;
  carregando: boolean;
  contaCriada?: boolean;
  aoMudarEmail: (valor: string) => void;
  aoMudarSenha: (valor: string) => void;
  aoEnviar: (e: React.FormEvent) => void;
  /** Prefixo opcional para evitar colisões de IDs quando montado em Sheet/Modal. */
  idPrefix?: string;
}

/**
 * Props do botão de login com Google.
 */
export interface PropriedadesBotaoGoogle {
  carregando: boolean;
  aoClicar: () => void;
}

/**
 * Retorno do hook useAutenticacaoLogin.
 */
export interface RetornoAutenticacaoLogin {
  email: string;
  senha: string;
  carregando: boolean;
  contaCriada: boolean;
  setEmail: (valor: string) => void;
  setSenha: (valor: string) => void;
  handleEntrar: (e: React.FormEvent) => Promise<void>;
  handleCriarConta: (e: React.FormEvent) => Promise<void>;
  handleEntrarComGoogle: () => Promise<void>;
  recuperacaoSenha: EstadoRecuperacaoSenha;
}

/**
 * Estado e handlers do fluxo "Esqueceu a senha?".
 */
export interface EstadoRecuperacaoSenha {
  aberto: boolean;
  email: string;
  enviando: boolean;
  setEmail: (valor: string) => void;
  abrir: () => void;
  aoMudarAberto: (aberto: boolean) => void;
  enviar: (e: React.FormEvent) => Promise<void>;
}

/**
 * Props do diálogo de recuperação de senha.
 */
export interface PropriedadesDialogoRecuperarSenha {
  aberto: boolean;
  email: string;
  enviando: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  aoMudarEmail: (valor: string) => void;
  aoEnviar: (e: React.FormEvent) => void;
}
