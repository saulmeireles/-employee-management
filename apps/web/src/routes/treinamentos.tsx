import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  GraduationCap,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import { formatarData } from "../lib/format";

export const Route = createFileRoute("/treinamentos")({
  component: TreinamentosPage,
});

type StatusValidade = "sem_validade" | "em_dia" | "vencendo" | "vencido";

function classificarValidade(dataValidade: string | null): StatusValidade {
  if (!dataValidade) return "sem_validade";
  const hoje = new Date().toISOString().slice(0, 10);
  const limite = new Date();
  limite.setDate(limite.getDate() + 30);
  const limiteISO = limite.toISOString().slice(0, 10);
  if (dataValidade < hoje) return "vencido";
  if (dataValidade <= limiteISO) return "vencendo";
  return "em_dia";
}

const badgeValidade: Record<StatusValidade, { label: string; classe: string }> = {
  sem_validade: { label: "Sem validade", classe: "bg-slate-100 text-slate-600" },
  em_dia: { label: "Em dia", classe: "bg-green-100 text-green-700" },
  vencendo: { label: "Vence em breve", classe: "bg-yellow-100 text-yellow-700" },
  vencido: { label: "Vencido", classe: "bg-red-100 text-red-700" },
};

function TreinamentosPage() {
  const [busca, setBusca] = useState("");
  const [filtroValidade, setFiltroValidade] = useState<
    "todos" | StatusValidade
  >("todos");

  const {
    data: registros,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["colaboradorTreinamentosTodos"],
    queryFn: () => client.colaboradorTreinamento.listarTodos(),
  });

  const listaFiltrada = useMemo(() => {
    return (registros ?? []).filter((r) => {
      const st = classificarValidade(r.dataValidade);
      const okVal = filtroValidade === "todos" || st === filtroValidade;
      const b = busca.trim().toLowerCase();
      const okBusca =
        b === "" ||
        r.colaboradorNome.toLowerCase().includes(b) ||
        r.colaboradorMatricula.toLowerCase().includes(b) ||
        r.treinamentoNome.toLowerCase().includes(b) ||
        (r.treinamentoNorma ?? "").toLowerCase().includes(b);
      return okVal && okBusca;
    });
  }, [registros, busca, filtroValidade]);

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro: {getErrorMessage(error)}</p>;

  const total = registros?.length ?? 0;
  const vencidos = (registros ?? []).filter(
    (r) => classificarValidade(r.dataValidade) === "vencido"
  ).length;
  const vencendo = (registros ?? []).filter(
    (r) => classificarValidade(r.dataValidade) === "vencendo"
  ).length;

  const cards = [
    {
      label: "Treinamentos registrados",
      valor: total,
      icon: GraduationCap,
      cor: "text-blue-600",
    },
    { label: "Vencidos", valor: vencidos, icon: AlertTriangle, cor: "text-red-600" },
    { label: "Vencem em breve", valor: vencendo, icon: Clock, cor: "text-yellow-600" },
    {
      label: "Em dia / sem validade",
      valor: total - vencidos - vencendo,
      icon: CheckCircle2,
      cor: "text-green-600",
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Treinamentos / Certificações
        </h1>
        <p className="text-sm text-slate-500">
          Acompanhe treinamentos realizados, normas e vencimentos de reciclagem.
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por colaborador, matrícula, treinamento ou norma..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={filtroValidade}
          onChange={(e) =>
            setFiltroValidade(e.target.value as "todos" | StatusValidade)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todas as validades</option>
          <option value="em_dia">Em dia</option>
          <option value="vencendo">Vence em breve</option>
          <option value="vencido">Vencido</option>
          <option value="sem_validade">Sem validade</option>
        </select>
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {listaFiltrada.map((r) => {
          const st = classificarValidade(r.dataValidade);
          const bd = badgeValidade[st];
          return (
            <div
              key={r.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">
                  {r.treinamentoNome}
                  {r.treinamentoNorma && (
                    <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      {r.treinamentoNorma}
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-slate-500">
                  <Link
                    to="/colaboradores/$id"
                    params={{ id: r.colaboradorId }}
                    className="text-blue-600 hover:underline"
                  >
                    {r.colaboradorNome}
                  </Link>{" "}
                  ({r.colaboradorMatricula}) · Realização{" "}
                  {formatarData(r.dataRealizacao)}
                  {r.dataValidade &&
                    ` · Validade ${formatarData(r.dataValidade)}`}
                </p>
              </div>

              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${bd.classe}`}
              >
                {bd.label}
              </span>
            </div>
          );
        })}

        {listaFiltrada.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Nenhum treinamento encontrado.
          </div>
        )}
      </div>
    </div>
  );
}