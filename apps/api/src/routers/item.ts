import { os } from "@orpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { itens, entregas } from "../db/schema";
import { itemSchema, itemInputSchema, itemUpdateSchema } from "@gestao/shared";
import { erroNaoEncontrado, erroConflito } from "../lib/errors";

export const listarItens = os
  .output(z.array(itemSchema))
  .handler(async () => {
    return db.select().from(itens).all();
  });

export const obterItem = os
  .input(z.object({ id: z.string() }))
  .output(itemSchema)
  .handler(async ({ input }) => {
    const item = db.select().from(itens).where(eq(itens.id, input.id)).get();
    if (!item) throw erroNaoEncontrado("Item não encontrado");
    return item;
  });

export const criarItem = os
  .input(itemInputSchema)
  .output(itemSchema)
  .handler(async ({ input }) => {
    const novo = {
      id: crypto.randomUUID(),
      nome: input.nome,
      tipo: input.tipo,
      categoria: input.categoria,
      ca: input.ca || null,
      caValidade: input.caValidade || null,
      ativo: 1,
      criadoEm: new Date().toISOString(),
    };
    db.insert(itens).values(novo).run();
    return novo;
  });

export const atualizarItem = os
  .input(itemUpdateSchema.extend({ id: z.string() }))
  .output(itemSchema)
  .handler(async ({ input }) => {
    const existente = db.select().from(itens).where(eq(itens.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("Item não encontrado");

    const { id, ...dados } = input;

    db.update(itens)
      .set({
        nome: dados.nome ?? existente.nome,
        tipo: dados.tipo ?? existente.tipo,
        categoria: dados.categoria ?? existente.categoria,
        ca: dados.ca !== undefined ? dados.ca || null : existente.ca,
        caValidade:
          dados.caValidade !== undefined
            ? dados.caValidade || null
            : existente.caValidade,
        ativo: dados.ativo ?? existente.ativo,
      })
      .where(eq(itens.id, id))
      .run();

    return db.select().from(itens).where(eq(itens.id, id)).get()!;
  });

export const excluirItem = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db.select().from(itens).where(eq(itens.id, input.id)).get();
    if (!existente) throw erroNaoEncontrado("Item não encontrado");

    const usos = db
      .select()
      .from(entregas)
      .where(eq(entregas.itemId, input.id))
      .all();

    if (usos.length > 0) {
      throw erroConflito(
        `Não é possível excluir: ${usos.length} entrega(s) vinculada(s) a este item. Considere desativá-lo.`
      );
    }

    db.delete(itens).where(eq(itens.id, input.id)).run();
    return { sucesso: true };
  });