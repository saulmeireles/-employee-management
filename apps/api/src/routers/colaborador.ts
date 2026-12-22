import { os } from "@orpc/server";
import { db } from "../db";
import { colaboradores } from "../db/schema";
import { eq } from "drizzle-orm";
import { colaboradorSchema, colaboradorResponseSchema } from "@gestao/shared";
import { z } from "zod";

// Listar todos
export const listarColaboradores = os
  .output(z.array(colaboradorResponseSchema))
  .handler(async () => {
    return db.select().from(colaboradores).all();
  });

// Criar colaborador
export const criarColaborador = os
  .input(colaboradorSchema)
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const novo = {
      id: crypto.randomUUID(),
      ...input,
      criadoEm: new Date().toISOString(),
    };
    db.insert(colaboradores).values(novo).run();
    return novo;
  });

// Atualizar status
export const atualizarStatus = os
  .input(z.object({ id: z.string(), status: z.enum(["ativo", "inativo", "afastado"]) }))
  .handler(async ({ input }) => {
    db.update(colaboradores)
      .set({ status: input.status })
      .where(eq(colaboradores.id, input.id))
      .run();
    return { sucesso: true };
  });

// Buscar um colaborador pelo ID
export const obterColaborador = os
  .input(z.object({ id: z.string() }))
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const resultado = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();

    if (!resultado) {
      throw new Error("Colaborador não encontrado");
    }

    return resultado;
  });

// Atualizar colaborador completo
export const atualizarColaborador = os
  .input(
    colaboradorSchema.extend({
      id: z.string(),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const { id, ...dados } = input;

    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, id))
      .get();

    if (!existente) {
      throw new Error("Colaborador não encontrado");
    }

    db.update(colaboradores)
      .set(dados)
      .where(eq(colaboradores.id, id))
      .run();

    const atualizado = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, id))
      .get();

    return atualizado!;
  });

 // Excluir colaborador
export const excluirColaborador = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();

    if (!existente) {
      throw new Error("Colaborador não encontrado");
    }

    db.delete(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .run();

    return { sucesso: true };
  });