import { os } from "@orpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { cargos, setores, unidades, colaboradores } from "../db/schema";
import { catalogoInputSchema, catalogoItemSchema } from "@gestao/shared";
import { erroNaoEncontrado, erroConflito } from "../lib/errors";

type CatalogoTable = typeof cargos | typeof setores | typeof unidades;
type TipoCatalogo = "cargo" | "setor" | "unidade";

function contarEmUso(tipo: TipoCatalogo, id: string): number {
  const lista = db.select().from(colaboradores).all();
  switch (tipo) {
    case "cargo":
      return lista.filter((c) => c.cargoId === id).length;
    case "setor":
      return lista.filter((c) => c.setorId === id).length;
    case "unidade":
      return lista.filter((c) => c.unidadeId === id).length;
  }
}

export function criarRouterCatalogo(tabela: CatalogoTable, tipo: TipoCatalogo) {
  const listar = os
    .output(z.array(catalogoItemSchema))
    .handler(async () => {
      return db.select().from(tabela).all();
    });

  const criar = os
    .input(catalogoInputSchema)
    .output(catalogoItemSchema)
    .handler(async ({ input }) => {
      const novo = { id: crypto.randomUUID(), nome: input.nome };
      db.insert(tabela).values(novo).run();
      return novo;
    });

  const atualizar = os
    .input(catalogoInputSchema.extend({ id: z.string() }))
    .output(catalogoItemSchema)
    .handler(async ({ input }) => {
      const existente = db
        .select()
        .from(tabela)
        .where(eq(tabela.id, input.id))
        .get();
      if (!existente) throw erroNaoEncontrado("Item não encontrado");

      db.update(tabela)
        .set({ nome: input.nome })
        .where(eq(tabela.id, input.id))
        .run();

      return { id: input.id, nome: input.nome };
    });

  const excluir = os
    .input(z.object({ id: z.string() }))
    .output(z.object({ sucesso: z.boolean() }))
    .handler(async ({ input }) => {
      const existente = db
        .select()
        .from(tabela)
        .where(eq(tabela.id, input.id))
        .get();
      if (!existente) throw erroNaoEncontrado("Item não encontrado");

      const emUso = contarEmUso(tipo, input.id);
      if (emUso > 0) {
        throw erroConflito(
          `Não é possível excluir: ${emUso} colaborador(es) utilizando este item`
        );
      }

      db.delete(tabela).where(eq(tabela.id, input.id)).run();
      return { sucesso: true };
    });

  return { listar, criar, atualizar, excluir };
}