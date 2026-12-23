import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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

  if (isLoading) return <p>Carregando...</p>;

  return (
    <div>
      <h2>{titulo}</h2>
      <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder={`Novo ${titulo.toLowerCase().replace(/s$/, "")}`}
        />
        <button type="submit" disabled={criar.isPending}>
          {criar.isPending ? "Salvando..." : "Adicionar"}
        </button>
      </form>

      <ul>
        {itens?.map((item) => (
          <li key={item.id}>
            <span>{item.nome}</span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Excluir "${item.nome}"?`)) {
                  excluir.mutate(item.id);
                }
              }}
            >
              Excluir
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}