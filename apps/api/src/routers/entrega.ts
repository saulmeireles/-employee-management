import { os } from "@orpc/server";
import { eq, and, isNull, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { entregas, itens, colaboradores, movimentacoes } from "../db/schema";
import {
  entregaSchema,
  entregaInputSchema,
  entregaDevolucaoInputSchema,
} from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroConflito,
  erroRequisicaoInvalida,
} from "../lib/errors";

// Saída enriquecida: inclui nome do item e do colaborador para facilitar o front
const entregaDetalhadaSchema = entregaSchema.extend({
  itemNome: z.string(),
  itemTipo: z.string(),
  itemCategoria: z.string(),
  ca: z.string().nullable(),
  caValidade: z.string().nullable(),
  colaboradorNome: z.string(),
  colaboradorMatricula: z.string(),
});

function toDetalhada(id: string) {
  const e = db.select().from(entregas).where(eq(entregas.id, id)).get();
  if (!e) throw erroNaoEncontrado("Entrega não encontrada");

  const item = db.select().from(itens).where(eq(itens.id, e.itemId)).get();
  const colab = db
    .select()
    .from(colaboradores)
    .where(eq(colaboradores.id, e.colaboradorId))
    .get();

  return {
    ...e,
    itemNome: item?.nome ?? "—",
    itemTipo: item?.tipo ?? "—",
    itemCategoria: item?.categoria ?? "—",
    ca: item?.ca ?? null,
    caValidade: item?.caValidade ?? null,
    colaboradorNome: colab?.nome ?? "—",
    colaboradorMatricula: colab?.matricula ?? "—",
  };
}

function registrarMovimentacao(params: {
  colaboradorId: string;
  tipo: "entrega_item" | "devolucao_item";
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

// ─── Registrar entrega ─────────────────────────────────────
export const registrarEntrega = os
  .input(entregaInputSchema)
  .output(entregaDetalhadaSchema)
  .handler(async ({ input }) => {
    const colab = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.colaboradorId))
      .get();
    if (!colab) throw erroNaoEncontrado("Colaborador não encontrado");
    if (colab.status === "desligado")
      throw erroConflito("Não é possível entregar item a colaborador desligado");

    const item = db.select().from(itens).where(eq(itens.id, input.itemId)).get();
    if (!item) throw erroNaoEncontrado("Item não encontrado");
    if (item.ativo === 0)
      throw erroConflito("Item está inativo e não pode ser entregue");

    if (input.dataEntrega < colab.dataAdmissao) {
      throw erroRequisicaoInvalida(
        "A data de entrega não pode ser anterior à admissão"
      );
    }

    if (input.dataValidade && input.dataValidade < input.dataEntrega) {
      throw erroRequisicaoInvalida(
        "A validade do item não pode ser anterior à data de entrega"
      );
    }

    const nova = {
      id: crypto.randomUUID(),
      colaboradorId: input.colaboradorId,
      itemId: input.itemId,
      quantidade: input.quantidade,
      dataEntrega: input.dataEntrega,
      dataValidade: input.dataValidade || null,
      dataDevolucao: null,
      motivoDevolucao: null,
      observacao: input.observacao ?? null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(entregas).values(nova).run();

    const detalhes = JSON.stringify({
      itemId: item.id,
      itemNome: item.nome,
      itemTipo: item.tipo,
      quantidade: input.quantidade,
    });

    registrarMovimentacao({
      colaboradorId: input.colaboradorId,
      tipo: "entrega_item",
      data: input.dataEntrega,
      motivo: `Entrega: ${item.nome}`,
      detalhes,
    });

    return toDetalhada(nova.id);
  });

// ─── Devolver item ─────────────────────────────────────────
export const devolverEntrega = os
  .input(entregaDevolucaoInputSchema)
  .output(entregaDetalhadaSchema)
  .handler(async ({ input }) => {
    const e = db.select().from(entregas).where(eq(entregas.id, input.id)).get();
    if (!e) throw erroNaoEncontrado("Entrega não encontrada");
    if (e.dataDevolucao)
      throw erroConflito("Esta entrega já foi devolvida");

    if (input.dataDevolucao < e.dataEntrega) {
      throw erroRequisicaoInvalida(
        "A data de devolução não pode ser anterior à entrega"
      );
    }

    db.update(entregas)
      .set({
        dataDevolucao: input.dataDevolucao,
        motivoDevolucao: input.motivoDevolucao,
        observacao: input.observacao ?? e.observacao,
      })
      .where(eq(entregas.id, input.id))
      .run();

    const item = db.select().from(itens).where(eq(itens.id, e.itemId)).get();

    const detalhes = JSON.stringify({
      itemId: e.itemId,
      itemNome: item?.nome ?? "—",
      motivo: input.motivoDevolucao,
    });

    registrarMovimentacao({
      colaboradorId: e.colaboradorId,
      tipo: "devolucao_item",
      data: input.dataDevolucao,
      motivo: `Devolução: ${item?.nome ?? "—"} (${input.motivoDevolucao})`,
      detalhes,
    });

    return toDetalhada(input.id);
  });

// ─── Listagens ─────────────────────────────────────────────
export const listarEntregasPorColaborador = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(entregaDetalhadaSchema))
  .handler(async ({ input }) => {
    const lista = db
      .select()
      .from(entregas)
      .where(eq(entregas.colaboradorId, input.colaboradorId))
      .orderBy(desc(entregas.dataEntrega))
      .all();
    return lista.map((e) => toDetalhada(e.id));
  });

export const listarEntregasAtivas = os
  .output(z.array(entregaDetalhadaSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(entregas)
      .where(isNull(entregas.dataDevolucao))
      .orderBy(desc(entregas.dataEntrega))
      .all();
    return lista.map((e) => toDetalhada(e.id));
  });

// Entregas ativas cujo CA vence nos próximos N dias ou já venceu
export const listarEntregasVencendo = os
  .input(z.object({ dias: z.number().int().min(0).default(30) }).optional())
  .output(z.array(entregaDetalhadaSchema))
  .handler(async ({ input }) => {
    const dias = input?.dias ?? 30;
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    const limiteISO = limite.toISOString().slice(0, 10);

    const ativas = db
      .select()
      .from(entregas)
      .where(isNull(entregas.dataDevolucao))
      .all();

    const resultado = ativas
      .map((e) => toDetalhada(e.id))
      .filter((e) => e.caValidade && e.caValidade <= limiteISO);

    return resultado;
  });

// Listagem "achatada" (join direto) para telas de listagem global
export const listarTodasEntregas = os
  .output(z.array(entregaDetalhadaSchema))
  .handler(async () => {
    const lista = db
      .select()
      .from(entregas)
      .orderBy(desc(entregas.dataEntrega))
      .all();
    return lista.map((e) => toDetalhada(e.id));
  });