import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Plus, Pencil, Check, X } from "lucide-react";
import type { CatalogoItem, CatalogoInput } from "@gestao/shared";
import { getErrorMessage } from "../lib/errors";

interface Props {
  titulo: string;
  queryKey: string;
  api: {
    listar: () => Promise<CatalogoItem[]>;
    criar: (input: CatalogoInput) => Promise<CatalogoItem>;
    atualizar: (input: CatalogoInput & { id: string }) => Promise<CatalogoItem>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
}

export function CatalogoManager({ titulo, queryKey, api }: Props) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nomeEdicao, setNomeEdicao] = useState("");

  const { data: itens, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: () => api.listar(),
  });

  const criar = useMutation({
    mutationFn: (input: CatalogoInput) => api.criar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setNome("");
    },
  });

  const atualizar = useMutation({
    mutationFn: (input: CatalogoInput & { id: string }) => api.atualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      setEditandoId(null);
      setNomeEdicao("");
    },
  });

  const excluir = useMutation({
    mutationFn: (id: string) => api.excluir({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) return;
    criar.mutate({ nome: nome.trim() });
  };

  const iniciarEdicao = (item: CatalogoItem) => {
    setEditandoId(item.id);
    setNomeEdicao(item.nome);
  };

  const salvarEdicao = (id: string) => {
    if (nomeEdicao.trim().length < 2) return;
    atualizar.mutate({ id, nome: nomeEdicao.trim() });
  };

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-800">{titulo}</h2>

      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder={`Novo ${titulo.toLowerCase().replace(/s$/, "")}`}
          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <button
          type="submit"
          disabled={criar.isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          <Plus size={16} />
          Adicionar
        </button>
      </form>

      {criar.error && (
        <p className="text-sm text-red-600">{getErrorMessage(criar.error)}</p>
      )}

      <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
        {itens?.map((item) => {
          const emEdicao = editandoId === item.id;
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
            >
              {emEdicao ? (
                <>
                  <input
                    value={nomeEdicao}
                    onChange={(e) => setNomeEdicao(e.target.value)}
                    className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                    autoFocus
                  />
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => salvarEdicao(item.id)}
                      disabled={atualizar.isPending}
                      className="rounded-md bg-green-50 p-1.5 text-green-700 hover:bg-green-100"
                      aria-label="Salvar"
                    >
                      <Check size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditandoId(null)}
                      className="rounded-md bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                      aria-label="Cancelar"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-slate-800">{item.nome}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => iniciarEdicao(item)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                    >
                      <Pencil size={13} />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Excluir "${item.nome}"?`)) {
                          excluir.mutate(item.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={13} />
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}

        {itens?.length === 0 && (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            Nenhum item cadastrado.
          </div>
        )}
      </div>

      {(atualizar.error || excluir.error) && (
        <p className="text-sm text-red-600">
          {getErrorMessage(atualizar.error ?? excluir.error)}
        </p>
      )}
    </div>
  );
}