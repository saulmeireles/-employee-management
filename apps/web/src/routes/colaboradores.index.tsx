import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { client } from "../lib/rpc";
import type { StatusColaborador } from "@gestao/shared";

export const Route = createFileRoute("/colaboradores/")({
  component: ListaColaboradores,
});

function ListaColaboradores() {
  const [filtroStatus, setFiltroStatus] = useState<StatusColaborador | "todos">("todos");
  const [busca, setBusca] = useState("");

  const { data: colaboradores, isLoading, error } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const { data: cargos } = useQuery({
    queryKey: ["cargos"],
    queryFn: () => client.cargo.listar(),
  });

  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });

  const { data: unidades } = useQuery({
    queryKey: ["unidades"],
    queryFn: () => client.unidade.listar(),
  });

  if (isLoading) return <p>Carregando...</p>;
  if (error) return <p>Erro ao carregar: {String(error)}</p>;

  const nomeCargo = (id: string) => cargos?.find((c) => c.id === id)?.nome ?? "—";
  const nomeSetor = (id: string) => setores?.find((s) => s.id === id)?.nome ?? "—";
  const nomeUnidade = (id: string) => unidades?.find((u) => u.id === id)?.nome ?? "—";

  const filtrados = colaboradores?.filter((c) => {
    const okStatus = filtroStatus === "todos" || c.status === filtroStatus;
    const okBusca =
      busca.trim() === "" ||
      c.nome.toLowerCase().includes(busca.toLowerCase()) ||
      c.matricula.toLowerCase().includes(busca.toLowerCase());
    return okStatus && okBusca;
  });

  return (
    <div>
      <div className="cabecalho-lista">
        <h1>Colaboradores</h1>
        <Link to="/colaboradores/novo" className="btn-novo">
          + Nova admissão
        </Link>
      </div>

      <div className="filtros">
        <input
          placeholder="Buscar por nome ou matrícula..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select
          value={filtroStatus}
          onChange={(e) =>
            setFiltroStatus(e.target.value as StatusColaborador | "todos")
          }
        >
          <option value="todos">Todos os status</option>
          <option value="ativo">Ativo</option>
          <option value="afastado">Afastado</option>
          <option value="desligado">Desligado</option>
        </select>
      </div>

      <ul>
        {filtrados?.map((c) => (
          <li key={c.id} className="item-colaborador">
            <div className="avatar">
              {c.fotoUrl ? (
                <img src={c.fotoUrl} alt={c.nome} />
              ) : (
                <span>{c.nome.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="info-colaborador">
              <strong>{c.nome}</strong>
              <small>
                {c.matricula} · {nomeCargo(c.cargoId)} · {nomeSetor(c.setorId)} ·{" "}
                {nomeUnidade(c.unidadeId)}
              </small>
            </div>
            <span className={`status-badge status-${c.status}`}>{c.status}</span>
            <Link to="/colaboradores/$id" params={{ id: c.id }} className="btn-editar">
              Detalhes
            </Link>
          </li>
        ))}
      </ul>

      {filtrados?.length === 0 && (
        <p style={{ textAlign: "center", marginTop: "1rem" }}>
          Nenhum colaborador encontrado.
        </p>
      )}
    </div>
  );
}
