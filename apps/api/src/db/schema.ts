import { sqliteTable, text } from "drizzle-orm/sqlite-core";

// ─── Catálogos configuráveis ───────────────────────────────
export const cargos = sqliteTable("cargos", {
  id: text("id").primaryKey(),
  nome: text("nome").notNull(),
});

export const setores = sqliteTable("setores", {
  id: text("id").primaryKey(),
  nome: text("nome").notNull(),
});

export const unidades = sqliteTable("unidades", {
  id: text("id").primaryKey(),
  nome: text("nome").notNull(),
});

// ─── Colaboradores ─────────────────────────────────────────
export const colaboradores = sqliteTable("colaboradores", {
  id: text("id").primaryKey(),
  matricula: text("matricula").notNull().unique(),
  nome: text("nome").notNull(),
  dataNascimento: text("data_nascimento").notNull(),
  genero: text("genero", { enum: ["masculino", "feminino", "outro"] }).notNull(),
  local: text("local").notNull(),
  origem: text("origem").notNull(),
  fotoUrl: text("foto_url"),
  cargoId: text("cargo_id").notNull(),
  setorId: text("setor_id").notNull(),
  unidadeId: text("unidade_id").notNull(),
  dataAdmissao: text("data_admissao").notNull(),
  dataDesligamento: text("data_desligamento"),
  status: text("status", { enum: ["ativo", "afastado", "desligado"] })
    .notNull()
    .default("ativo"),
  criadoEm: text("criado_em").notNull(),
});

// ─── Movimentações (histórico) ─────────────────────────────
export const movimentacoes = sqliteTable("movimentacoes", {
  id: text("id").primaryKey(),
  colaboradorId: text("colaborador_id").notNull(),
  tipo: text("tipo", {
    enum: [
      "admissao",
      "afastamento",
      "retorno",
      "mudanca_cargo",
      "transferencia",
      "demissao",
    ],
  }).notNull(),
  data: text("data").notNull(),
  motivo: text("motivo"),
  detalhes: text("detalhes"),
  criadoEm: text("criado_em").notNull(),
});