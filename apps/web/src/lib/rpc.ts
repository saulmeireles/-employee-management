import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type {
  Colaborador,
  ColaboradorInput,
  ColaboradorUpdateInput,
  CatalogoItem,
  CatalogoInput,
  Movimentacao,
} from "@gestao/shared";

export interface AppRouter {
  colaborador: {
    listar: () => Promise<Colaborador[]>;
    criar: (input: ColaboradorInput) => Promise<Colaborador>;
    obter: (input: { id: string }) => Promise<Colaborador>;
    atualizarDados: (
      input: ColaboradorUpdateInput & { id: string }
    ) => Promise<Colaborador>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
    afastar: (input: { id: string; data: string; motivo: string }) => Promise<Colaborador>;
    retornar: (input: { id: string; data: string; motivo?: string }) => Promise<Colaborador>;
    mudarCargo: (input: {
      id: string;
      cargoId: string;
      data: string;
      motivo?: string;
    }) => Promise<Colaborador>;
    transferir: (input: {
      id: string;
      unidadeId: string;
      setorId: string;
      data: string;
      motivo?: string;
    }) => Promise<Colaborador>;
    demitir: (input: { id: string; data: string; motivo: string }) => Promise<Colaborador>;
  };
  movimentacao: {
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<Movimentacao[]>;
    listarTodas: () => Promise<Movimentacao[]>;
  };
  cargo: {
    listar: () => Promise<CatalogoItem[]>;
    criar: (input: CatalogoInput) => Promise<CatalogoItem>;
    atualizar: (input: CatalogoInput & { id: string }) => Promise<CatalogoItem>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  setor: {
    listar: () => Promise<CatalogoItem[]>;
    criar: (input: CatalogoInput) => Promise<CatalogoItem>;
    atualizar: (input: CatalogoInput & { id: string }) => Promise<CatalogoItem>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  unidade: {
    listar: () => Promise<CatalogoItem[]>;
    criar: (input: CatalogoInput) => Promise<CatalogoItem>;
    atualizar: (input: CatalogoInput & { id: string }) => Promise<CatalogoItem>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
}

const rpcUrl = new URL("/rpc", window.location.origin).toString();

const link = new RPCLink({
  url: rpcUrl,
});

export const client = createORPCClient(link) as unknown as AppRouter;