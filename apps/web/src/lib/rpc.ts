import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { Colaborador, ColaboradorInput, StatusColaborador } from "@gestao/shared";

export interface AppRouter {
  colaborador: {
    listar: () => Promise<Colaborador[]>;
    criar: (input: ColaboradorInput) => Promise<Colaborador>;
    obter: (input: { id: string }) => Promise<Colaborador>;
    atualizar: (input: ColaboradorInput & { id: string }) => Promise<Colaborador>;
    atualizarStatus: (input: { id: string; status: StatusColaborador }) => Promise<{ sucesso: boolean }>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
}

const rpcUrl = new URL("/rpc", window.location.origin).toString();

const link = new RPCLink({
  url: rpcUrl,
});

export const client = createORPCClient(link) as unknown as AppRouter;