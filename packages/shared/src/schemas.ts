import { z } from "zod";

// ─── Status, gênero e tipos de evento ──────────────────────
export const statusColaboradorSchema = z.enum(["ativo", "afastado", "desligado"]);

export const generoSchema = z.enum(["masculino", "feminino", "outro"]);

export const tipoMovimentacaoSchema = z.enum([
  "admissao",
  "afastamento",
  "retorno",
  "mudanca_cargo",
  "transferencia",
  "demissao",
]);

// ─── Catálogos ─────────────────────────────────────────────
export const catalogoItemSchema = z.object({
  id: z.string(),
  nome: z.string().min(1, "Nome obrigatório"),
});

export const catalogoInputSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres")
    .max(60, "Nome deve ter no máximo 60 caracteres")
    .refine((v) => !/^\d+$/.test(v), "Nome não pode conter apenas números"),
});

export type CatalogoItem = z.infer<typeof catalogoItemSchema>;
export type CatalogoInput = z.infer<typeof catalogoInputSchema>;

// ─── Colaborador ───────────────────────────────────────────
// Schema de ENTRADA para admissão: matrícula é gerada pelo backend,
// dataNascimento e genero entram no lugar de idade.
export const colaboradorSchema = z.object({
  nome: z.string().trim().min(3, "Nome deve ter pelo menos 3 caracteres"),
  dataNascimento: z
    .string()
    .min(1, "Data de nascimento obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de nascimento inválida"),
  genero: generoSchema,
  local: z.string().trim().min(2, "Cidade obrigatória"),
  origem: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, "UF deve ter 2 letras maiúsculas (ex.: MA)"),
  fotoUrl: z
    .union([z.string().url("URL inválida"), z.literal(""), z.null()])
    .optional(),
  cargoId: z.string().min(1, "Selecione um cargo"),
  setorId: z.string().min(1, "Selecione um setor"),
  unidadeId: z.string().min(1, "Selecione uma unidade"),
  dataAdmissao: z
    .string()
    .min(1, "Data de admissão obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de admissão inválida"),
  status: statusColaboradorSchema.default("ativo"),
});

// Schema de SAÍDA (resposta da API): inclui id, matricula, criadoEm,
// dataDesligamento e a idade calculada a partir de dataNascimento.
export const colaboradorResponseSchema = colaboradorSchema.extend({
  id: z.string(),
  matricula: z.string(),
  criadoEm: z.string(),
  dataDesligamento: z.string().nullable(),
  idade: z.number().int(),
});

// Schema de EDIÇÃO parcial de dados cadastrais (não inclui matrícula,
// status, cargo/setor/unidade — esses mudam por movimentações).
export const colaboradorUpdateSchema = z.object({
  nome: z.string().trim().min(3, "Nome deve ter pelo menos 3 caracteres"),
  dataNascimento: z
    .string()
    .min(1, "Data de nascimento obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de nascimento inválida"),
  genero: generoSchema,
  local: z.string().trim().min(2, "Cidade obrigatória"),
  origem: z
    .string()
    .trim()
    .regex(/^[A-Z]{2}$/, "UF deve ter 2 letras maiúsculas (ex.: MA)"),
  fotoUrl: z
    .union([z.string().url("URL inválida"), z.literal(""), z.null()])
    .optional(),
});

export type ColaboradorInput = z.input<typeof colaboradorSchema>;
export type Colaborador = z.output<typeof colaboradorResponseSchema>;
export type ColaboradorUpdateInput = z.infer<typeof colaboradorUpdateSchema>;
export type StatusColaborador = z.infer<typeof statusColaboradorSchema>;
export type Genero = z.infer<typeof generoSchema>;

// ─── Movimentação ──────────────────────────────────────────
export const movimentacaoSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  tipo: tipoMovimentacaoSchema,
  data: z.string(),
  motivo: z.string().optional().nullable(),
  detalhes: z.string().optional().nullable(),
  criadoEm: z.string(),
});

export const movimentacaoInputSchema = z.object({
  colaboradorId: z.string(),
  tipo: tipoMovimentacaoSchema,
  data: z.string().min(1),
  motivo: z.string().optional(),
  detalhes: z.string().optional(),
});

export type Movimentacao = z.infer<typeof movimentacaoSchema>;
export type MovimentacaoInput = z.infer<typeof movimentacaoInputSchema>;
export type TipoMovimentacao = z.infer<typeof tipoMovimentacaoSchema>;