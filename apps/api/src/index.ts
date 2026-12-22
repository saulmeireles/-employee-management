import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";
import { RPCHandler } from "@orpc/server/fetch";
import { listarColaboradores, criarColaborador, atualizarStatus, obterColaborador, atualizarColaborador, excluirColaborador } from "./routers/colaborador";

const app = new Hono();

const router = {
  colaborador: {
    listar: listarColaboradores,
    criar: criarColaborador,
    atualizarStatus,
    obter: obterColaborador,
    atualizar: atualizarColaborador,
    excluir: excluirColaborador,
  },
};

app.use(
  "/rpc/*",
  cors({
    origin: "https://sturdy-space-parakeet-9g9455x9v4jhpxg9-5173.app.github.dev",
    allowMethods: ["POST", "GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  }),
);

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