import { os } from "@orpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { asos, colaboradores, movimentacoes } from "../db/schema";
import { asoSchema, asoInputSchema, asoUpdateSchema } from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroRequisicaoInvalida,
} from "../lib/errors";

const asoDetalhadoSchema = asoSchema.extend({
  colaboradorNome: z.string(),
  colaboradorMatricula: z.string(),
});

function toDetalhado(id: string) {
  const a = db.select().from(asos).where(eq(asos.id, id)).get();
  if (!a) throw erroNaoEncontrado("ASO não encontrado");
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, a.colaboradorId))
    .get();
  return {
    ...a,
    colaboradorNome: colab?.nome ?? "—",
    colaboradorMatricula: colab?.matricula ?? "—",
  };
}

function registrarMovimentacao(params: {
  colaboradorId: string;
  tipo: "aso_registrado" | "aso_atualizado";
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

export const listarAsosPorColaborador = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(asoDetalhadoSchema))
  .handler(async ({ input }) => {
    const lista = db
      .select()
      .from(asos)
      .where(eq(asos.colaboradorId, input.colaboradorId))
      .orderBy(desc(asos.dataEmissao))
      .all();
    return lista.map((a) => toDetalhado(a.id));
  });

export const listarTodosAsos = os
  .output(z.array(asoDetalhadoSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(asos)
      .orderBy(desc(asos.dataEmissao))
      .all();
    return lista.map((a) => toDetalhado(a.id));
  });

export const registrarAso = os
  .input(asoInputSchema)
  .output(asoDetalhadoSchema)
  .handler(async ({ input }) => {
    const colab = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.colaboradorId))
      .get();
    if (!colab) throw erroNaoEncontrado("Colaborador não encontrado");

    // Validações de coerência de datas
    if (Number.isNaN(Date.parse(input.dataEmissao))) {
      throw erroRequisicaoInvalida("Data de emissão inválida");
    }
    if (
      input.tipo !== "admissional" &&
      input.dataEmissao < colab.dataAdmissao
    ) {
      throw erroRequisicaoInvalida(
        "A data de emissão não pode ser anterior à admissão (exceto ASO admissional)"
      );
    }
    if (input.dataValidade) {
      if (Number.isNaN(Date.parse(input.dataValidade))) {
        throw erroRequisicaoInvalida("Data de validade inválida");
      }
      if (input.dataValidade < input.dataEmissao) {
        throw erroRequisicaoInvalida(
          "A validade do ASO não pode ser anterior à data de emissão"
        );
      }
    }

    const novo = {
      id: crypto.randomUUID(),
      colaboradorId: input.colaboradorId,
      tipo: input.tipo,
      dataEmissao: input.dataEmissao,
      dataValidade: input.dataValidade || null,
      resultado: input.resultado,
      observacao: input.observacao ?? null,
      anexoUrl: input.anexoUrl || null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(asos).values(novo).run();

    const detalhes = JSON.stringify({
      asoId: novo.id,
      tipo: novo.tipo,
      resultado: novo.resultado,
      dataEmissao: novo.dataEmissao,
      dataValidade: novo.dataValidade,
    });

    registrarMovimentacao({
      colaboradorId: input.colaboradorId,
      tipo: "aso_registrado",
      data: input.dataEmissao,
      motivo: `ASO ${input.tipo}`,
      detalhes,
    });

    return toDetalhado(novo.id);
  });

export const atualizarAso = os
  .input(asoUpdateSchema.extend({ id: z.string() }))
  .output(asoDetalhadoSchema)
  .handler(async ({ input }) => {
    const existente = db.select().from(asos).where(eq(asos.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("ASO não encontrado");

    const colab = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, existente.colaboradorId))
      .get();

    if (
      colab &&
      input.tipo !== "admissional" &&
      input.dataEmissao < colab.dataAdmissao
    ) {
      throw erroRequisicaoInvalida(
        "A data de emissão não pode ser anterior à admissão (exceto ASO admissional)"
      );
    }
    if (input.dataValidade && input.dataValidade < input.dataEmissao) {
      throw erroRequisicaoInvalida(
        "A validade do ASO não pode ser anterior à data de emissão"
      );
    }

    db.update(asos)
      .set({
        tipo: input.tipo,
        dataEmissao: input.dataEmissao,
        dataValidade: input.dataValidade || null,
        resultado: input.resultado,
        observacao: input.observacao ?? null,
        anexoUrl: input.anexoUrl || null,
      })
      .where(eq(asos.id, input.id))
      .run();

    const detalhes = JSON.stringify({
      asoId: input.id,
      tipo: input.tipo,
      resultado: input.resultado,
      dataEmissao: input.dataEmissao,
      dataValidade: input.dataValidade || null,
    });

    registrarMovimentacao({
      colaboradorId: existente.colaboradorId,
      tipo: "aso_atualizado",
      data: input.dataEmissao,
      motivo: `ASO ${input.tipo} atualizado`,
      detalhes,
    });

    return toDetalhado(input.id);
  });

export const excluirAso = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db.select().from(asos).where(eq(asos.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("ASO não encontrado");
    db.delete(asos).where(eq(asos.id, input.id)).run();
    return { sucesso: true };
  });

// ASOs com validade dentro dos próximos N dias (ou já vencidos)
export const listarAsosVencendo = os
  .input(z.object({ dias: z.number().int().min(0).default(30) }).optional())
  .output(z.array(asoDetalhadoSchema))
  .handler(async ({ input }) => {
    const dias = input?.dias ?? 30;
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    const limiteISO = limite.toISOString().slice(0, 10);

    const todos = db.select().from(asos).all();
    return todos
      .filter((a) => a.dataValidade && a.dataValidade <= limiteISO)
      .map((a) => toDetalhado(a.id));
  });