import { os } from "@orpc/server";
import { db } from "../db";
import { colaboradores, movimentacoes } from "../db/schema";
import { eq } from "drizzle-orm";
import { colaboradorSchema, colaboradorResponseSchema } from "@gestao/shared";
import { z } from "zod";

// ─── Helper para registrar movimentação ────────────────────
function registrarMovimentacao(params: {
  colaboradorId: string;
  tipo:
    | "admissao"
    | "afastamento"
    | "retorno"
    | "mudanca_cargo"
    | "transferencia"
    | "demissao";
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

// ─── CRUD básico ───────────────────────────────────────────
export const listarColaboradores = os
  .output(z.array(colaboradorResponseSchema))
  .handler(async () => {
    return db.select().from(colaboradores).all();
  });

export const obterColaborador = os
  .input(z.object({ id: z.string() }))
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const resultado = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!resultado) throw new Error("Colaborador não encontrado");
    return resultado;
  });

export const criarColaborador = os
  .input(colaboradorSchema)
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const novo = {
      id: crypto.randomUUID(),
      ...input,
      fotoUrl: input.fotoUrl || null,
      dataDesligamento: null,
      criadoEm: new Date().toISOString(),
    };
    db.insert(colaboradores).values(novo).run();

    registrarMovimentacao({
      colaboradorId: novo.id,
      tipo: "admissao",
      data: input.dataAdmissao,
      motivo: "Admissão",
    });

    return novo;
  });

export const atualizarColaborador = os
  .input(colaboradorSchema.extend({ id: z.string() }))
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const { id, ...dados } = input;
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    db.update(colaboradores)
      .set({ ...dados, fotoUrl: dados.fotoUrl || null })
      .where(eq(colaboradores.id, id))
      .run();

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, id))
      .get()!;
  });

export const excluirColaborador = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    db.delete(colaboradores).where(eq(colaboradores.id, input.id)).run();
    return { sucesso: true };
  });

// ─── Ações de ciclo de vida ────────────────────────────────
export const afastarColaborador = os
  .input(
    z.object({
      id: z.string(),
      data: z.string(),
      motivo: z.string().min(1),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    db.update(colaboradores)
      .set({ status: "afastado" })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "afastamento",
      data: input.data,
      motivo: input.motivo,
    });

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get()!;
  });

export const retornarColaborador = os
  .input(
    z.object({
      id: z.string(),
      data: z.string(),
      motivo: z.string().optional(),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    db.update(colaboradores)
      .set({ status: "ativo" })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "retorno",
      data: input.data,
      motivo: input.motivo,
    });

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get()!;
  });

export const mudarCargo = os
  .input(
    z.object({
      id: z.string(),
      cargoId: z.string(),
      data: z.string(),
      motivo: z.string().optional(),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    const detalhes = JSON.stringify({
      cargoAnterior: existente.cargoId,
      cargoNovo: input.cargoId,
    });

    db.update(colaboradores)
      .set({ cargoId: input.cargoId })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "mudanca_cargo",
      data: input.data,
      motivo: input.motivo,
      detalhes,
    });

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get()!;
  });

export const transferirColaborador = os
  .input(
    z.object({
      id: z.string(),
      unidadeId: z.string(),
      setorId: z.string(),
      data: z.string(),
      motivo: z.string().optional(),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    const detalhes = JSON.stringify({
      unidadeAnterior: existente.unidadeId,
      unidadeNova: input.unidadeId,
      setorAnterior: existente.setorId,
      setorNovo: input.setorId,
    });

    db.update(colaboradores)
      .set({ unidadeId: input.unidadeId, setorId: input.setorId })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "transferencia",
      data: input.data,
      motivo: input.motivo,
      detalhes,
    });

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get()!;
  });

export const demitirColaborador = os
  .input(
    z.object({
      id: z.string(),
      data: z.string(),
      motivo: z.string().min(1),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const existente = db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get();
    if (!existente) throw new Error("Colaborador não encontrado");

    db.update(colaboradores)
      .set({ status: "desligado", dataDesligamento: input.data })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "demissao",
      data: input.data,
      motivo: input.motivo,
    });

    return db
      .select()
      .from(colaboradores)
      .where(eq(colaboradores.id, input.id))
      .get()!;
  });