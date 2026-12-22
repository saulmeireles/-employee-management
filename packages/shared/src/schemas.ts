import { z } from "zod";

// Status do colaborador
export const statusColaboradorSchema = z.enum(["ativo", "inativo", "afastado"]);

// Schema de criação/edição de colaborador
export const colaboradorSchema = z.object({
  nome: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  idade: z.number().int().min(18, "Idade mínima 18 anos").max(70, "Idade máxima 70 anos"),
  endereco: z.string().min(5, "Endereço obrigatório"),
  funcao: z.string().min(1, "Função obrigatória"),
  status: statusColaboradorSchema.default("ativo"),
});

// Schema de resposta completa (com ID)
export const colaboradorResponseSchema = colaboradorSchema.extend({
  id: z.string(),
  criadoEm: z.string(),
});

// Tipos inferidos automaticamente
export type ColaboradorInput = z.infer<typeof colaboradorSchema>;
export type Colaborador = z.infer<typeof colaboradorResponseSchema>;
export type StatusColaborador = z.infer<typeof statusColaboradorSchema>;