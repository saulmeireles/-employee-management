import { formatarData } from "../lib/format";
import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  HardHat,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Map,
} from "lucide-react";
import type { CategoriaItem } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import {
  BonecoEpi,
  type CategoriaHotspot,
  type StatusCategoria,
} from "../components/BonecoEpi";

export const Route = createFileRoute("/epis")({
  component: EpisPage,
});

const labelTipo: Record<string, string> = {
  epi: "EPI",
  fardamento: "Fardamento",
};

const labelCategoria: Record<string, string> = {
  cabeca: "Cabeça",
  olhos: "Olhos",
  maos: "Mãos",
  pes: "Pés",
  corpo: "Corpo",
  auditivo: "Auditivo",
  respiratorio: "Respiratório",
  camisa: "Camisa",
  calca: "Calça",
  jaqueta: "Jaqueta",
  outros: "Outros",
};

const labelHotspot: Record<CategoriaHotspot, string> = {
  cabeca: "Cabeça",
  olhos: "Olhos",
  auditivo: "Auditivo",
  respiratorio: "Respiratório",
  corpo: "Tronco",
  fardamento: "Fardamento",
  maos: "Mãos",
  pes: "Pés",
};

const CATEGORIAS_EPI: Exclude<CategoriaHotspot, "fardamento">[] = [
  "cabeca",
  "olhos",
  "auditivo",
  "respiratorio",
  "corpo",
  "maos",
  "pes",
];

const CATEGORIAS_FARDAMENTO: CategoriaItem[] = ["camisa", "calca", "jaqueta"];

type StatusCa = "sem_ca" | "em_dia" | "vencendo" | "vencido";

function classificarCa(caValidade: string | null): StatusCa {
  if (!caValidade) return "sem_ca";
  const hoje = new Date().toISOString().slice(0, 10);
  const limite = new Date();
  limite.setDate(limite.getDate() + 30);
  const limiteISO = limite.toISOString().slice(0, 10);
  if (caValidade < hoje) return "vencido";
  if (caValidade <= limiteISO) return "vencendo";
  return "em_dia";
}

function piorStatus(statuses: StatusCa[]): "ok" | "vencendo" | "vencido" {
  if (statuses.length === 0) return "ok";
  const peso: Record<StatusCa, number> = {
    vencido: 0,
    vencendo: 1,
    sem_ca: 2,
    em_dia: 3,
  };
  const pior = [...statuses].sort((a, b) => peso[a] - peso[b])[0];
  return pior === "vencido"
    ? "vencido"
    : pior === "vencendo"
    ? "vencendo"
    : "ok";
}

const badgeCa: Record<StatusCa, { label: string; classe: string }> = {
  sem_ca: { label: "Sem CA", classe: "bg-slate-100 text-slate-600" },
  em_dia: { label: "Em dia", classe: "bg-green-100 text-green-700" },
  vencendo: { label: "Vence em breve", classe: "bg-yellow-100 text-yellow-700" },
  vencido: { label: "Vencido", classe: "bg-red-100 text-red-700" },
};

function EpisPage() {
  const [aba, setAba] = useState<"ativas" | "devolvidas">("ativas");
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<
    "todos" | "epi" | "fardamento"
  >("todos");
  const [filtroCa, setFiltroCa] = useState<"todos" | StatusCa>("todos");

  const [mostrarMapa, setMostrarMapa] = useState(false);
  const [colaboradorMapaId, setColaboradorMapaId] = useState("");
  const [hotspotSel, setHotspotSel] = useState<CategoriaHotspot | null>(null);

  const {
    data: ativas,
    isLoading: carregandoAtivas,
    error: erroAtivas,
  } = useQuery({
    queryKey: ["entregasAtivas"],
    queryFn: () => client.entrega.listarAtivas(),
  });

  const {
    data: todas,
    isLoading: carregandoTodas,
    error: erroTodas,
  } = useQuery({
    queryKey: ["entregasTodas"],
    queryFn: () => client.entrega.listarTodas(),
  });

  const { data: colaboradores } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });

  const { data: itens } = useQuery({
    queryKey: ["itens"],
    queryFn: () => client.item.listar(),
  });

  const colaboradorSel = colaboradores?.find((c) => c.id === colaboradorMapaId);

  const setorSel = setores?.find((s) => s.id === colaboradorSel?.setorId);
  const ehOperacao = (setorSel?.nome ?? "").toLowerCase().includes("opera");

  const imagemPerfil = (() => {
    if (!colaboradorSel) return undefined;
    if (ehOperacao) {
      return colaboradorSel.genero === "feminino"
        ? "/ppe-fem.png"
        : "/boneco-3d.png";
    }
    return colaboradorSel.genero === "feminino"
      ? "/ppe-adm-fem.png"
      : "/ppe-adm-mas.png";
  })();

  const { data: requisitosSetor } = useQuery({
    queryKey: ["requisitos", colaboradorSel?.setorId],
    queryFn: () =>
      client.requisito.listarPorSetor({ setorId: colaboradorSel!.setorId }),
    enabled: !!colaboradorSel,
  });

  const devolvidas = useMemo(
    () => (todas ?? []).filter((e) => !!e.dataDevolucao),
    [todas]
  );

  const isLoading = carregandoAtivas || carregandoTodas;
  const error = erroAtivas || erroTodas;

  const listaBase = aba === "ativas" ? ativas ?? [] : devolvidas;

  const listaFiltrada = listaBase.filter((e) => {
    const okTipo = filtroTipo === "todos" || e.itemTipo === filtroTipo;
    const statusCa = classificarCa(e.caValidade);
    const okCa = filtroCa === "todos" || statusCa === filtroCa;
    const b = busca.trim().toLowerCase();
    const okBusca =
      b === "" ||
      e.colaboradorNome.toLowerCase().includes(b) ||
      e.colaboradorMatricula.toLowerCase().includes(b) ||
      e.itemNome.toLowerCase().includes(b);
    return okTipo && okCa && okBusca;
  });

  const entregasDoColabMapa = useMemo(
    () => (ativas ?? []).filter((e) => e.colaboradorId === colaboradorMapaId),
    [ativas, colaboradorMapaId]
  );

  const categoriasObrigatorias = useMemo(() => {
    const set = new Set<CategoriaItem>();
    (requisitosSetor ?? []).forEach((r) => {
      const item = itens?.find((i) => i.id === r.itemId);
      if (item) set.add(item.categoria);
    });
    return set;
  }, [requisitosSetor, itens]);

  const statusPorHotspot = useMemo(() => {
    const mapa: Partial<Record<CategoriaHotspot, StatusCategoria>> = {};

    for (const cat of CATEGORIAS_EPI) {
      const doCat = entregasDoColabMapa.filter((e) => e.itemCategoria === cat);
      if (doCat.length > 0) {
        mapa[cat] = piorStatus(doCat.map((e) => classificarCa(e.caValidade)));
      } else {
        mapa[cat] = categoriasObrigatorias.has(cat) ? "ausente" : "sem_dado";
      }
    }

    const fard = entregasDoColabMapa.filter((e) =>
      CATEGORIAS_FARDAMENTO.includes(e.itemCategoria as CategoriaItem)
    );
    if (fard.length > 0) {
      mapa["fardamento"] = piorStatus(
        fard.map((e) => classificarCa(e.caValidade))
      );
    } else {
      const obrigFard = CATEGORIAS_FARDAMENTO.some((c) =>
        categoriasObrigatorias.has(c)
      );
      mapa["fardamento"] = obrigFard ? "ausente" : "sem_dado";
    }

    return mapa;
  }, [entregasDoColabMapa, categoriasObrigatorias]);

  const itensDoHotspot = hotspotSel
    ? entregasDoColabMapa.filter((e) => {
        if (hotspotSel === "fardamento") {
          return CATEGORIAS_FARDAMENTO.includes(e.itemCategoria as CategoriaItem);
        }
        return e.itemCategoria === hotspotSel;
      })
    : [];

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (error) return <p className="text-red-600">Erro: {getErrorMessage(error)}</p>;

  const totalAtivas = ativas?.length ?? 0;
  const vencidos = (ativas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencido"
  ).length;
  const vencendo = (ativas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencendo"
  ).length;

  const cards = [
    { label: "Em posse", valor: totalAtivas, icon: HardHat, cor: "text-blue-600" },
    { label: "CA vencido", valor: vencidos, icon: AlertTriangle, cor: "text-red-600" },
    { label: "CA vencendo", valor: vencendo, icon: Clock, cor: "text-yellow-600" },
    { label: "Devolvidos", valor: devolvidas.length, icon: CheckCircle2, cor: "text-green-600" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            EPIs e Fardamentos
          </h1>
          <p className="text-sm text-slate-500">
            Acompanhe itens em posse, validade de CA e devoluções.
          </p>
        </div>
        <button
          onClick={() => setMostrarMapa((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Map size={16} />
          {mostrarMapa ? "Fechar mapa" : "Ver mapa do colaborador"}
        </button>
      </div>

      {mostrarMapa && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-slate-700">
              Colaborador:
            </label>
            <select
              value={colaboradorMapaId}
              onChange={(e) => {
                setColaboradorMapaId(e.target.value);
                setHotspotSel(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="">Selecione um colaborador</option>
              {colaboradores?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} ({c.matricula})
                </option>
              ))}
            </select>
          </div>

          {!colaboradorMapaId ? (
            <p className="text-sm text-slate-400">
              Selecione um colaborador para visualizar o mapa de EPIs.
            </p>
          ) : (
            <div className="space-y-5">
              <BonecoEpi
                statusPorHotspot={statusPorHotspot}
                hotspotSelecionado={hotspotSel}
                onSelecionarHotspot={(h) =>
                  setHotspotSel((atual) => (atual === h ? null : h))
                }
                imagem={imagemPerfil}
                imagemAlt={
                  colaboradorSel
                    ? `${colaboradorSel.nome} (${colaboradorSel.matricula})`
                    : undefined
                }
              />

              {hotspotSel && (
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-800">
                    Categoria: {labelHotspot[hotspotSel]}
                  </h3>

                  {itensDoHotspot.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Nenhum item desta categoria em posse.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                      {itensDoHotspot.map((e) => {
                        const st = classificarCa(e.caValidade);
                        const bd = badgeCa[st];
                        return (
                          <li
                            key={e.id}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                          >
                            <span className="font-medium text-slate-800">
                              {e.itemNome}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${bd.classe}`}
                            >
                              {bd.label}
                              {e.caValidade
                                ? ` (${formatarData(e.caValidade)})`
                                : ""}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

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

      <div className="flex gap-2">
        <button
          onClick={() => setAba("ativas")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            aba === "ativas"
              ? "bg-blue-600 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Em posse ({totalAtivas})
        </button>
        <button
          onClick={() => setAba("devolvidas")}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            aba === "devolvidas"
              ? "bg-blue-600 text-white"
              : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Devolvidos ({devolvidas.length})
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            placeholder="Buscar por colaborador, matrícula ou item..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={filtroTipo}
          onChange={(e) =>
            setFiltroTipo(e.target.value as "todos" | "epi" | "fardamento")
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os tipos</option>
          <option value="epi">EPI</option>
          <option value="fardamento">Fardamento</option>
        </select>

        <select
          value={filtroCa}
          onChange={(e) => setFiltroCa(e.target.value as "todos" | StatusCa)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="todos">Todos os CA</option>
          <option value="em_dia">Em dia</option>
          <option value="vencendo">Vence em breve</option>
          <option value="vencido">Vencido</option>
          <option value="sem_ca">Sem CA</option>
        </select>
      </div>

      <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {listaFiltrada.map((e) => {
          const statusCa = classificarCa(e.caValidade);
          const badge = badgeCa[statusCa];
          return (
            <div
              key={e.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">
                  {e.itemNome}{" "}
                  <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-600">
                    {labelTipo[e.itemTipo] ?? e.itemTipo} ·{" "}
                    {labelCategoria[e.itemCategoria] ?? e.itemCategoria}
                  </span>
                </p>
                <p className="truncate text-xs text-slate-500">
                  <Link
                    to="/colaboradores/$id"
                    params={{ id: e.colaboradorId }}
                    className="text-blue-600 hover:underline"
                  >
                    {e.colaboradorNome}
                  </Link>{" "}
                  ({e.colaboradorMatricula}) · Qtd {e.quantidade} · Entrega{" "}
                  {formatarData(e.dataEntrega)}
                  {e.dataDevolucao &&
                    ` · Devolução ${formatarData(e.dataDevolucao)}`}
                </p>
              </div>

              {aba === "ativas" && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.classe}`}
                >
                  {badge.label}
                  {e.caValidade && statusCa !== "sem_ca"
                    ? ` (${formatarData(e.caValidade)})`
                    : ""}
                </span>
              )}
            </div>
          );
        })}

        {listaFiltrada.length === 0 && (
          <div className="px-4 py-10 text-center text-sm text-slate-400">
            Nenhuma entrega encontrada.
          </div>
        )}
      </div>
    </div>
  );
}