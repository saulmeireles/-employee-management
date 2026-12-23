import { ORPCError } from "@orpc/server";

export const erroNaoEncontrado = (mensagem = "Recurso não encontrado") =>
  new ORPCError("NOT_FOUND", { message: mensagem });

export const erroConflito = (mensagem = "Conflito de dados") =>
  new ORPCError("CONFLICT", { message: mensagem });

export const erroRequisicaoInvalida = (mensagem = "Requisição inválida") =>
  new ORPCError("BAD_REQUEST", { message: mensagem });