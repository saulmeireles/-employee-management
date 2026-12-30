import { os } from "@orpc/server";
import { eq, desc, and, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { colaboradores, movimentacoes, cargos, setores, unidades, entregas, itens } from "../db/schema";
import {
  colaboradorSchema,
  colaboradorResponseSchema,
  colaboradorUpdateSchema,
} from "@gestao/shared";
import {
  erroNaoEncontrado,
  erroConflito,
  erroRequisicaoInvalida,
} from "../lib/errors";

// ─── Helpers ───────────────────────────────────────────────

function calcularIdade(dataNascimento: string): number {
  const nasc = new Date(dataNascimento);
  const hoje = new Date();
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return idade;
}

function gerarMatricula(): string {
  const todos = db.select({ matricula: colaboradores.matricula }).from(colaboradores).all();
  let maior = 0;
  for (const t of todos) {
    const match = /^MAT-(\d+)$/.exec(t.matricula);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maior) maior = n;
    }
  }
  return `MAT-${String(maior + 1).padStart(3, "0")}`;
}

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

function buscarOuFalhar(id: string) {
  const c = db.select().from(colaboradores).where(eq(colaboradores.id, id)).get();
  if (!c) throw erroNaoEncontrado("Colaborador não encontrado");
  return c;
}

function ultimaMovimentacaoData(colaboradorId: string): string {
  const ult = db
    .select()
    .from(movimentacoes)
    .where(eq(movimentacoes.colaboradorId, colaboradorId))
    .orderBy(desc(movimentacoes.data))
    .get();
  return ult?.data ?? "";
}

function validarDataMovimentacao(data: string, dataAdmissao: string) {
  if (Number.isNaN(Date.parse(data))) {
    throw erroRequisicaoInvalida("Data inválida");
  }
  if (data < dataAdmissao) {
    throw erroRequisicaoInvalida(
      "A data da movimentação não pode ser anterior à admissão"
    );
  }
}

// Converte linha do banco para o formato de resposta (com idade calculada)
function toResponse(c: typeof colaboradores.$inferSelect) {
  return {
    ...c,
    idade: calcularIdade(c.dataNascimento),
  };
}

// ─── CRUD básico ───────────────────────────────────────────

export const listarColaboradores = os
  .output(z.array(colaboradorResponseSchema))
  .handler(async () => {
    return db.select().from(colaboradores).all().map(toResponse);
  });

export const obterColaborador = os
  .input(z.object({ id: z.string() }))
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    return toResponse(buscarOuFalhar(input.id));
  });

export const criarColaborador = os
  .input(colaboradorSchema)
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const matricula = gerarMatricula();

    const novo = {
      id: crypto.randomUUID(),
      matricula,
      nome: input.nome,
      dataNascimento: input.dataNascimento,
      genero: input.genero,
      local: input.local,
      origem: input.origem,
      fotoUrl: input.fotoUrl || null,
      cargoId: input.cargoId,
      setorId: input.setorId,
      unidadeId: input.unidadeId,
      dataAdmissao: input.dataAdmissao,
      dataDesligamento: null,
      status: input.status,
      criadoEm: new Date().toISOString(),
    };

    // Valida que os catálogos referenciados existem
    if (!db.select().from(cargos).where(eq(cargos.id, input.cargoId)).get())
      throw erroRequisicaoInvalida("Cargo não encontrado");
    if (!db.select().from(setores).where(eq(setores.id, input.setorId)).get())
      throw erroRequisicaoInvalida("Setor não encontrado");
    if (!db.select().from(unidades).where(eq(unidades.id, input.unidadeId)).get())
      throw erroRequisicaoInvalida("Unidade não encontrada");

    db.insert(colaboradores).values(novo).run();

    registrarMovimentacao({
      colaboradorId: novo.id,
      tipo: "admissao",
      data: input.dataAdmissao,
      motivo: "Admissão",
    });

    return toResponse(novo);
  });

// Edição parcial de dados cadastrais (sem matrícula, status, cargo/setor/unidade)
export const atualizarDadosColaborador = os
  .input(colaboradorUpdateSchema.extend({ id: z.string() }))
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const { id, ...dados } = input;
    buscarOuFalhar(id);

    db.update(colaboradores)
      .set({
        nome: dados.nome,
        dataNascimento: dados.dataNascimento,
        genero: dados.genero,
        local: dados.local,
        origem: dados.origem,
        fotoUrl: dados.fotoUrl || null,
      })
      .where(eq(colaboradores.id, id))
      .run();

    return toResponse(buscarOuFalhar(id));
  });

export const excluirColaborador = os
  .input(z.object({ id: z.string() }))
  .output(z.object({ sucesso: z.boolean() }))
  .handler(async ({ input }) => {
    buscarOuFalhar(input.id);
    db.delete(movimentacoes).where(eq(movimentacoes.colaboradorId, input.id)).run();
    db.delete(colaboradores).where(eq(colaboradores.id, input.id)).run();
    return { sucesso: true };
  });

// ─── Ações de ciclo de vida ────────────────────────────────

export const afastarColaborador = os
  .input(
    z.object({
      id: z.string(),
      data: z.string(),
      motivo: z.string().trim().min(1, "Informe o motivo do afastamento"),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const c = buscarOuFalhar(input.id);
    if (c.status !== "ativo") {
      throw erroConflito(
        `Não é possível afastar um colaborador com status "${c.status}"`
      );
    }
    validarDataMovimentacao(input.data, c.dataAdmissao);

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

    return toResponse(buscarOuFalhar(input.id));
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
    const c = buscarOuFalhar(input.id);
    if (c.status !== "afastado") {
      throw erroConflito(
        `Só é possível registrar retorno para colaborador afastado (status atual: "${c.status}")`
      );
    }
    validarDataMovimentacao(input.data, c.dataAdmissao);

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

    return toResponse(buscarOuFalhar(input.id));
  });

export const mudarCargo = os
  .input(
    z.object({
      id: z.string(),
      cargoId: z.string(),
      setorId: z.string().optional(),
      unidadeId: z.string().optional(),
      data: z.string(),
      motivo: z.string().optional(),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const c = buscarOuFalhar(input.id);
    if (c.status === "desligado") {
      throw erroConflito("Não é possível alterar cargo de colaborador desligado");
    }
    validarDataMovimentacao(input.data, c.dataAdmissao);

    const cargoAnterior = db.select().from(cargos).where(eq(cargos.id, c.cargoId)).get();
    const cargoNovo = db.select().from(cargos).where(eq(cargos.id, input.cargoId)).get();
    if (!cargoNovo) throw erroRequisicaoInvalida("Cargo informado não existe");

    const setorAnterior = db.select().from(setores).where(eq(setores.id, c.setorId)).get();
    let setorNovo = setorAnterior;
    if (input.setorId) {
      setorNovo = db.select().from(setores).where(eq(setores.id, input.setorId)).get();
      if (!setorNovo) throw erroRequisicaoInvalida("Setor informado não existe");
    }

    const unidadeAnterior = db.select().from(unidades).where(eq(unidades.id, c.unidadeId)).get();
    let unidadeNova = unidadeAnterior;
    if (input.unidadeId) {
      unidadeNova = db.select().from(unidades).where(eq(unidades.id, input.unidadeId)).get();
      if (!unidadeNova) throw erroRequisicaoInvalida("Unidade informada não existe");
    }

    const detalhes = JSON.stringify({
      cargoAnteriorId: c.cargoId,
      cargoAnteriorNome: cargoAnterior?.nome ?? "—",
      cargoNovoId: input.cargoId,
      cargoNovoNome: cargoNovo.nome,
      setorAnteriorId: c.setorId,
      setorAnteriorNome: setorAnterior?.nome ?? "—",
      setorNovoId: input.setorId ?? c.setorId,
      setorNovoNome: setorNovo?.nome ?? "—",
      unidadeAnteriorId: c.unidadeId,
      unidadeAnteriorNome: unidadeAnterior?.nome ?? "—",
      unidadeNovaId: input.unidadeId ?? c.unidadeId,
      unidadeNovaNome: unidadeNova?.nome ?? "—",
    });

    db.update(colaboradores)
      .set({
        cargoId: input.cargoId,
        setorId: input.setorId ?? c.setorId,
        unidadeId: input.unidadeId ?? c.unidadeId,
      })
      .where(eq(colaboradores.id, input.id))
      .run();

    registrarMovimentacao({
      colaboradorId: input.id,
      tipo: "mudanca_cargo",
      data: input.data,
      motivo: input.motivo,
      detalhes,
    });

    return toResponse(buscarOuFalhar(input.id));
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
    const c = buscarOuFalhar(input.id);
    if (c.status === "desligado") {
      throw erroConflito("Não é possível transferir colaborador desligado");
    }
    validarDataMovimentacao(input.data, c.dataAdmissao);

    const unidadeAnterior = db.select().from(unidades).where(eq(unidades.id, c.unidadeId)).get();
    const unidadeNova = db.select().from(unidades).where(eq(unidades.id, input.unidadeId)).get();
    if (!unidadeNova) throw erroRequisicaoInvalida("Unidade informada não existe");

    const setorAnterior = db.select().from(setores).where(eq(setores.id, c.setorId)).get();
    const setorNovo = db.select().from(setores).where(eq(setores.id, input.setorId)).get();
    if (!setorNovo) throw erroRequisicaoInvalida("Setor informado não existe");

    const detalhes = JSON.stringify({
      unidadeAnteriorId: c.unidadeId,
      unidadeAnteriorNome: unidadeAnterior?.nome ?? "—",
      unidadeNovaId: input.unidadeId,
      unidadeNovaNome: unidadeNova.nome,
      setorAnteriorId: c.setorId,
      setorAnteriorNome: setorAnterior?.nome ?? "—",
      setorNovoId: input.setorId,
      setorNovoNome: setorNovo.nome,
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

    return toResponse(buscarOuFalhar(input.id));
  });

export const demitirColaborador = os
  .input(
    z.object({
      id: z.string(),
      data: z.string(),
      motivo: z.string().trim().min(1, "Informe o motivo da demissão"),
    })
  )
  .output(colaboradorResponseSchema)
  .handler(async ({ input }) => {
    const c = buscarOuFalhar(input.id);
    if (c.status === "desligado") {
      throw erroConflito("Colaborador já está desligado");
    }
    validarDataMovimentacao(input.data, c.dataAdmissao);

    const ultima = ultimaMovimentacaoData(input.id);
    if (ultima && input.data < ultima) {
      throw erroRequisicaoInvalida(
        `A data da demissão não pode ser anterior à última movimentação (${ultima})`
      );
    }

    // F-2: bloquear demissão se houver EPI/fardamento em posse
    const emPosse = db
      .select()
      .from(entregas)
      .where(
        and(
          eq(entregas.colaboradorId, input.id),
          isNull(entregas.dataDevolucao)
        )
      )
      .all();

    if (emPosse.length > 0) {
      const nomes = emPosse
        .map((e) => {
          const item = db.select().from(itens).where(eq(itens.id, e.itemId)).get();
          return item?.nome ?? e.itemId;
        })
        .slice(0, 5);
      const extra = emPosse.length > 5 ? ` e mais ${emPosse.length - 5}` : "";
      throw erroConflito(
        `Não é possível demitir: há ${emPosse.length} item(ns) em posse (${nomes.join(", ")}${extra}). Registre a devolução antes.`
      );
    }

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

    return toResponse(buscarOuFalhar(input.id));
  });