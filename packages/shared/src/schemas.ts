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

// ─── Itens (EPI / fardamento) ──────────────────────────────
export const tipoItemSchema = z.enum(["epi", "fardamento"]);

export const categoriaItemSchema = z.enum([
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
]);

export const itemSchema = z.object({
  id: z.string(),
  nome: z.string(),
  tipo: tipoItemSchema,
  categoria: categoriaItemSchema,
  ca: z.string().nullable().optional(),
  caValidade: z.string().nullable().optional(),
  ativo: z.number(),
  criadoEm: z.string(),
});

export const itemInputSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres")
    .max(80, "Nome deve ter no máximo 80 caracteres"),
  tipo: tipoItemSchema,
  categoria: categoriaItemSchema,
  ca: z.string().trim().optional(),
  caValidade: z.string().optional(),
});

export const itemUpdateSchema = itemInputSchema.partial().extend({
  ativo: z.number().optional(),
});

export type Item = z.infer<typeof itemSchema>;
export type ItemInput = z.infer<typeof itemInputSchema>;
export type ItemUpdateInput = z.infer<typeof itemUpdateSchema>;
export type TipoItem = z.infer<typeof tipoItemSchema>;
export type CategoriaItem = z.infer<typeof categoriaItemSchema>;

// ─── Entregas de itens ─────────────────────────────────────
export const entregaSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  itemId: z.string(),
  quantidade: z.number(),
  dataEntrega: z.string(),
  dataValidade: z.string().nullable(),
  dataDevolucao: z.string().nullable(),
  motivoDevolucao: z.string().nullable(),
  observacao: z.string().nullable(),
  criadoEm: z.string(),
});

export const entregaInputSchema = z.object({
  colaboradorId: z.string(),
  itemId: z.string(),
  quantidade: z.number().int().min(1, "Quantidade mínima 1"),
  dataEntrega: z.string().min(1, "Data de entrega obrigatória"),
  dataValidade: z
    .string()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Date.parse(v)),
      "Data de validade inválida"
    ),
  observacao: z.string().optional(),
});

export const entregaDevolucaoInputSchema = z.object({
  id: z.string(),
  dataDevolucao: z.string().min(1, "Data de devolução obrigatória"),
  motivoDevolucao: z.string().trim().min(1, "Informe o motivo"),
  observacao: z.string().optional(),
});

export type Entrega = z.infer<typeof entregaSchema>;
export type EntregaInput = z.infer<typeof entregaInputSchema>;
export type EntregaDevolucaoInput = z.infer<typeof entregaDevolucaoInputSchema>;

// ─── URL de arquivo (absoluta http/https, upload /uploads/..., vazio ou null) ──
const anexoUrlSchema = z
  .union([
    z.string().url("URL inválida"),
    z.string().regex(/^\/uploads\/[A-Za-z0-9._-]+$/, "URL de upload inválida"),
    z.literal(""),
    z.null(),
  ])
  .optional();

// ─── ASO (Atestado de Saúde Ocupacional) ───────────────────
export const tipoAsoSchema = z.enum([
  "admissional",
  "periodico",
  "demissional",
  "retorno_trabalho",
  "mudanca_risco",
]);

export const resultadoAsoSchema = z.enum([
  "apto",
  "inapto",
  "apto_com_restricao",
]);

export const asoSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  tipo: tipoAsoSchema,
  dataEmissao: z.string(),
  dataValidade: z.string().nullable(),
  resultado: resultadoAsoSchema,
  observacao: z.string().nullable(),
  anexoUrl: z.string().nullable(),
  criadoEm: z.string(),
});

export const asoInputSchema = z.object({
  colaboradorId: z.string(),
  tipo: tipoAsoSchema,
  dataEmissao: z.string().min(1, "Data de emissão obrigatória"),
  dataValidade: z.string().optional(),
  resultado: resultadoAsoSchema,
  observacao: z.string().optional(),
  anexoUrl: anexoUrlSchema,
});

export const asoUpdateSchema = z.object({
  tipo: tipoAsoSchema,
  dataEmissao: z.string().min(1, "Data de emissão obrigatória"),
  dataValidade: z.string().optional(),
  resultado: resultadoAsoSchema,
  observacao: z.string().optional(),
  anexoUrl: anexoUrlSchema,
});

export type Aso = z.infer<typeof asoSchema>;
export type AsoInput = z.infer<typeof asoInputSchema>;
export type AsoUpdateInput = z.infer<typeof asoUpdateSchema>;
export type TipoAso = z.infer<typeof tipoAsoSchema>;
export type ResultadoAso = z.infer<typeof resultadoAsoSchema>;

// ─── Treinamentos / Certificações ──────────────────────────
export const treinamentoSchema = z.object({
  id: z.string(),
  nome: z.string(),
  norma: z.string().nullable(),
  validadeMeses: z.number().int().nullable(),
  cargaHoraria: z.number().int().nullable(),
  ativo: z.number(),
  criadoEm: z.string(),
});

export const treinamentoInputSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Nome deve ter pelo menos 2 caracteres")
    .max(80, "Nome deve ter no máximo 80 caracteres"),
  norma: z.string().trim().nullable().optional(),
  validadeMeses: z
    .number()
    .int("Informe um número inteiro de meses")
    .min(1, "Validade deve ser de pelo menos 1 mês")
    .nullable()
    .optional(),
  cargaHoraria: z
    .number()
    .int("Informe um número inteiro de horas")
    .min(1, "Carga horária deve ser de pelo menos 1 hora")
    .nullable()
    .optional(),
  ativo: z.number().optional(),
});

export const treinamentoUpdateSchema = treinamentoInputSchema
  .partial()
  .extend({ id: z.string() });

export const colaboradorTreinamentoSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  treinamentoId: z.string(),
  dataRealizacao: z.string(),
  dataValidade: z.string().nullable(),
  instrutor: z.string().nullable(),
  observacao: z.string().nullable(),
  certificadoUrl: z.string().nullable(),
  criadoEm: z.string(),
});

export const colaboradorTreinamentoInputSchema = z.object({
  colaboradorId: z.string(),
  treinamentoId: z.string().min(1, "Selecione um treinamento"),
  dataRealizacao: z
    .string()
    .min(1, "Data de realização obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de realização inválida"),
  dataValidade: z
    .string()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Date.parse(v)),
      "Data de validade inválida"
    ),
  instrutor: z.string().trim().optional(),
  observacao: z.string().trim().optional(),
  certificadoUrl: anexoUrlSchema,
});

export const colaboradorTreinamentoUpdateSchema =
  colaboradorTreinamentoInputSchema
    .omit({ colaboradorId: true })
    .extend({ id: z.string() });

export type Treinamento = z.infer<typeof treinamentoSchema>;
export type TreinamentoInput = z.infer<typeof treinamentoInputSchema>;
export type TreinamentoUpdateInput = z.infer<typeof treinamentoUpdateSchema>;
export type ColaboradorTreinamento = z.infer<
  typeof colaboradorTreinamentoSchema
>;
export type ColaboradorTreinamentoInput = z.infer<
  typeof colaboradorTreinamentoInputSchema
>;
export type ColaboradorTreinamentoUpdateInput = z.infer<
  typeof colaboradorTreinamentoUpdateSchema
>;

// ─── Advertências / Orientações ────────────────────────────
export const tipoAdvertenciaSchema = z.enum(["advertencia", "orientacao"]);

export const advertenciaSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  tipo: tipoAdvertenciaSchema,
  data: z.string(),
  motivo: z.string(),
  descricao: z.string().nullable(),
  documentoUrl: z.string().nullable(),
  assinadoEm: z.string().nullable(),
  criadoEm: z.string(),
});

export const advertenciaInputSchema = z.object({
  colaboradorId: z.string(),
  tipo: tipoAdvertenciaSchema,
  data: z
    .string()
    .min(1, "Data obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data inválida"),
  motivo: z.string().trim().min(2, "Informe o motivo"),
  descricao: z.string().trim().optional(),
  documentoUrl: anexoUrlSchema,
  assinadoEm: z
    .string()
    .optional()
    .refine(
      (v) => !v || !Number.isNaN(Date.parse(v)),
      "Data de assinatura inválida"
    ),
});

export const advertenciaUpdateSchema = advertenciaInputSchema
  .omit({ colaboradorId: true })
  .extend({ id: z.string() });

export type TipoAdvertencia = z.infer<typeof tipoAdvertenciaSchema>;
export type Advertencia = z.infer<typeof advertenciaSchema>;
export type AdvertenciaInput = z.infer<typeof advertenciaInputSchema>;
export type AdvertenciaUpdateInput = z.infer<typeof advertenciaUpdateSchema>;

// ─── Férias ────────────────────────────────────────────────
export const statusFeriasSchema = z.enum([
  "programada",
  "aprovada",
  "gozada",
  "cancelada",
]);

export const feriasSchema = z.object({
  id: z.string(),
  colaboradorId: z.string(),
  dataInicio: z.string(),
  dataFim: z.string(),
  dias: z.number().int(),
  status: statusFeriasSchema,
  abono: z.number(),
  observacao: z.string().nullable(),
  criadoEm: z.string(),
});

export const feriasInputSchema = z.object({
  colaboradorId: z.string(),
  dataInicio: z
    .string()
    .min(1, "Data de início obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de início inválida"),
  dataFim: z
    .string()
    .min(1, "Data de fim obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de fim inválida"),
  abono: z.boolean().optional(),
  observacao: z.string().trim().optional(),
});

export const feriasUpdateSchema = z.object({
  dataInicio: z
    .string()
    .min(1, "Data de início obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de início inválida"),
  dataFim: z
    .string()
    .min(1, "Data de fim obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de fim inválida"),
  abono: z.boolean().optional(),
  observacao: z.string().trim().optional(),
});

export const feriasStatusInputSchema = z.object({
  id: z.string(),
  status: statusFeriasSchema,
});

export type StatusFerias = z.infer<typeof statusFeriasSchema>;
export type Ferias = z.infer<typeof feriasSchema>;
export type FeriasInput = z.infer<typeof feriasInputSchema>;
export type FeriasUpdateInput = z.infer<typeof feriasUpdateSchema>;

// ─── Colaborador ───────────────────────────────────────────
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
  fotoUrl: anexoUrlSchema,
  cargoId: z.string().min(1, "Selecione um cargo"),
  setorId: z.string().min(1, "Selecione um setor"),
  unidadeId: z.string().min(1, "Selecione uma unidade"),
  dataAdmissao: z
    .string()
    .min(1, "Data de admissão obrigatória")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Data de admissão inválida"),
  status: statusColaboradorSchema.default("ativo"),
});

export const colaboradorResponseSchema = colaboradorSchema.extend({
  id: z.string(),
  matricula: z.string(),
  criadoEm: z.string(),
  dataDesligamento: z.string().nullable(),
  idade: z.number().int(),
});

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
  fotoUrl: anexoUrlSchema,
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