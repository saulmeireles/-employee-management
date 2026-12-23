import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Plus } from "lucide-react";
import type { CatalogoItem, CatalogoInput } from "@gestao/shared";

interface Props {
  titulo: string;
  queryKey: string;
  api: {
    listar: () => Promise<CatalogoItem[]>;
    criar: (input: CatalogoInput) => Promise<CatalogoItem>;
    excluir: (input: { id: string }) => Promise<{ sucesso: boolean }>;
  };
}

export function CatalogoManager({ titulo, queryKey, api }: Props) {
  const queryClient = useQueryClient();
  const [nome, setNome] = useState("");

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

      <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
        {itens?.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between px-4 py-2.5 text-sm"
          >
            <span className="text-slate-800">{item.nome}</span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Excluir "${item.nome}"?`)) {
                  excluir.mutate(item.id);
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
            >
              <Trash2 size={14} />
              Excluir
            </button>
          </div>
        ))}

        {itens?.length === 0 && (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            Nenhum item cadastrado.
          </div>
        )}
      </div>
    </div>
  );
}