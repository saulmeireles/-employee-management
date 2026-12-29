import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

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

// ─── Itens de EPI e fardamento ─────────────────────────────
export const itens = sqliteTable("itens", {
  id: text("id").primaryKey(),
  nome: text("nome").notNull(),
  tipo: text("tipo", { enum: ["epi", "fardamento"] }).notNull(),
  categoria: text("categoria", {
    enum: [
      "cabeca",
      "olhos",
      "maos",
      "pes",
      "corpo",
      "auditivo",
      "respiratorio",
      "camisa",
      "calca",
      "jaqueta",
      "outros",
    ],
  }).notNull(),
  ca: text("ca"),
  caValidade: text("ca_validade"),
  ativo: integer("ativo").notNull().default(1),
  criadoEm: text("criado_em").notNull(),
});

// ─── Entregas de itens (EPI/fardamento) ────────────────────
export const entregas = sqliteTable("entregas", {
  id: text("id").primaryKey(),
  colaboradorId: text("colaborador_id").notNull(),
  itemId: text("item_id").notNull(),
  quantidade: integer("quantidade").notNull().default(1),
  dataEntrega: text("data_entrega").notNull(),
  dataValidade: text("data_validade"),
  dataDevolucao: text("data_devolucao"),
  motivoDevolucao: text("motivo_devolucao"),
  observacao: text("observacao"),
  criadoEm: text("criado_em").notNull(),
});

// ─── Requisitos por setor ──────────────────────────────────
export const requisitosItens = sqliteTable("requisitos_itens", {
  id: text("id").primaryKey(),
  setorId: text("setor_id").notNull(),
  itemId: text("item_id").notNull(),
  obrigatorio: integer("obrigatorio").notNull().default(1),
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

// ─── ASO (Atestado de Saúde Ocupacional) ───────────────────
export const asos = sqliteTable("asos", {
  id: text("id").primaryKey(),
  colaboradorId: text("colaborador_id").notNull(),
  tipo: text("tipo", {
    enum: [
      "admissional",
      "periodico",
      "demissional",
      "retorno_trabalho",
      "mudanca_risco",
    ],
  }).notNull(),
  dataEmissao: text("data_emissao").notNull(),
  dataValidade: text("data_validade"),
  resultado: text("resultado", {
    enum: ["apto", "inapto", "apto_com_restricao"],
  }).notNull(),
  observacao: text("observacao"),
  anexoUrl: text("anexo_url"),
  criadoEm: text("criado_em").notNull(),
});

// ─── Treinamentos (catálogo) ───────────────────────────────
export const treinamentos = sqliteTable("treinamentos", {
  id: text("id").primaryKey(),
  nome: text("nome").notNull(),
  norma: text("norma"),
  validadeMeses: integer("validade_meses"),
  cargaHoraria: integer("carga_horaria"),
  ativo: integer("ativo").notNull().default(1),
  criadoEm: text("criado_em").notNull(),
});

// ─── Treinamentos por colaborador (registros) ──────────────
export const colaboradorTreinamentos = sqliteTable(
  "colaborador_treinamentos",
  {
    id: text("id").primaryKey(),
    colaboradorId: text("colaborador_id").notNull(),
    treinamentoId: text("treinamento_id").notNull(),
    dataRealizacao: text("data_realizacao").notNull(),
    dataValidade: text("data_validade"),
    instrutor: text("instrutor"),
    observacao: text("observacao"),
    certificadoUrl: text("certificado_url"),
    criadoEm: text("criado_em").notNull(),
  }
);

// ─── Advertências / Orientações ────────────────────────────
export const advertencias = sqliteTable("advertencias", {
  id: text("id").primaryKey(),
  colaboradorId: text("colaborador_id").notNull(),
  tipo: text("tipo", { enum: ["advertencia", "orientacao"] }).notNull(),
  data: text("data").notNull(),
  motivo: text("motivo").notNull(),
  descricao: text("descricao"),
  documentoUrl: text("documento_url"),
  assinadoEm: text("assinado_em"),
  criadoEm: text("criado_em").notNull(),
});

// ─── Férias ────────────────────────────────────────────────
export const ferias = sqliteTable("ferias", {
  id: text("id").primaryKey(),
  colaboradorId: text("colaborador_id").notNull(),
  dataInicio: text("data_inicio").notNull(),
  dataFim: text("data_fim").notNull(),
  dias: integer("dias").notNull(),
  status: text("status", {
    enum: ["programada", "aprovada", "gozada", "cancelada"],
  })
    .notNull()
    .default("programada"),
  abono: integer("abono").notNull().default(0),
  observacao: text("observacao"),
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
      "entrega_item",
      "devolucao_item",
      "aso_registrado",
      "aso_atualizado",
      "treinamento_registrado",
      "treinamento_atualizado",
      "advertencia_registrada",
      "advertencia_atualizada",
      "ferias_programada",
      "ferias_aprovada",
      "ferias_gozada",
      "ferias_cancelada",
    ],
  }).notNull(),
  data: text("data").notNull(),
  motivo: text("motivo"),
  detalhes: text("detalhes"),
  criadoEm: text("criado_em").notNull(),
});