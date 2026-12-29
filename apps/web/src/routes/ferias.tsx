import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Palmtree,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import type { StatusFerias } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import { formatarData } from "../lib/format";

export const Route = createFileRoute("/ferias")({
  component: FeriasPage,
});

const labelStatus: Record<StatusFerias, string> = {
  programada: "Programada",
  aprovada: "Aprovada",
  gozada: "Gozada",
  cancelada: "Cancelada",
};

const badgeStatus: Record<StatusFerias, string> = {
  programada: "bg-slate-100 text-slate-700",
  aprovada: "bg-blue-100 text-blue-700",
  gozada: "bg-green-100 text-green-700",
  cancelada: "bg-red-100 text-red-700",
};

function FeriasPage() {
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | StatusFerias>(
    "todos"
  );

  const {
    data: ferias,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["feriasTodas"],
    queryFn: () => client.ferias.listarTodas(),
  });

  const { data: vencendo } = useQuery({
    queryKey: ["feriasVencendo"],
    queryFn: () => client.ferias.listarVencendo({ dias: 60 }),
  });

  const listaFiltrada = useMemo(() => {
    return (ferias ?? []).filter((f) => {
      const okStatus = filtroStatus === "todos" || f.status === filtroStatus;
      const b = busca.trim().toLowerCase();
      const okBusca =
        b === "" ||
        f.colaboradorNome.toLowerCase().includes(b) ||
        f.colaboradorMatricula.toLowerCase().includes(b);
      return okStatus && okBusca;
    });
  }, [ferias, busca, filtroStatus]);

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro: {getErrorMessage(error)}</p>;

  const total = ferias?.length ?? 0;
  const programadas =
    ferias?.filter((f) => f.status === "programada").length ?? 0;
  const aprovadas = ferias?.filter((f) => f.status === "aprovada").length ?? 0;
  const gozadas = ferias?.filter((f) => f.status === "gozada").length ?? 0;

  const cards = [
    { label: "Programadas", valor: programadas, icon: Clock, cor: "text-slate-600" },
    { label: "Aprovadas", valor: aprovadas, icon: Palmtree, cor: "text-blue-600" },
    { label: "Gozadas", valor: gozadas, icon: CheckCircle2, cor: "text-green-600" },
    {
      label: "Concessivo vencendo",
      valor: vencendo?.length ?? 0,
      icon: AlertTriangle,
      cor: "text-red-600",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Férias</h1>
        <p className="text-sm text-slate-500">
          Acompanhe períodos programados, aprovados, gozados e alertas de
          período concessivo.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-2xl font-bold text-slate-900">{c.valor}</p>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {c.label}
                </p>
              </div>
              <Icon size={26} className={c.cor} />
            </div>
          );
        })}
      </div>

      {vencendo && vencendo.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="mb-2 flex items-center gap-2 font-semibold">
            <AlertTriangle size={16} />
            Período concessivo vencendo/vencido ({vencendo.length})
          </p>
          <ul className="list-inside list-disc space-y-1">
            {vencendo.map((v) => (
              <li key={v.colaboradorId}>
                <Link
                  to="/colaboradores/$id"
                  params={{ id: v.colaboradorId }}
                  className="font-medium underline"
                >
                  {v.colaboradorNome} ({v.colaboradorMatricula})
                </Link>{" "}
                — limite concessivo {formatarData(v.limiteConcessivo)}
                {v.diasRestantes < 0
                  ? ` (vencido há ${Math.abs(v.diasRestantes)} dias)`
                  : ` (${v.diasRestantes} dias restantes)`}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por colaborador ou matrícula..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={filtroStatus}
          onChange={(e) =>
            setFiltroStatus(e.target.value as "todos" | StatusFerias)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os status</option>
          <option value="programada">Programada</option>
          <option value="aprovada">Aprovada</option>
          <option value="gozada">Gozada</option>
          <option value="cancelada">Cancelada</option>
        </select>
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {listaFiltrada.map((f) => (
          <div
            key={f.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-900">
                <Link
                  to="/colaboradores/$id"
                  params={{ id: f.colaboradorId }}
                  className="text-blue-600 hover:underline"
                >
                  {f.colaboradorNome}
                </Link>{" "}
                ({f.colaboradorMatricula})
              </p>
              <p className="truncate text-xs text-slate-500">
                {formatarData(f.dataInicio)} → {formatarData(f.dataFim)} ·{" "}
                {f.dias} dias
                {f.abono === 1 ? " · com abono" : ""}
              </p>
            </div>

            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeStatus[f.status]}`}
            >
              {labelStatus[f.status]}
            </span>
          </div>
        ))}

        {listaFiltrada.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Nenhum período de férias encontrado.
          </div>
        )}
      </div>

      <p className="text-center text-xs text-slate-400">
        Total de registros: {total}
      </p>
    </div>
  );
}