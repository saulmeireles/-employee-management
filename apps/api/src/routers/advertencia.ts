import { os } from "@orpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { advertencias, colaboradores, movimentacoes } from "../db/schema";
import {
  advertenciaSchema,
  advertenciaInputSchema,
  advertenciaUpdateSchema,
} from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroRequisicaoInvalida,
} from "../lib/errors";

const advertenciaDetalhadaSchema = advertenciaSchema.extend({
  colaboradorNome: z.string(),
  colaboradorMatricula: z.string(),
});

function toDetalhado(id: string) {
  const a = db
    .select()
    .from(advertencias)
    .where(eq(advertencias.id, id))
    .get();
  if (!a) throw erroNaoEncontrado("Advertência não encontrada");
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
  tipo: "advertencia_registrada" | "advertencia_atualizada";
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

export const listarPorColaborador = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(advertenciaDetalhadaSchema))
  .handler(async ({ input }) => {
    const lista = db
      .select()
      .from(advertencias)
      .where(eq(advertencias.colaboradorId, input.colaboradorId))
      .orderBy(desc(advertencias.data))
      .all();
    return lista.map((a) => toDetalhado(a.id));
  });

export const listarTodas = os
  .output(z.array(advertenciaDetalhadaSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(advertencias)
      .orderBy(desc(advertencias.data))
      .all();
    return lista.map((a) => toDetalhado(a.id));
  });

export const registrar = os
  .input(advertenciaInputSchema)
  .output(advertenciaDetalhadaSchema)
  .handler(async ({ input }) => {
    const colab = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.colaboradorId))
      .get();
    if (!colab) throw erroNaoEncontrado("Colaborador não encontrado");

    if (Number.isNaN(Date.parse(input.data))) {
      throw erroRequisicaoInvalida("Data inválida");
    }
    if (input.data < colab.dataAdmissao) {
      throw erroRequisicaoInvalida(
        "A data não pode ser anterior à admissão"
      );
    }
    if (input.assinadoEm && input.assinadoEm < input.data) {
      throw erroRequisicaoInvalida(
        "A data de assinatura não pode ser anterior à data da advertência"
      );
    }

    const nova = {
      id: crypto.randomUUID(),
      colaboradorId: input.colaboradorId,
      tipo: input.tipo,
      data: input.data,
      motivo: input.motivo,
      descricao: input.descricao ?? null,
      documentoUrl: input.documentoUrl || null,
      assinadoEm: input.assinadoEm || null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(advertencias).values(nova).run();

    const detalhes = JSON.stringify({
      advertenciaId: nova.id,
      tipo: nova.tipo,
      motivo: nova.motivo,
      data: nova.data,
      assinadoEm: nova.assinadoEm,
    });

    registrarMovimentacao({
      colaboradorId: input.colaboradorId,
      tipo: "advertencia_registrada",
      data: input.data,
      motivo: `${input.tipo === "advertencia" ? "Advertência" : "Orientação"}: ${input.motivo}`,
      detalhes,
    });

    return toDetalhado(nova.id);
  });

export const atualizar = os
  .input(advertenciaUpdateSchema)
  .output(advertenciaDetalhadaSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(advertencias)
      .where(eq(advertencias.id, input.id))
      .get();
    if (!existente) throw erroNaoEncontrado("Advertência não encontrada");

    const colab = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, existente.colaboradorId))
      .get();

    if (colab && input.data < colab.dataAdmissao) {
      throw erroRequisicaoInvalida(
        "A data não pode ser anterior à admissão"
      );
    }
    if (input.assinadoEm && input.assinadoEm < input.data) {
      throw erroRequisicaoInvalida(
        "A data de assinatura não pode ser anterior à data da advertência"
      );
    }

    db.update(advertencias)
      .set({
        tipo: input.tipo,
        data: input.data,
        motivo: input.motivo,
        descricao: input.descricao ?? null,
        documentoUrl: input.documentoUrl || null,
        assinadoEm: input.assinadoEm || null,
      })
      .where(eq(advertencias.id, input.id))
      .run();

    const detalhes = JSON.stringify({
      advertenciaId: input.id,
      tipo: input.tipo,
      motivo: input.motivo,
      data: input.data,
      assinadoEm: input.assinadoEm || null,
    });

    registrarMovimentacao({
      colaboradorId: existente.colaboradorId,
      tipo: "advertencia_atualizada",
      data: input.data,
      motivo: `${input.tipo === "advertencia" ? "Advertência" : "Orientação"} atualizada: ${input.motivo}`,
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
      .from(advertencias)
      .where(eq(advertencias.id, input.id))
      .get();
    if (!existente) throw erroNaoEncontrado("Advertência não encontrada");
    db.delete(advertencias).where(eq(advertencias.id, input.id)).run();
    return { sucesso: true };
  });