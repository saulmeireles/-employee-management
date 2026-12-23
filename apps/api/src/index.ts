import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { RPCHandler } from "@orpc/server/fetch";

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
import { cargos, setores, unidades } from "./db/schema";

const app = new Hono();

app.use(
  "*",
  cors({
    origin:
      "https://sturdy-space-parakeet-9g9455x9v4jhpxg9-5173.app.github.dev",
    allowMethods: ["POST", "GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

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
};

const rpcHandler = new RPCHandler(router);

app.use("/rpc/*", async (c, next) => {
  const { matched, response } = await rpcHandler.handle(c.req.raw, {
    prefix: "/rpc",
    context: {},
  });
  if (matched) {
    return c.newResponse(response.body, response);
  }
  await next();
});

app.get("/", (c) => c.text("OK"));

serve({ fetch: app.fetch, port: 3000 });
console.log("API rodando em http://localhost:3000");