import { os } from "@orpc/server";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { movimentacoes } from "../db/schema";
import { movimentacaoSchema } from "@gestao/shared";

// Listar movimentações de um colaborador
export const listarMovimentacoes = os
  .input(z.object({ colaboradorId: z.string() }))
  .output(z.array(movimentacaoSchema))
  .handler(async ({ input }) => {
    return db
      .select()
      .from(movimentacoes)
      .where(eq(movimentacoes.colaboradorId, input.colaboradorId))
      .orderBy(desc(movimentacoes.data))
      .all();
  });

// Listar todas as movimentações (útil para dashboard)
export const listarTodasMovimentacoes = os
  .output(z.array(movimentacaoSchema))
  .handler(async () => {
    return db
      .select()
      .from(movimentacoes)
      .orderBy(desc(movimentacoes.data))
      .all();
  });