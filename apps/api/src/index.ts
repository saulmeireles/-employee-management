import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { RPCHandler } from "@orpc/server/fetch";

import { auth } from "./lib/auth";

import {
  listarColaboradores,
  criarColaborador,
  obterColaborador,
  atualizarDadosColaborador,
  excluirColaborador,
  afastarColaborador,
  retornarColaborador,
  mudarCargo,
  transferirColaborador,
  demitirColaborador,
} from "./routers/colaborador";

import {
  listarMovimentacoes,
  listarTodasMovimentacoes,
} from "./routers/movimentacao";

import { criarRouterCatalogo } from "./routers/catalogo";

import {
  listarItens,
  obterItem,
  criarItem,
  atualizarItem,
  excluirItem,
} from "./routers/item";

import {
  registrarEntrega,
  devolverEntrega,
  listarEntregasPorColaborador,
  listarEntregasAtivas,
  listarEntregasVencendo,
  listarTodasEntregas,
} from "./routers/entrega";

import {
  listarRequisitosPorSetor,
  listarTodosRequisitos,
  definirRequisitosDoSetor,
  adicionarRequisito,
  removerRequisito,
} from "./routers/requisito";

import {
  listarAsosPorColaborador,
  listarTodosAsos,
  registrarAso,
  atualizarAso,
  excluirAso,
  listarAsosVencendo,
} from "./routers/aso";

import {
  listarTreinamentos,
  obterTreinamento,
  criarTreinamento,
  atualizarTreinamento,
  excluirTreinamento,
} from "./routers/treinamento";

import {
  listarPorColaborador as listarTreinamentosPorColaborador,
  listarTodos as listarTodosTreinamentos,
  listarVencendo as listarTreinamentosVencendo,
  registrar as registrarTreinamento,
  atualizar as atualizarTreinamentoColaborador,
  excluir as excluirTreinamentoColaborador,
} from "./routers/colaboradorTreinamento";

import {
  listarPorColaborador as listarAdvertenciasPorColaborador,
  listarTodas as listarTodasAdvertencias,
  registrar as registrarAdvertencia,
  atualizar as atualizarAdvertencia,
  excluir as excluirAdvertencia,
} from "./routers/advertencia";

import {
  listarPorColaborador as listarFeriasPorColaborador,
  listarTodas as listarTodasFerias,
  registrar as registrarFerias,
  atualizar as atualizarFerias,
  mudarStatus as mudarStatusFerias,
  excluir as excluirFerias,
  listarVencendo as listarFeriasVencendo,
} from "./routers/ferias";

import { criarRotasUpload } from "./routers/upload";
import { cargos, setores, unidades } from "./db/schema";

const app = new Hono();

app.use(
  "*",
  cors({
    origin:
      "https://sturdy-space-parakeet-9g9455x9v4jhpxg9-5173.app.github.dev",
    allowMethods: ["POST", "GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
    credentials: true,
  })
);

// Better Auth handler
app.on(["POST", "GET"], "/api/auth/*", (c) => {
  return auth.handler(c.req.raw);
});

const cargoRouter = criarRouterCatalogo(cargos, "cargo");
const setorRouter = criarRouterCatalogo(setores, "setor");
const unidadeRouter = criarRouterCatalogo(unidades, "unidade");

const router = {
  colaborador: {
    listar: listarColaboradores,
    criar: criarColaborador,
    obter: obterColaborador,
    atualizarDados: atualizarDadosColaborador,
    excluir: excluirColaborador,
    afastar: afastarColaborador,
    retornar: retornarColaborador,
    mudarCargo: mudarCargo,
    transferir: transferirColaborador,
    demitir: demitirColaborador,
  },
  movimentacao: {
    listarPorColaborador: listarMovimentacoes,
    listarTodas: listarTodasMovimentacoes,
  },
  cargo: cargoRouter,
  setor: setorRouter,
  unidade: unidadeRouter,
  item: {
    listar: listarItens,
    obter: obterItem,
    criar: criarItem,
    atualizar: atualizarItem,
    excluir: excluirItem,
  },
  entrega: {
    registrar: registrarEntrega,
    devolver: devolverEntrega,
    listarPorColaborador: listarEntregasPorColaborador,
    listarAtivas: listarEntregasAtivas,
    listarVencendo: listarEntregasVencendo,
    listarTodas: listarTodasEntregas,
  },
  requisito: {
    listarPorSetor: listarRequisitosPorSetor,
    listarTodos: listarTodosRequisitos,
    definirDoSetor: definirRequisitosDoSetor,
    adicionar: adicionarRequisito,
    remover: removerRequisito,
  },
  aso: {
    listarPorColaborador: listarAsosPorColaborador,
    listarTodos: listarTodosAsos,
    registrar: registrarAso,
    atualizar: atualizarAso,
    excluir: excluirAso,
    listarVencendo: listarAsosVencendo,
  },
  treinamento: {
    listar: listarTreinamentos,
    obter: obterTreinamento,
    criar: criarTreinamento,
    atualizar: atualizarTreinamento,
    excluir: excluirTreinamento,
  },
  colaboradorTreinamento: {
    listarPorColaborador: listarTreinamentosPorColaborador,
    listarTodos: listarTodosTreinamentos,
    listarVencendo: listarTreinamentosVencendo,
    registrar: registrarTreinamento,
    atualizar: atualizarTreinamentoColaborador,
    excluir: excluirTreinamentoColaborador,
  },
  advertencia: {
    listarPorColaborador: listarAdvertenciasPorColaborador,
    listarTodas: listarTodasAdvertencias,
    registrar: registrarAdvertencia,
    atualizar: atualizarAdvertencia,
    excluir: excluirAdvertencia,
  },
  ferias: {
    listarPorColaborador: listarFeriasPorColaborador,
    listarTodas: listarTodasFerias,
    registrar: registrarFerias,
    atualizar: atualizarFerias,
    mudarStatus: mudarStatusFerias,
    excluir: excluirFerias,
    listarVencendo: listarFeriasVencendo,
  },
};

const rpcHandler = new RPCHandler(router);

app.use("/rpc/*", async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json({ error: "Não autenticado" }, 401);
  }

  const { matched, response } = await rpcHandler.handle(c.req.raw, {
    prefix: "/rpc",
    context: { session: session.session, user: session.user },
  });

  if (matched) {
    return c.newResponse(response.body, response);
  }
  await next();
});

app.route("/", criarRotasUpload());

app.get("/", (c) => c.text("OK"));

serve({ fetch: app.fetch, port: 3000 });
console.log("API rodando em http://localhost:3000");