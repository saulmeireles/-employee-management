import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "../lib/rpc";
import { ColaboradorForm } from "../components/ColaboradorForm";
import type { StatusColaborador } from "@gestao/shared";

export const Route = createFileRoute("/")({
  component: ListaColaboradores,
});

function ListaColaboradores() {
  const queryClient = useQueryClient();
  const [filtroStatus, setFiltroStatus] = useState<StatusColaborador | "todos">("todos");

  const { data: colaboradores, isLoading, error } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const atualizarStatus = useMutation({
    mutationFn: (vars: { id: string; status: StatusColaborador }) =>
      client.colaborador.atualizarStatus(vars),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    },
  });

  const excluirColaborador = useMutation({
    mutationFn: (id: string) => client.colaborador.excluir({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    },
  });

  if (isLoading) return <p>Carregando...</p>;
  if (error) return <p>Erro ao carregar: {String(error)}</p>;

  const colaboradoresFiltrados =
    filtroStatus === "todos"
      ? colaboradores
      : colaboradores?.filter((c) => c.status === filtroStatus);

  return (
    <div>
      <h1>Colaboradores</h1>

      <ColaboradorForm
        onSuccess={() =>
          queryClient.invalidateQueries({ queryKey: ["colaboradores"] })
        }
      />

      <div className="filtro">
        <label>
          Filtrar por status:{" "}
          <select
            value={filtroStatus}
            onChange={(e) =>
              setFiltroStatus(e.target.value as StatusColaborador | "todos")
            }
          >
            <option value="todos">Todos</option>
            <option value="ativo">Ativo</option>
            <option value="inativo">Inativo</option>
            <option value="afastado">Afastado</option>
          </select>
        </label>
      </div>

      <ul>
        {colaboradoresFiltrados?.map((c) => (
          <li key={c.id}>
            <strong>{c.nome}</strong> — {c.funcao} — {c.idade} anos —{" "}
            <select
              value={c.status}
              onChange={(e) =>
                atualizarStatus.mutate({
                  id: c.id,
                  status: e.target.value as StatusColaborador,
                })
              }
            >
              <option value="ativo">Ativo</option>
              <option value="inativo">Inativo</option>
              <option value="afastado">Afastado</option>
            </select>{" "}
            <Link to="/colaboradores/$id" params={{ id: c.id }}>
              Editar
            </Link>{" "}
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Excluir ${c.nome}?`)) {
                  excluirColaborador.mutate(c.id);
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