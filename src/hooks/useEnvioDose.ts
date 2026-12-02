import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useClinic } from "@/contexts/ClinicContext";
import { Patient } from "@/lib/patients";
import { Medication } from "@/lib/medications";
import { analyzeDose, AnalysisResult, type ConfidenceLevel } from "@/services/aiService";
import { resolvePatientActiveMedications } from "@/services/drugInteractions";
import {
  buildAnonymizedAiDosagePayload,
  requestAiDosageAnalysis,
  type BuildAiPayloadInput,
} from "@/services/spring/aiDosageService";
import { getDoses, saveDose, updateDoseAnalysis } from "@/lib/doses";
import { validarCamposObrigatorios, obterErroDoseLimite } from "@/lib/validacaoDose";
import { toast } from "@/hooks/use-toast";

/**
 * Hook responsável pelo envio, análise e persistência da dose.
 * Princípio SOLID:
 *  - Responsabilidade Única (S): apenas lógica de envio
 *  - Inversão de Dependência (D): depende de interfaces (analyzeDose, saveDose)
 */

export interface ParametrosEnvio {
  pacienteIdSelecionado: string;
  medicamentoIdSelecionado: string;
  quantidadeDose: string;
  horarioDose: string;
  indicacao: string;
  humor: number[];
  energia: number[];
  sono: number[];
  efeitos: string;
  usarEscalasClinicas?: boolean;
  phq2Score?: number;
  gad2Score?: number;
  cgiSeverity?: number;
  pacienteSelecionado: Patient | undefined;
  medicamentoSelecionado: Medication | undefined;
  todosMedicamentos: Medication[];
  nivelConfianca: ConfidenceLevel;
}

export interface RetornoEnvioDose {
  analisando: boolean;
  resultadoAnalise: AnalysisResult | null;
  mostrarResultado: boolean;
  gerandoParecerIA: boolean;
  erroParecerIA: string | null;
  parecerSalvoNoHistorico: boolean;
  enviarDose: () => Promise<void>;
  gerarParecerIA: (options?: { forceRefresh?: boolean }) => Promise<void>;
  novoRegistro: () => void;
}

export function useEnvioDose(parametros: ParametrosEnvio): RetornoEnvioDose {
  const { user } = useAuth();
  const { effectiveUserId } = useClinic();

  const [analisando, setAnalisando] = useState(false);
  const [resultadoAnalise, setResultadoAnalise] = useState<AnalysisResult | null>(null);
  const [mostrarResultado, setMostrarResultado] = useState(false);
  const [ultimoDoseId, setUltimoDoseId] = useState<string | null>(null);
  const [ultimoContextoIA, setUltimoContextoIA] = useState<{
    patientId: string;
    input: BuildAiPayloadInput;
  } | null>(null);
  const [gerandoParecerIA, setGerandoParecerIA] = useState(false);
  const [erroParecerIA, setErroParecerIA] = useState<string | null>(null);
  const [parecerSalvoNoHistorico, setParecerSalvoNoHistorico] = useState(false);

  const {
    pacienteIdSelecionado,
    medicamentoIdSelecionado,
    quantidadeDose,
    horarioDose,
    indicacao,
    humor,
    energia,
    sono,
    efeitos,
    usarEscalasClinicas,
    phq2Score,
    gad2Score,
    cgiSeverity,
    pacienteSelecionado,
    medicamentoSelecionado,
    todosMedicamentos,
    nivelConfianca,
  } = parametros;

  const enviarDose = async () => {
    // Validar campos obrigatórios
    const erroCampos = validarCamposObrigatorios(
      pacienteIdSelecionado,
      medicamentoIdSelecionado,
      quantidadeDose,
      indicacao
    );
    if (erroCampos) {
      toast({ title: erroCampos.titulo, description: erroCampos.descricao, variant: "destructive" });
      return;
    }

    // Validar limites de dose
    const erroLimite = obterErroDoseLimite(quantidadeDose, medicamentoSelecionado);
    if (erroLimite) {
      toast({ title: erroLimite.titulo, description: erroLimite.descricao, variant: "destructive" });
      return;
    }

    setAnalisando(true);
    try {
      // Preparar contexto do medicamento para a IA
      const contextoMedicamento = medicamentoSelecionado
        ? {
            name: medicamentoSelecionado.name,
            brandName: medicamentoSelecionado.brandName,
            activeIngredient: medicamentoSelecionado.activeIngredient,
            therapeuticClass: medicamentoSelecionado.therapeuticClass,
            minDose: medicamentoSelecionado.minDose,
            maxDose: medicamentoSelecionado.maxDose,
            unit: medicamentoSelecionado.unit,
          }
        : undefined;

      // Preparar lista de medicamentos EXCLUSIVOS do paciente selecionado + dose atual
      const medicamentosParaChecagem = resolvePatientActiveMedications(
        pacienteSelecionado,
        todosMedicamentos,
        medicamentoSelecionado
      );

      const estadoSubjetivoPayload = {
        mood: humor[0],
        energy: energia[0],
        sleep: sono[0],
        effects: efeitos,
        ...(usarEscalasClinicas
          ? {
              phq2Score,
              gad2Score,
              cgiSeverity,
            }
          : {}),
      };

      const resultado = await analyzeDose(
        {
          patientId: pacienteIdSelecionado,
          medicationId: medicamentoIdSelecionado,
          dose: quantidadeDose,
          time: horarioDose,
          indication: indicacao,
        },
        estadoSubjetivoPayload,
        contextoMedicamento,
        medicamentosParaChecagem,
        nivelConfianca,
        pacienteSelecionado?.allergies
      );
      setResultadoAnalise(resultado);
      setErroParecerIA(null);
      setParecerSalvoNoHistorico(false);
      setUltimoContextoIA({
        patientId: pacienteIdSelecionado,
        input: {
          patient: pacienteSelecionado,
          medication: contextoMedicamento,
          currentMedicationId: medicamentoIdSelecionado,
          doseAmount: quantidadeDose,
          administrationTime: horarioDose,
          indication: indicacao,
          activeMedications: medicamentosParaChecagem,
          subjectiveState: estadoSubjetivoPayload,
          deterministicResult: resultado,
        },
      });

      // Salvar no histórico (Firebase ou Spring Boot)
      try {
        const savedId = await saveDose(
          {
            patientId: pacienteIdSelecionado,
            medicationId: medicamentoIdSelecionado,
            doseAmount: quantidadeDose,
            time: horarioDose,
            indication: indicacao,
            subjectiveState: estadoSubjetivoPayload,
            analysis: resultado,
            timestamp: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
          effectiveUserId,
          { patientName: pacienteSelecionado?.name, medicationName: medicamentoSelecionado?.name },
          { name: user.displayName || undefined, email: user.email || undefined }
        );
        setUltimoDoseId(savedId || null);

        setMostrarResultado(true);
        toast({
          title: "Dose Registrada!",
          description: "Dados salvos com sucesso no histórico.",
        });
      } catch (erroSalvar) {
        console.error("Falha ao salvar dose:", erroSalvar);
        setUltimoDoseId(null);
        toast({
          title: "Erro ao salvar",
          description: "Análise concluída, mas falha ao salvar no histórico.",
          variant: "destructive",
        });
        // Exibir resultado mesmo se falhar ao salvar
        setMostrarResultado(true);
      }
    } catch {
      toast({
        title: "Erro na análise",
        description: "Falha ao processar análise da dose.",
        variant: "destructive",
      });
    } finally {
      setAnalisando(false);
    }
  };

  const gerarParecerIA = async (options?: { forceRefresh?: boolean }) => {
    if (!ultimoContextoIA || !resultadoAnalise || !effectiveUserId) {
      return;
    }

    setGerandoParecerIA(true);
    setErroParecerIA(null);
    try {
      let recentDoses = undefined;
      try {
        recentDoses = await getDoses(effectiveUserId, {
          patientId: ultimoContextoIA.patientId,
          limit: 10,
        });
      } catch {
        // Fallback seguro: segue com análise pontual se histórico recente não puder ser lido
      }

      const payload = buildAnonymizedAiDosagePayload({
        ...ultimoContextoIA.input,
        recentDoses,
        excludeDoseId: ultimoDoseId,
      });

      const narrative = await requestAiDosageAnalysis(effectiveUserId, payload, options);
      const analiseAtualizada: AnalysisResult = {
        ...resultadoAnalise,
        aiNarrative: narrative,
      };
      setResultadoAnalise(analiseAtualizada);

      if (ultimoDoseId) {
        try {
          await updateDoseAnalysis(ultimoDoseId, analiseAtualizada, effectiveUserId);
          setParecerSalvoNoHistorico(true);
        } catch (erroPersistir) {
          console.error("Falha ao persistir parecer de IA no histórico:", erroPersistir);
          toast({
            title: "Parecer gerado",
            description: "O parecer foi exibido, mas não pôde ser anexado ao registro salvo.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      const mensagem =
        error instanceof Error && error.message
          ? error.message
          : "Não foi possível gerar o parecer complementar agora.";
      setErroParecerIA(mensagem);
    } finally {
      setGerandoParecerIA(false);
    }
  };

  const novoRegistro = () => {
    setMostrarResultado(false);
    setResultadoAnalise(null);
    setUltimoDoseId(null);
    setUltimoContextoIA(null);
    setErroParecerIA(null);
    setParecerSalvoNoHistorico(false);
  };

  return {
    analisando,
    resultadoAnalise,
    mostrarResultado,
    gerandoParecerIA,
    erroParecerIA,
    parecerSalvoNoHistorico,
    enviarDose,
    gerarParecerIA,
    novoRegistro,
  };
}
