import { os } from "@orpc/server";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { requisitosItens, setores, itens } from "../db/schema";
import { erroNaoEncontrado } from "../lib/errors";

const requisitoSchema = z.object({
  id: z.string(),
  setorId: z.string(),
  itemId: z.string(),
  obrigatorio: z.number(),
});

export const listarRequisitosPorSetor = os
  .input(z.object({ setorId: z.string() }))
  .output(z.array(requisitoSchema))
  .handler(async ({ input }) => {
    return db
      .select()
      .from(requisitosItens)
      .where(eq(requisitosItens.setorId, input.setorId))
      .all();
  });

export const listarTodosRequisitos = os
  .output(z.array(requisitoSchema))
  .handler(async () => {
    return db.select().from(requisitosItens).all();
  });

export const definirRequisitosDoSetor = os
  .input(
    z.object({
      setorId: z.string(),
      itemIds: z.array(z.string()),
    })
  )
  .output(z.array(requisitoSchema))
  .handler(async ({ input }) => {
    const setor = db
      .select()
      .from(setores)
      .where(eq(setores.id, input.setorId))
      .get();
    if (!setor) throw erroNaoEncontrado("Setor não encontrado");

    // valida itens
    for (const itemId of input.itemIds) {
      const item = db.select().from(itens).where(eq(itens.id, itemId)).get();
      if (!item) throw erroNaoEncontrado(`Item ${itemId} não encontrado`);
    }

    // remove todos do setor e reinsere (transação simples)
    db.delete(requisitosItens)
      .where(eq(requisitosItens.setorId, input.setorId))
      .run();

    if (input.itemIds.length > 0) {
      db.insert(requisitosItens)
        .values(
          input.itemIds.map((itemId) => ({
            id: crypto.randomUUID(),
            setorId: input.setorId,
            itemId,
            obrigatorio: 1,
          }))
        )
        .run();
    }

    return db
      .select()
      .from(requisitosItens)
      .where(eq(requisitosItens.setorId, input.setorId))
      .all();
  });

export const adicionarRequisito = os
  .input(z.object({ setorId: z.string(), itemId: z.string() }))
  .output(requisitoSchema)
  .handler(async ({ input }) => {
    const setor = db
      .select()
      .from(setores)
      .where(eq(setores.id, input.setorId))
      .get();
    if (!setor) throw erroNaoEncontrado("Setor não encontrado");

    const item = db.select().from(itens).where(eq(itens.id, input.itemId)).get();
    if (!item) throw erroNaoEncontrado("Item não encontrado");

    const existente = db
      .select()
      .from(requisitosItens)
      .where(
        and(
          eq(requisitosItens.setorId, input.setorId),
          eq(requisitosItens.itemId, input.itemId)
        )
      )
      .get();

    if (existente) return existente;

    const novo = {
      id: crypto.randomUUID(),
      setorId: input.setorId,
      itemId: input.itemId,
      obrigatorio: 1,
    };
    db.insert(requisitosItens).values(novo).run();
    return novo;
  });

export const removerRequisito = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(requisitosItens)
      .where(eq(requisitosItens.id, input.id))
      .get();
    if (!existente) throw erroNaoEncontrado("Requisito não encontrado");

    db.delete(requisitosItens).where(eq(requisitosItens.id, input.id)).run();
    return { sucesso: true };
  });