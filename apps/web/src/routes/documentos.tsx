import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  FileText,
  AlertTriangle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import type { TipoAso, ResultadoAso } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import { formatarData } from "../lib/format";

export const Route = createFileRoute("/documentos")({
  component: DocumentosPage,
});

const labelTipoAso: Record<TipoAso, string> = {
  admissional: "Admissional",
  periodico: "Periódico",
  demissional: "Demissional",
  retorno_trabalho: "Retorno ao trabalho",
  mudanca_risco: "Mudança de risco",
};

const labelResultadoAso: Record<ResultadoAso, string> = {
  apto: "Apto",
  inapto: "Inapto",
  apto_com_restricao: "Apto com restrição",
};

const badgeResultado: Record<ResultadoAso, string> = {
  apto: "bg-green-100 text-green-700",
  inapto: "bg-red-100 text-red-700",
  apto_com_restricao: "bg-yellow-100 text-yellow-700",
};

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

function DocumentosPage() {
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | TipoAso>("todos");
  const [filtroValidade, setFiltroValidade] = useState<"todos" | StatusValidade>("todos");

  const {
    data: asos,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["asosTodos"],
    queryFn: () => client.aso.listarTodos(),
  });

  const listaFiltrada = useMemo(() => {
    return (asos ?? []).filter((a) => {
      const st = classificarValidade(a.dataValidade);
      const okTipo = filtroTipo === "todos" || a.tipo === filtroTipo;
      const okVal = filtroValidade === "todos" || st === filtroValidade;
      const b = busca.trim().toLowerCase();
      const okBusca =
        b === "" ||
        a.colaboradorNome.toLowerCase().includes(b) ||
        a.colaboradorMatricula.toLowerCase().includes(b) ||
        labelTipoAso[a.tipo].toLowerCase().includes(b);
      return okTipo && okVal && okBusca;
    });
  }, [asos, busca, filtroTipo, filtroValidade]);

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro: {getErrorMessage(error)}</p>;

  const total = asos?.length ?? 0;
  const vencidos = (asos ?? []).filter(
    (a) => classificarValidade(a.dataValidade) === "vencido"
  ).length;
  const vencendo = (asos ?? []).filter(
    (a) => classificarValidade(a.dataValidade) === "vencendo"
  ).length;

  const cards = [
    { label: "ASOs registrados", valor: total, icon: FileText, cor: "text-blue-600" },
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
        <h1 className="text-xl font-bold text-slate-900">Documentos / ASO</h1>
        <p className="text-sm text-slate-500">
          Acompanhe atestados de saúde ocupacional, resultados e vencimentos.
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por colaborador, matrícula ou tipo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value as "todos" | TipoAso)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os tipos</option>
          {(Object.keys(labelTipoAso) as TipoAso[]).map((t) => (
            <option key={t} value={t}>
              {labelTipoAso[t]}
            </option>
          ))}
        </select>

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
        {listaFiltrada.map((a) => {
          const st = classificarValidade(a.dataValidade);
          const bd = badgeValidade[st];
          return (
            <div
              key={a.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">
                  ASO {labelTipoAso[a.tipo]}{" "}
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeResultado[a.resultado]}`}
                  >
                    {labelResultadoAso[a.resultado]}
                  </span>
                </p>
                <p className="truncate text-xs text-slate-500">
                  <Link
                    to="/colaboradores/$id"
                    params={{ id: a.colaboradorId }}
                    className="text-blue-600 hover:underline"
                  >
                    {a.colaboradorNome}
                  </Link>{" "}
                  ({a.colaboradorMatricula}) · Emissão {formatarData(a.dataEmissao)}
                  {a.dataValidade && ` · Validade ${formatarData(a.dataValidade)}`}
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
            Nenhum ASO encontrado.
          </div>
        )}
      </div>
    </div>
  );
}