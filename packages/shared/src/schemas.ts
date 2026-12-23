import { z } from "zod";

// ─── Status e tipos de evento ──────────────────────────────
export const statusColaboradorSchema = z.enum(["ativo", "afastado", "desligado"]);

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
  nome: z.string().min(2, "Nome deve ter pelo menos 2 caracteres"),
});

export type CatalogoItem = z.infer<typeof catalogoItemSchema>;
export type CatalogoInput = z.infer<typeof catalogoInputSchema>;

// ─── Colaborador ───────────────────────────────────────────
export const colaboradorSchema = z.object({
  matricula: z.string().min(1, "Matrícula obrigatória"),
  nome: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  idade: z
    .number()
    .int()
    .min(16, "Idade mínima 16 anos")
    .max(80, "Idade máxima 80 anos"),
  local: z.string().min(2, "Cidade obrigatória"),
  origem: z.string().min(2, "Estado obrigatório"),
  fotoUrl: z
    .union([z.string().url("URL inválida"), z.literal(""), z.null()])
    .optional(),
  cargoId: z.string().min(1, "Selecione um cargo"),
  setorId: z.string().min(1, "Selecione um setor"),
  unidadeId: z.string().min(1, "Selecione uma unidade"),
  dataAdmissao: z.string().min(1, "Data de admissão obrigatória"),
  status: statusColaboradorSchema.default("ativo"),
});

export const colaboradorResponseSchema = colaboradorSchema.extend({
  id: z.string(),
  criadoEm: z.string(),
  dataDesligamento: z.string().nullable(),
});

// Tipo de ENTRADA (formulário/API): status pode ser omitido por causa do .default()
export type ColaboradorInput = z.input<typeof colaboradorSchema>;

// Tipo de SAÍDA (resposta da API): status sempre presente
export type Colaborador = z.output<typeof colaboradorResponseSchema>;

export type StatusColaborador = z.infer<typeof statusColaboradorSchema>;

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