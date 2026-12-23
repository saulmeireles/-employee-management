import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { client } from "../lib/rpc";
import type { StatusColaborador } from "@gestao/shared";

export const Route = createFileRoute("/colaboradores/")({
  component: ListaColaboradores,
});

const badgeStatus: Record<StatusColaborador, string> = {
  ativo: "bg-green-100 text-green-700",
  afastado: "bg-yellow-100 text-yellow-700",
  desligado: "bg-red-100 text-red-700",
};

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

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro ao carregar: {String(error)}</p>;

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
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Colaboradores</h1>
          <p className="text-sm text-slate-500">
            Gerencie admissões, status e movimentações.
          </p>
        </div>
        <Link
          to="/colaboradores/novo"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={16} />
          Nova admissão
        </Link>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por nome ou matrícula..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <select
          value={filtroStatus}
          onChange={(e) =>
            setFiltroStatus(e.target.value as StatusColaborador | "todos")
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os status</option>
          <option value="ativo">Ativo</option>
          <option value="afastado">Afastado</option>
          <option value="desligado">Desligado</option>
        </select>
      </div>

      {/* Lista */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {filtrados?.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-slate-50"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-semibold text-blue-700">
              {c.fotoUrl ? (
                <img
                  src={c.fotoUrl}
                  alt={c.nome}
                  className="h-full w-full object-cover"
                />
              ) : (
                c.nome.charAt(0).toUpperCase()
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {c.nome}
              </p>
              <p className="truncate text-xs text-slate-500">
                {c.matricula} · {nomeCargo(c.cargoId)} · {nomeSetor(c.setorId)} ·{" "}
                {nomeUnidade(c.unidadeId)}
              </p>
            </div>

            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStatus[c.status]}`}
            >
              {c.status}
            </span>

            <Link
              to="/colaboradores/$id"
              params={{ id: c.id }}
              className="text-sm font-medium text-blue-600 hover:underline"
            >
              Detalhes
            </Link>
          </div>
        ))}

        {filtrados?.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Nenhum colaborador encontrado.
          </div>
        )}
      </div>
    </div>
  );
}