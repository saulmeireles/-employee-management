import { os } from "@orpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { treinamentos, colaboradorTreinamentos } from "../db/schema";
import {
  treinamentoSchema,
  treinamentoInputSchema,
  treinamentoUpdateSchema,
} from "@gestao/shared";
import { erroNaoEncontrado, erroConflito } from "../lib/errors";

export const listarTreinamentos = os
  .output(z.array(treinamentoSchema))
  .handler(async () => {
    return db.select().from(treinamentos).all();
  });

export const obterTreinamento = os
  .input(z.object({ id: z.string() }))
  .output(treinamentoSchema)
  .handler(async ({ input }) => {
    const t = db
      .select()
      .from(treinamentos)
      .where(eq(treinamentos.id, input.id))
      .get();
    if (!t) throw erroNaoEncontrado("Treinamento não encontrado");
    return t;
  });

export const criarTreinamento = os
  .input(treinamentoInputSchema)
  .output(treinamentoSchema)
  .handler(async ({ input }) => {
    const novo = {
      id: crypto.randomUUID(),
      nome: input.nome,
      norma: input.norma || null,
      validadeMeses: input.validadeMeses ?? null,
      cargaHoraria: input.cargaHoraria ?? null,
      ativo: input.ativo ?? 1,
      criadoEm: new Date().toISOString(),
    };
    db.insert(treinamentos).values(novo).run();
    return novo;
  });

export const atualizarTreinamento = os
  .input(treinamentoUpdateSchema)
  .output(treinamentoSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(treinamentos)
      .where(eq(treinamentos.id, input.id))
      .get();
    if (!existente) throw erroNaoEncontrado("Treinamento não encontrado");

    const { id, ...dados } = input;
    db.update(treinamentos)
      .set({
        nome: dados.nome ?? existente.nome,
        norma:
          dados.norma !== undefined ? dados.norma || null : existente.norma,
        validadeMeses:
          dados.validadeMeses !== undefined
            ? dados.validadeMeses
            : existente.validadeMeses,
        cargaHoraria:
          dados.cargaHoraria !== undefined
            ? dados.cargaHoraria
            : existente.cargaHoraria,
        ativo: dados.ativo ?? existente.ativo,
      })
      .where(eq(treinamentos.id, id))
      .run();

    return db.select().from(treinamentos).where(eq(treinamentos.id, id)).get()!;
  });

export const excluirTreinamento = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(treinamentos)
      .where(eq(treinamentos.id, input.id))
      .get();
    if (!existente) throw erroNaoEncontrado("Treinamento não encontrado");

    const registros = db
      .select()
      .from(colaboradorTreinamentos)
      .where(eq(colaboradorTreinamentos.treinamentoId, input.id))
      .all();

    if (registros.length > 0) {
      throw erroConflito(
        `Não é possível excluir: ${registros.length} registro(s) de treinamento vinculado(s) a este treinamento. Considere desativá-lo.`
      );
    }

    db.delete(treinamentos).where(eq(treinamentos.id, input.id)).run();
    return { sucesso: true };
  });
