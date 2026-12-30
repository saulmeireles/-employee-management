import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type {
  Colaborador,
  ColaboradorInput,
  ColaboradorUpdateInput,
  CatalogoItem,
  CatalogoInput,
  Movimentacao,
  Item,
  ItemInput,
  ItemUpdateInput,
  Entrega,
  EntregaInput,
  EntregaDevolucaoInput,
  Aso,
  AsoInput,
  AsoUpdateInput,
  Treinamento,
  TreinamentoInput,
  TreinamentoUpdateInput,
  ColaboradorTreinamento,
  ColaboradorTreinamentoInput,
  ColaboradorTreinamentoUpdateInput,
  Advertencia,
  AdvertenciaInput,
  AdvertenciaUpdateInput,
  Ferias,
  FeriasInput,
  FeriasUpdateInput,
  StatusFerias,
} from "@gestao/shared";

export interface RequisitoItem {
  id: string;
  setorId: string;
  itemId: string;
  obrigatorio: number;
}

export type AsoDetalhado = Aso & {
  colaboradorNome: string;
  colaboradorMatricula: string;
};

export type TreinamentoDetalhado = ColaboradorTreinamento & {
  treinamentoNome: string;
  treinamentoNorma: string | null;
  colaboradorNome: string;
  colaboradorMatricula: string;
};

export type AdvertenciaDetalhada = Advertencia & {
  colaboradorNome: string;
  colaboradorMatricula: string;
};

export type FeriasDetalhada = Ferias & {
  colaboradorNome: string;
  colaboradorMatricula: string;
};

export type FeriasVencendo = {
  colaboradorId: string;
  colaboradorNome: string;
  colaboradorMatricula: string;
  dataAdmissao: string;
  limiteConcessivo: string;
  diasRestantes: number;
};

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
    mudarCargo: (input: {  id: string;  cargoId: string;  setorId?: string;  unidadeId?: string;  data: string;  motivo?: string;}) => Promise<Colaborador>;
    transferir: (input: { id: string; unidadeId: string; setorId: string; data: string; motivo?: string }) => Promise<Colaborador>;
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
  item: {
    listar: () => Promise<Item[]>;
    obter: (input: { id: string }) => Promise<Item>;
    criar: (input: ItemInput) => Promise<Item>;
    atualizar: (input: ItemUpdateInput & { id: string }) => Promise<Item>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  entrega: {
    registrar: (input: EntregaInput) => Promise<
      Entrega & {
        itemNome: string;
        itemTipo: string;
        itemCategoria: string;
        ca: string | null;
        caValidade: string | null;
        colaboradorNome: string;
        colaboradorMatricula: string;
      }
    >;
    devolver: (input: EntregaDevolucaoInput) => Promise<
      Entrega & {
        itemNome: string;
        itemTipo: string;
        itemCategoria: string;
        ca: string | null;
        caValidade: string | null;
        colaboradorNome: string;
        colaboradorMatricula: string;
      }
    >;
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<
      Array<
        Entrega & {
          itemNome: string;
          itemTipo: string;
          itemCategoria: string;
          ca: string | null;
          caValidade: string | null;
          colaboradorNome: string;
          colaboradorMatricula: string;
        }
      >
    >;
    listarAtivas: () => Promise<
      Array<
        Entrega & {
          itemNome: string;
          itemTipo: string;
          itemCategoria: string;
          ca: string | null;
          caValidade: string | null;
          colaboradorNome: string;
          colaboradorMatricula: string;
        }
      >
    >;
    listarVencendo: (input?: { dias: number }) => Promise<
      Array<
        Entrega & {
          itemNome: string;
          itemTipo: string;
          itemCategoria: string;
          ca: string | null;
          caValidade: string | null;
          colaboradorNome: string;
          colaboradorMatricula: string;
        }
      >
    >;
    listarTodas: () => Promise<
      Array<
        Entrega & {
          itemNome: string;
          itemTipo: string;
          itemCategoria: string;
          ca: string | null;
          caValidade: string | null;
          colaboradorNome: string;
          colaboradorMatricula: string;
        }
      >
    >;
  };
  requisito: {
    listarPorSetor: (input: { setorId: string }) => Promise<RequisitoItem[]>;
    listarTodos: () => Promise<RequisitoItem[]>;
    definirDoSetor: (input: { setorId: string; itemIds: string[] }) => Promise<RequisitoItem[]>;
    adicionar: (input: { setorId: string; itemId: string }) => Promise<RequisitoItem>;
    remover: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  aso: {
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<AsoDetalhado[]>;
    listarTodos: () => Promise<AsoDetalhado[]>;
    registrar: (input: AsoInput) => Promise<AsoDetalhado>;
    atualizar: (input: AsoUpdateInput & { id: string }) => Promise<AsoDetalhado>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
    listarVencendo: (input?: { dias: number }) => Promise<AsoDetalhado[]>;
  };
  treinamento: {
    listar: () => Promise<Treinamento[]>;
    obter: (input: { id: string }) => Promise<Treinamento>;
    criar: (input: TreinamentoInput) => Promise<Treinamento>;
    atualizar: (input: TreinamentoUpdateInput & { id: string }) => Promise<Treinamento>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  colaboradorTreinamento: {
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<TreinamentoDetalhado[]>;
    listarTodos: () => Promise<TreinamentoDetalhado[]>;
    listarVencendo: (input?: { dias: number }) => Promise<TreinamentoDetalhado[]>;
    registrar: (input: ColaboradorTreinamentoInput) => Promise<TreinamentoDetalhado>;
    atualizar: (input: ColaboradorTreinamentoUpdateInput & { id: string }) => Promise<TreinamentoDetalhado>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  advertencia: {
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<AdvertenciaDetalhada[]>;
    listarTodas: () => Promise<AdvertenciaDetalhada[]>;
    registrar: (input: AdvertenciaInput) => Promise<AdvertenciaDetalhada>;
    atualizar: (input: AdvertenciaUpdateInput & { id: string }) => Promise<AdvertenciaDetalhada>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
  ferias: {
    listarPorColaborador: (input: { colaboradorId: string }) => Promise<FeriasDetalhada[]>;
    listarTodas: () => Promise<FeriasDetalhada[]>;
    registrar: (input: FeriasInput) => Promise<FeriasDetalhada>;
    atualizar: (input: FeriasUpdateInput & { id: string }) => Promise<FeriasDetalhada>;
    mudarStatus: (input: { id: string; status: StatusFerias }) => Promise<FeriasDetalhada>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
    listarVencendo: (input?: { dias: number }) => Promise<FeriasVencendo[]>;
  };
}

const rpcUrl = new URL("/rpc", window.location.origin).toString();

const link = new RPCLink({
  url: rpcUrl,
  fetch: (input, init) =>
    fetch(input, { ...init, credentials: "include" }),
});

export const client = createORPCClient(link) as unknown as AppRouter;