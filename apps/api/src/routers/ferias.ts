import { os } from "@orpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { ferias, colaboradores, movimentacoes } from "../db/schema";
import {
  feriasSchema,
  feriasInputSchema,
  feriasUpdateSchema,
  feriasStatusInputSchema,
} from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroConflito,
  erroRequisicaoInvalida,
} from "../lib/errors";

const feriasDetalhadaSchema = feriasSchema.extend({
  colaboradorNome: z.string(),
  colaboradorMatricula: z.string(),
});

function toDetalhado(id: string) {
  const f = db.select().from(ferias).where(eq(ferias.id, id)).get();
  if (!f) throw erroNaoEncontrado("Férias não encontradas");
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, f.colaboradorId))
    .get();
  return {
    ...f,
    colaboradorNome: colab?.nome ?? "—",
    colaboradorMatricula: colab?.matricula ?? "—",
  };
}

function registrarMovimentacao(params: {
  colaboradorId: string;
  tipo:
    | "ferias_programada"
    | "ferias_aprovada"
    | "ferias_gozada"
    | "ferias_cancelada";
  data: string;
  motivo?: string;
  detalhes?: string;
}) {
  db.insert(movimentacoes)
    .values({
      id: crypto.randomUUID(),
      colaboradorId: params.colaboradorId,
      tipo: params.tipo,
      data: params.data,
      motivo: params.motivo ?? null,
      detalhes: params.detalhes ?? null,
      criadoEm: new Date().toISOString(),
    })
    .run();
}

// Soma meses preservando o dia, ajustando para o último dia do mês quando necessário
function somarMeses(dataISO: string, meses: number): string {
  const [ano, mes, dia] = dataISO.slice(0, 10).split("-").map(Number);
  const total = ano * 12 + (mes - 1) + meses;
  const anoNovo = Math.floor(total / 12);
  const mesNovo = (total % 12) + 1;
  const ultimoDia = new Date(Date.UTC(anoNovo, mesNovo, 0)).getUTCDate();
  const diaNovo = Math.min(dia, ultimoDia);
  return `${String(anoNovo).padStart(4, "0")}-${String(mesNovo).padStart(2, "0")}-${String(diaNovo).padStart(2, "0")}`;
}

function diasEntre(inicioISO: string, fimISO: string): number {
  const ini = new Date(inicioISO + "T00:00:00Z").getTime();
  const fim = new Date(fimISO + "T00:00:00Z").getTime();
  if (Number.isNaN(ini) || Number.isNaN(fim)) return NaN;
  return Math.floor((fim - ini) / (1000 * 60 * 60 * 24)) + 1;
}

// Validações comuns de datas/regras de férias
function validarFerias(params: {
  colaboradorId: string;
  dataInicio: string;
  dataFim: string;
  abono: boolean;
  ignorarFeriasId?: string;
}) {
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, params.colaboradorId))
    .get();
  if (!colab) throw erroNaoEncontrado("Colaborador não encontrado");
  if (colab.status === "desligado") {
    throw erroConflito("Não é possível registrar férias para colaborador desligado");
  }

  if (
    Number.isNaN(Date.parse(params.dataInicio)) ||
    Number.isNaN(Date.parse(params.dataFim))
  ) {
    throw erroRequisicaoInvalida("Datas inválidas");
  }
  if (params.dataFim < params.dataInicio) {
    throw erroRequisicaoInvalida(
      "A data de fim não pode ser anterior à data de início"
    );
  }

  const dias = diasEntre(params.dataInicio, params.dataFim);
  if (dias < 5) {
    throw erroRequisicaoInvalida(
      "O período de férias deve ter pelo menos 5 dias (regra simplificada)"
    );
  }
  if (dias > 30) {
    throw erroRequisicaoInvalida("O período de férias não pode exceder 30 dias");
  }

  // Período aquisitivo: precisa ter 12 meses completos de casa
  const inicioAquisitivo = somarMeses(colab.dataAdmissao, 12);
  if (params.dataInicio < inicioAquisitivo) {
    throw erroRequisicaoInvalida(
      "O colaborador ainda não completou 12 meses (período aquisitivo) para tirar férias"
    );
  }

  // Abono pecuniário: só se dias efetivos >= 20
  if (params.abono && dias < 20) {
    throw erroRequisicaoInvalida(
      "Abono pecuniário exige período de férias com pelo menos 20 dias"
    );
  }

  // Sobreposição com outras férias ativas do mesmo colaborador
  const existentes = db
    .select()
    .from(ferias)
    .where(eq(ferias.colaboradorId, params.colaboradorId))
    .all()
    .filter(
      (f) =>
        f.status !== "cancelada" &&
        (!params.ignorarFeriasId || f.id !== params.ignorarFeriasId)
    );

  for (const f of existentes) {
    const sobrepoe =
      params.dataInicio <= f.dataFim && params.dataFim >= f.dataInicio;
    if (sobrepoe) {
      throw erroConflito(
        `Período sobrepõe férias existentes (${f.dataInicio} a ${f.dataFim})`
      );
    }
  }

  return { colab, dias };
}

export const listarPorColaborador = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(feriasDetalhadaSchema))
  .handler(async ({ input }) => {
    const lista = db
      .select()
      .from(ferias)
      .where(eq(ferias.colaboradorId, input.colaboradorId))
      .orderBy(desc(ferias.dataInicio))
      .all();
    return lista.map((f) => toDetalhado(f.id));
  });

export const listarTodas = os
  .output(z.array(feriasDetalhadaSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(ferias)
      .orderBy(desc(ferias.dataInicio))
      .all();
    return lista.map((f) => toDetalhado(f.id));
  });

export const registrar = os
  .input(feriasInputSchema)
  .output(feriasDetalhadaSchema)
  .handler(async ({ input }) => {
    const abono = input.abono === true;
    const { dias } = validarFerias({
      colaboradorId: input.colaboradorId,
      dataInicio: input.dataInicio,
      dataFim: input.dataFim,
      abono,
    });

    const nova = {
      id: crypto.randomUUID(),
      colaboradorId: input.colaboradorId,
      dataInicio: input.dataInicio,
      dataFim: input.dataFim,
      dias,
      status: "programada" as const,
      abono: abono ? 1 : 0,
      observacao: input.observacao ?? null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(ferias).values(nova).run();

    const detalhes = JSON.stringify({
      feriasId: nova.id,
      dataInicio: nova.dataInicio,
      dataFim: nova.dataFim,
      dias: nova.dias,
      abono: nova.abono === 1,
    });

    registrarMovimentacao({
      colaboradorId: input.colaboradorId,
      tipo: "ferias_programada",
      data: input.dataInicio,
      motivo: `Férias programadas (${dias} dias)`,
      detalhes,
    });

    return toDetalhado(nova.id);
  });

export const atualizar = os
  .input(feriasUpdateSchema.extend({ id: z.string() }))
  .output(feriasDetalhadaSchema)
  .handler(async ({ input }) => {
    const existente = db.select().from(ferias).where(eq(ferias.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("Férias não encontradas");

    const abono = input.abono === true;
    const { dias } = validarFerias({
      colaboradorId: existente.colaboradorId,
      dataInicio: input.dataInicio,
      dataFim: input.dataFim,
      abono,
      ignorarFeriasId: input.id,
    });

    db.update(ferias)
      .set({
        dataInicio: input.dataInicio,
        dataFim: input.dataFim,
        dias,
        abono: abono ? 1 : 0,
        observacao: input.observacao ?? null,
      })
      .where(eq(ferias.id, input.id))
      .run();

    return toDetalhado(input.id);
  });

export const mudarStatus = os
  .input(feriasStatusInputSchema)
  .output(feriasDetalhadaSchema)
  .handler(async ({ input }) => {
    const existente = db.select().from(ferias).where(eq(ferias.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("Férias não encontradas");

    const atual = existente.status;
    const novo = input.status;

    if (atual === "gozada") {
      throw erroConflito("Férias já gozadas não podem mudar de status");
    }
    if (atual === "cancelada" && novo !== "cancelada") {
      throw erroConflito("Férias canceladas não podem ser reativadas");
    }
    if (novo === atual) {
      return toDetalhado(input.id);
    }

    // transições permitidas
    const permitidas: Record<string, string[]> = {
      programada: ["aprovada", "cancelada"],
      aprovada: ["gozada", "cancelada"],
      gozada: [],
      cancelada: [],
    };
    if (!permitidas[atual]?.includes(novo)) {
      throw erroConflito(
        `Não é possível mudar o status de "${atual}" para "${novo}"`
      );
    }

    db.update(ferias)
      .set({ status: novo })
      .where(eq(ferias.id, input.id))
      .run();

    const tipoMov =
      novo === "aprovada"
        ? "ferias_aprovada"
        : novo === "gozada"
        ? "ferias_gozada"
        : "ferias_cancelada";

    registrarMovimentacao({
      colaboradorId: existente.colaboradorId,
      tipo: tipoMov,
      data: new Date().toISOString().slice(0, 10),
      motivo: `Férias ${novo}`,
      detalhes: JSON.stringify({
        feriasId: existente.id,
        statusAnterior: atual,
        statusNovo: novo,
      }),
    });

    return toDetalhado(input.id);
  });

export const excluir = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db.select().from(ferias).where(eq(ferias.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("Férias não encontradas");
    db.delete(ferias).where(eq(ferias.id, input.id)).run();
    return { sucesso: true };
  });

// Colaboradores cujo período concessivo (admissão + 24 meses) está vencendo
// e que não têm férias gozadas/aprovadas cobrindo o período aquisitivo.
export const listarVencendo = os
  .input(z.object({ dias: z.number().int().min(0).default(60) }).optional())
  .output(
    z.array(
      z.object({
        colaboradorId: z.string(),
        colaboradorNome: z.string(),
        colaboradorMatricula: z.string(),
        dataAdmissao: z.string(),
        limiteConcessivo: z.string(),
        diasRestantes: z.number().int(),
      })
    )
  )
  .handler(async ({ input }) => {
    const dias = input?.dias ?? 60;
    const hoje = new Date().toISOString().slice(0, 10);
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    const limiteISO = limite.toISOString().slice(0, 10);

    const todos = db.select().from(colaboradores).all();
    const todasFerias = db.select().from(ferias).all();

    const resultado: {
      colaboradorId: string;
      colaboradorNome: string;
      colaboradorMatricula: string;
      dataAdmissao: string;
      limiteConcessivo: string;
      diasRestantes: number;
    }[] = [];

    for (const c of todos) {
      if (c.status === "desligado") continue;
      const limiteConcessivo = somarMeses(c.dataAdmissao, 24);
      if (limiteConcessivo > limiteISO) continue;
      if (limiteConcessivo < c.dataAdmissao) continue;

      // já tirou férias (gozada ou aprovada) após o período aquisitivo?
      const temFerias = todasFerias.some(
        (f) =>
          f.colaboradorId === c.id &&
          (f.status === "gozada" || f.status === "aprovada")
      );
      if (temFerias) continue;

      const diasRestantes = Math.floor(
        (new Date(limiteConcessivo).getTime() - new Date(hoje).getTime()) /
          (1000 * 60 * 60 * 24)
      );

      resultado.push({
        colaboradorId: c.id,
        colaboradorNome: c.nome,
        colaboradorMatricula: c.matricula,
        dataAdmissao: c.dataAdmissao,
        limiteConcessivo,
        diasRestantes,
      });
    }

    return resultado;
  });