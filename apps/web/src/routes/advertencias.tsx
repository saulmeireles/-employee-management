import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Megaphone,
  AlertTriangle,
  PenLine,
  Clock,
  Trash2,
  Plus,
  Pencil,
} from "lucide-react";
import type { TipoAdvertencia } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import { formatarData } from "../lib/format";
import { FormularioAdvertencia } from "../components/FormularioAdvertencia";

export const Route = createFileRoute("/advertencias")({
  component: AdvertenciasPage,
});

const labelTipoAdvertencia: Record<TipoAdvertencia, string> = {
  advertencia: "Advertência",
  orientacao: "Orientação",
};

const badgeTipoAdvertencia: Record<TipoAdvertencia, string> = {
  advertencia: "bg-red-100 text-red-700",
  orientacao: "bg-blue-100 text-blue-700",
};

type FiltroAssinatura = "todas" | "assinadas" | "nao_assinadas";

function AdvertenciasPage() {
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | TipoAdvertencia>("todos");
  const [filtroAssinatura, setFiltroAssinatura] =
    useState<FiltroAssinatura>("todas");
  const [registrando, setRegistrando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);

  const {
    data: advertencias,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["advertenciasTodas"],
    queryFn: () => client.advertencia.listarTodas(),
  });

  const { data: colaboradores } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["advertenciasTodas"] });
    queryClient.invalidateQueries({ queryKey: ["advertencias"] });
  };

  const listaFiltrada = useMemo(() => {
    return (advertencias ?? []).filter((a) => {
      const okTipo = filtroTipo === "todos" || a.tipo === filtroTipo;
      const okAssin =
        filtroAssinatura === "todas" ||
        (filtroAssinatura === "assinadas" && !!a.assinadoEm) ||
        (filtroAssinatura === "nao_assinadas" && !a.assinadoEm);
      const b = busca.trim().toLowerCase();
      const okBusca =
        b === "" ||
        a.colaboradorNome.toLowerCase().includes(b) ||
        a.colaboradorMatricula.toLowerCase().includes(b) ||
        a.motivo.toLowerCase().includes(b) ||
        (a.descricao ?? "").toLowerCase().includes(b);
      return okTipo && okAssin && okBusca;
    });
  }, [advertencias, busca, filtroTipo, filtroAssinatura]);

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro: {getErrorMessage(error)}</p>;

  const total = advertencias?.length ?? 0;
  const qtdAdvertencias = (advertencias ?? []).filter(
    (a) => a.tipo === "advertencia"
  ).length;
  const qtdOrientacoes = (advertencias ?? []).filter(
    (a) => a.tipo === "orientacao"
  ).length;
  const pendentesAssinatura = (advertencias ?? []).filter(
    (a) => !a.assinadoEm
  ).length;

  const cards = [
    { label: "Total", valor: total, icon: Megaphone, cor: "text-blue-600" },
    { label: "Advertências", valor: qtdAdvertencias, icon: AlertTriangle, cor: "text-red-600" },
    { label: "Orientações", valor: qtdOrientacoes, icon: PenLine, cor: "text-sky-600" },
    { label: "Pendentes de assinatura", valor: pendentesAssinatura, icon: Clock, cor: "text-yellow-600" },
  ];

  const colaboradoresAtivos = (colaboradores ?? [])
    .filter((c) => c.status !== "desligado")
    .map((c) => ({ id: c.id, nome: c.nome, matricula: c.matricula }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Advertências / Orientações
          </h1>
          <p className="text-sm text-slate-500">
            Acompanhe advertências e orientações registradas para os colaboradores.
          </p>
        </div>
        <button
          onClick={() => {
            setRegistrando((v) => !v);
            setEditandoId(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={16} />
          {registrando ? "Fechar" : "Registrar advertência/orientação"}
        </button>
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

      {registrando && (
        <FormularioAdvertencia
          colaboradores={colaboradoresAtivos}
          onSucesso={() => {
            invalidar();
            setRegistrando(false);
          }}
          onCancelar={() => setRegistrando(false)}
        />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_200px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por colaborador, matrícula, motivo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={filtroTipo}
          onChange={(e) =>
            setFiltroTipo(e.target.value as "todos" | TipoAdvertencia)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os tipos</option>
          <option value="advertencia">Advertência</option>
          <option value="orientacao">Orientação</option>
        </select>

        <select
          value={filtroAssinatura}
          onChange={(e) =>
            setFiltroAssinatura(e.target.value as FiltroAssinatura)
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todas">Todas as assinaturas</option>
          <option value="assinadas">Assinadas</option>
          <option value="nao_assinadas">Não assinadas</option>
        </select>
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {listaFiltrada.map((a) => {
          const emEdicao = editandoId === a.id;
          return (
            <div key={a.id} className="px-4 py-3 text-sm hover:bg-slate-50">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeTipoAdvertencia[a.tipo]}`}
                >
                  {labelTipoAdvertencia[a.tipo]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {a.motivo}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    <Link
                      to="/colaboradores/$id"
                      params={{ id: a.colaboradorId }}
                      className="text-blue-600 hover:underline"
                    >
                      {a.colaboradorNome}
                    </Link>{" "}
                    ({a.colaboradorMatricula}) · Data {formatarData(a.data)}
                    {a.assinadoEm &&
                      ` · Assinado em ${formatarData(a.assinadoEm)}`}
                  </p>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => setEditandoId(emEdicao ? null : a.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <Pencil size={13} />
                    {emEdicao ? "Fechar" : "Editar"}
                  </button>
                  <button
                    onClick={() => {
                      if (
                        window.confirm("Excluir esta advertência/orientação?")
                      ) {
                        client.advertencia.excluir({ id: a.id }).then(() => invalidar());
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                  >
                    <Trash2 size={13} />
                    Excluir
                  </button>
                </div>
              </div>

              {a.descricao && (
                <p className="mt-1 text-xs text-slate-500">{a.descricao}</p>
              )}
              {a.documentoUrl && (
                <p className="mt-1 text-xs">
                  <a
                    href={a.documentoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    Ver documento
                  </a>
                </p>
              )}

              {emEdicao && (
                <FormularioAdvertencia
                  colaboradorId={a.colaboradorId}
                  advertenciaEditando={a}
                  onSucesso={() => {
                    invalidar();
                    setEditandoId(null);
                  }}
                  onCancelar={() => setEditandoId(null)}
                />
              )}
            </div>
          );
        })}

        {listaFiltrada.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Nenhuma advertência ou orientação encontrada.
          </div>
        )}
      </div>
    </div>
  );
}