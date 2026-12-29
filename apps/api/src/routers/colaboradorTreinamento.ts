import { os } from "@orpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import {
  colaboradorTreinamentos,
  colaboradores,
  treinamentos,
  movimentacoes,
} from "../db/schema";
import {
  colaboradorTreinamentoSchema,
  colaboradorTreinamentoInputSchema,
  colaboradorTreinamentoUpdateSchema,
} from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroConflito,
  erroRequisicaoInvalida,
} from "../lib/errors";

const registroDetalhadoSchema = colaboradorTreinamentoSchema.extend({
  treinamentoNome: z.string(),
  treinamentoNorma: z.string().nullable(),
  colaboradorNome: z.string(),
  colaboradorMatricula: z.string(),
});

function toDetalhado(id: string) {
  const r = db
    .select()
    .from(colaboradorTreinamentos)
    .where(eq(colaboradorTreinamentos.id, id))
    .get();
  if (!r) throw erroNaoEncontrado("Treinamento do colaborador não encontrado");

  const t = db
    .select()
    .from(treinamentos)
    .where(eq(treinamentos.id, r.treinamentoId))
    .get();
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, r.colaboradorId))
    .get();

  return {
    ...r,
    treinamentoNome: t?.nome ?? "—",
    treinamentoNorma: t?.norma ?? null,
    colaboradorNome: colab?.nome ?? "—",
    colaboradorMatricula: colab?.matricula ?? "—",
  };
}

function registrarMovimentacao(params: {
  colaboradorId: string;
  tipo: "treinamento_registrado" | "treinamento_atualizado";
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

function validarRegistro(params: {
  colaboradorId: string;
  treinamentoId: string;
  dataRealizacao: string;
  dataValidade?: string;
}) {
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, params.colaboradorId))
    .get();
  if (!colab) throw erroNaoEncontrado("Colaborador não encontrado");
  if (colab.status === "desligado") {
    throw erroConflito(
      "Não é possível registrar treinamento para colaborador desligado"
    );
  }

  const treinamento = db
    .select()
    .from(treinamentos)
    .where(eq(treinamentos.id, params.treinamentoId))
    .get();
  if (!treinamento) throw erroNaoEncontrado("Treinamento não encontrado");
  if (treinamento.ativo === 0) {
    throw erroConflito(
      "Treinamento está inativo e não pode ser registrado"
    );
  }

  if (Number.isNaN(Date.parse(params.dataRealizacao))) {
    throw erroRequisicaoInvalida("Data de realização inválida");
  }
  if (params.dataRealizacao < colab.dataAdmissao) {
    throw erroRequisicaoInvalida(
      "A data de realização não pode ser anterior à admissão"
    );
  }

  let dataValidade: string | null = null;
  if (params.dataValidade) {
    if (Number.isNaN(Date.parse(params.dataValidade))) {
      throw erroRequisicaoInvalida("Data de validade inválida");
    }
    if (params.dataValidade < params.dataRealizacao) {
      throw erroRequisicaoInvalida(
        "A validade do treinamento não pode ser anterior à data de realização"
      );
    }
    dataValidade = params.dataValidade;
  } else if (treinamento.validadeMeses && treinamento.validadeMeses > 0) {
    dataValidade = somarMeses(params.dataRealizacao, treinamento.validadeMeses);
  }

  return { colab, treinamento, dataValidade };
}

export const listarPorColaborador = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(registroDetalhadoSchema))
  .handler(async ({ input }) => {
    const lista = db
      .select()
      .from(colaboradorTreinamentos)
      .where(eq(colaboradorTreinamentos.colaboradorId, input.colaboradorId))
      .orderBy(desc(colaboradorTreinamentos.dataRealizacao))
      .all();
    return lista.map((r) => toDetalhado(r.id));
  });

export const listarTodos = os
  .output(z.array(registroDetalhadoSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(colaboradorTreinamentos)
      .orderBy(desc(colaboradorTreinamentos.dataRealizacao))
      .all();
    return lista.map((r) => toDetalhado(r.id));
  });

// Treinamentos com validade dentro dos próximos N dias (ou já vencidos)
export const listarVencendo = os
  .input(z.object({ dias: z.number().int().min(0).default(30) }).optional())
  .output(z.array(registroDetalhadoSchema))
  .handler(async ({ input }) => {
    const dias = input?.dias ?? 30;
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    const limiteISO = limite.toISOString().slice(0, 10);

    const todos = db.select().from(colaboradorTreinamentos).all();
    return todos
      .filter((r) => r.dataValidade && r.dataValidade <= limiteISO)
      .map((r) => toDetalhado(r.id));
  });

export const registrar = os
  .input(colaboradorTreinamentoInputSchema)
  .output(registroDetalhadoSchema)
  .handler(async ({ input }) => {
    const { treinamento, dataValidade } = validarRegistro(input);

    const novo = {
      id: crypto.randomUUID(),
      colaboradorId: input.colaboradorId,
      treinamentoId: input.treinamentoId,
      dataRealizacao: input.dataRealizacao,
      dataValidade,
      instrutor: input.instrutor || null,
      observacao: input.observacao || null,
      certificadoUrl: input.certificadoUrl || null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(colaboradorTreinamentos).values(novo).run();

    const detalhes = JSON.stringify({
      treinamentoId: treinamento.id,
      treinamentoNome: treinamento.nome,
      norma: treinamento.norma,
      dataRealizacao: novo.dataRealizacao,
      dataValidade: novo.dataValidade,
    });

    registrarMovimentacao({
      colaboradorId: input.colaboradorId,
      tipo: "treinamento_registrado",
      data: novo.dataRealizacao,
      motivo: `Treinamento: ${treinamento.nome}`,
      detalhes,
    });

    return toDetalhado(novo.id);
  });

export const atualizar = os
  .input(colaboradorTreinamentoUpdateSchema)
  .output(registroDetalhadoSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradorTreinamentos)
      .where(eq(colaboradorTreinamentos.id, input.id))
      .get();
    if (!existente) {
      throw erroNaoEncontrado("Treinamento do colaborador não encontrado");
    }

    const { treinamento, dataValidade } = validarRegistro({
      colaboradorId: existente.colaboradorId,
      treinamentoId: input.treinamentoId,
      dataRealizacao: input.dataRealizacao,
      dataValidade: input.dataValidade,
    });

    db.update(colaboradorTreinamentos)
      .set({
        treinamentoId: input.treinamentoId,
        dataRealizacao: input.dataRealizacao,
        dataValidade,
        instrutor: input.instrutor || null,
        observacao: input.observacao || null,
        certificadoUrl: input.certificadoUrl || null,
      })
      .where(eq(colaboradorTreinamentos.id, input.id))
      .run();

    const detalhes = JSON.stringify({
      treinamentoId: treinamento.id,
      treinamentoNome: treinamento.nome,
      norma: treinamento.norma,
      dataRealizacao: input.dataRealizacao,
      dataValidade,
    });

    registrarMovimentacao({
      colaboradorId: existente.colaboradorId,
      tipo: "treinamento_atualizado",
      data: input.dataRealizacao,
      motivo: `Treinamento atualizado: ${treinamento.nome}`,
      detalhes,
    });

    return toDetalhado(input.id);
  });

export const excluir = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradorTreinamentos)
      .where(eq(colaboradorTreinamentos.id, input.id))
      .get();
    if (!existente) {
      throw erroNaoEncontrado("Treinamento do colaborador não encontrado");
    }
    db.delete(colaboradorTreinamentos)
      .where(eq(colaboradorTreinamentos.id, input.id))
      .run();
    return { sucesso: true };
  });
