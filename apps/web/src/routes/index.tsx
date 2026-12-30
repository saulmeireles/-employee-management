import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { authClient } from "../lib/auth-client";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { client } from "../lib/rpc";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

const CORES_STATUS = ["#16a34a", "#eab308", "#dc2626"];
const CORES_GENERO = ["#ec4899", "#3b82f6", "#8b5cf6"];

const LABEL_GENERO: Record<string, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  outro: "Outro",
};

const LABEL_CATEGORIA: Record<string, string> = {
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

function classificarCa(
  caValidade: string | null
): "sem_ca" | "em_dia" | "vencendo" | "vencido" {
  if (!caValidade) return "sem_ca";
  const hoje = new Date().toISOString().slice(0, 10);
  const limite = new Date();
  limite.setDate(limite.getDate() + 30);
  const limiteISO = limite.toISOString().slice(0, 10);
  if (caValidade < hoje) return "vencido";
  if (caValidade <= limiteISO) return "vencendo";
  return "em_dia";
}

function Dashboard() {
  // ✅ Todos os hooks no topo — inclusive o useSession — antes de qualquer return condicional.
  const { data: session } = authClient.useSession();

  const { data: colaboradores, isLoading } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const { data: movimentacoes } = useQuery({
    queryKey: ["movimentacoes"],
    queryFn: () => client.movimentacao.listarTodas(),
  });

  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });

  const { data: entregasAtivas } = useQuery({
    queryKey: ["entregasAtivas"],
    queryFn: () => client.entrega.listarAtivas(),
  });

  const { data: asos } = useQuery({
    queryKey: ["asosTodos"],
    queryFn: () => client.aso.listarTodos(),
  });

  const { data: treinamentosTodos } = useQuery({
    queryKey: ["colaboradorTreinamentosTodos"],
    queryFn: () => client.colaboradorTreinamento.listarTodos(),
  });

  const { data: advertenciasTodas } = useQuery({
    queryKey: ["advertenciasTodas"],
    queryFn: () => client.advertencia.listarTodas(),
  });

  const { data: feriasTodas } = useQuery({
    queryKey: ["feriasTodas"],
    queryFn: () => client.ferias.listarTodas(),
  });

  const { data: feriasVencendo } = useQuery({
    queryKey: ["feriasVencendo"],
    queryFn: () => client.ferias.listarVencendo({ dias: 60 }),
  });

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;

  const total = colaboradores?.length ?? 0;
  const ativos = colaboradores?.filter((c) => c.status === "ativo").length ?? 0;
  const afastados =
    colaboradores?.filter((c) => c.status === "afastado").length ?? 0;
  const desligados =
    colaboradores?.filter((c) => c.status === "desligado").length ?? 0;

  const dadosStatus = [
    { name: "Ativos", value: ativos },
    { name: "Afastados", value: afastados },
    { name: "Desligados", value: desligados },
  ].filter((d) => d.value > 0);

  const dadosGenero = ["feminino", "masculino", "outro"]
    .map((g) => ({
      name: LABEL_GENERO[g],
      value: colaboradores?.filter((c) => c.genero === g).length ?? 0,
    }))
    .filter((d) => d.value > 0);

  const dadosSetor = (setores ?? [])
    .map((s) => ({
      nome: s.nome,
      total: colaboradores?.filter((c) => c.setorId === s.id).length ?? 0,
    }))
    .filter((d) => d.total > 0);

  const dadosMes = (() => {
    const map = new Map<string, { admissao: number; demissao: number }>();
    (movimentacoes ?? []).forEach((m) => {
      const mes = m.data.slice(0, 7);
      const atual = map.get(mes) ?? { admissao: 0, demissao: 0 };
      if (m.tipo === "admissao") atual.admissao++;
      if (m.tipo === "demissao") atual.demissao++;
      map.set(mes, atual);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([mes, v]) => ({
        mes: `${mes.slice(5, 7)}/${mes.slice(2, 4)}`,
        ...v,
      }));
  })();

  const totalEntregasAtivas = entregasAtivas?.length ?? 0;
  const caVencidos = (entregasAtivas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencido"
  ).length;
  const caVencendo = (entregasAtivas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencendo"
  ).length;

  const dadosCategoria = (() => {
    const map = new Map<string, number>();
    (entregasAtivas ?? []).forEach((e) => {
      map.set(e.itemCategoria, (map.get(e.itemCategoria) ?? 0) + e.quantidade);
    });
    return Array.from(map.entries()).map(([cat, total]) => ({
      nome: LABEL_CATEGORIA[cat] ?? cat,
      total,
    }));
  })();

  const hoje = new Date().toISOString().slice(0, 10);
  const limite30 = new Date();
  limite30.setDate(limite30.getDate() + 30);
  const limite30ISO = limite30.toISOString().slice(0, 10);

  const asosVencidos = (asos ?? []).filter(
    (a) => a.dataValidade && a.dataValidade < hoje
  ).length;
  const asosVencendo = (asos ?? []).filter(
    (a) =>
      a.dataValidade &&
      a.dataValidade >= hoje &&
      a.dataValidade <= limite30ISO
  ).length;

  const treinamentosVencidos = (treinamentosTodos ?? []).filter(
    (t) => t.dataValidade && t.dataValidade < hoje
  ).length;
  const treinamentosVencendo = (treinamentosTodos ?? []).filter(
    (t) =>
      t.dataValidade &&
      t.dataValidade >= hoje &&
      t.dataValidade <= limite30ISO
  ).length;

  const totalAdvertencias = (advertenciasTodas ?? []).length;
  const qtdAdvertencias = (advertenciasTodas ?? []).filter(
    (a) => a.tipo === "advertencia"
  ).length;
  const qtdOrientacoes = (advertenciasTodas ?? []).filter(
    (a) => a.tipo === "orientacao"
  ).length;

  const feriasProgramadas =
    (feriasTodas ?? []).filter((f) => f.status === "programada").length;
  const feriasAprovadas =
    (feriasTodas ?? []).filter((f) => f.status === "aprovada").length;
  const feriasGozadas =
    (feriasTodas ?? []).filter((f) => f.status === "gozada").length;
  const feriasCanceladas =
    (feriasTodas ?? []).filter((f) => f.status === "cancelada").length;

  const cardsColaborador = [
    { label: "Total", valor: total, cor: "border-t-blue-500" },
    { label: "Ativos", valor: ativos, cor: "border-t-green-500" },
    { label: "Afastados", valor: afastados, cor: "border-t-yellow-500" },
    { label: "Desligados", valor: desligados, cor: "border-t-red-500" },
  ];

  const cardsEpi = [
    { label: "EPIs em posse", valor: totalEntregasAtivas, cor: "border-t-sky-500" },
    { label: "CA vencidos", valor: caVencidos, cor: "border-t-red-500" },
    { label: "CA vencendo (30d)", valor: caVencendo, cor: "border-t-yellow-500" },
  ];

  const cardsAso = [
    { label: "ASOs registrados", valor: asos?.length ?? 0, cor: "border-t-blue-500" },
    { label: "ASOs vencidos", valor: asosVencidos, cor: "border-t-red-500" },
    { label: "ASOs vencendo (30d)", valor: asosVencendo, cor: "border-t-yellow-500" },
  ];

  const cardsTreinamento = [
    {
      label: "Treinamentos registrados",
      valor: treinamentosTodos?.length ?? 0,
      cor: "border-t-blue-500",
    },
    { label: "Vencidos", valor: treinamentosVencidos, cor: "border-t-red-500" },
    { label: "Vencendo (30d)", valor: treinamentosVencendo, cor: "border-t-yellow-500" },
  ];

  const cardsAdvertencia = [
    { label: "Total", valor: totalAdvertencias, cor: "border-t-blue-500" },
    { label: "Advertências", valor: qtdAdvertencias, cor: "border-t-red-500" },
    { label: "Orientações", valor: qtdOrientacoes, cor: "border-t-sky-500" },
  ];

  const cardsFerias = [
    { label: "Programadas", valor: feriasProgramadas, cor: "border-t-slate-400" },
    { label: "Aprovadas", valor: feriasAprovadas, cor: "border-t-blue-500" },
    { label: "Gozadas", valor: feriasGozadas, cor: "border-t-green-500" },
    { label: "Canceladas", valor: feriasCanceladas, cor: "border-t-red-500" },
  ];

  const nomeUsuario = session?.user?.name ?? "Usuário";
  const papelUsuario = (session?.user as { role?: string } | undefined)?.role;
  const labelPapel: Record<string, string> = {
    admin: "Administrador",
    rh: "RH",
    consulta: "Consulta",
  };
  const dataHoje = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Olá, {nomeUsuario} 👋
          </h1>
          <p className="text-sm text-slate-500 capitalize">
            {dataHoje}
            {papelUsuario ? ` · ${labelPapel[papelUsuario] ?? papelUsuario}` : ""}
          </p>
        </div>
      </div>

      {/* Alertas */}
      {caVencidos > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle size={18} />
          <span>
            {caVencidos} item(ns) com CA vencido.{" "}
            <Link to="/epis" className="font-semibold underline">
              Ver detalhes
            </Link>
          </span>
        </div>
      )}
      {asosVencidos > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle size={18} />
          <span>
            {asosVencidos} ASO(s) vencido(s).{" "}
            <Link to="/documentos" className="font-semibold underline">
              Ver detalhes
            </Link>
          </span>
        </div>
      )}
      {treinamentosVencidos > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle size={18} />
          <span>
            {treinamentosVencidos} treinamento(s) vencido(s).{" "}
            <Link to="/treinamentos" className="font-semibold underline">
              Ver detalhes
            </Link>
          </span>
        </div>
      )}
      {(feriasVencendo?.length ?? 0) > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle size={18} />
          <span>
            {feriasVencendo!.length} colaborador(es) com período concessivo
            vencendo/vencido.{" "}
            <Link to="/ferias" className="font-semibold underline">
              Ver detalhes
            </Link>
          </span>
        </div>
      )}

      {/* Cards de colaboradores */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Colaboradores
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cardsColaborador.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cards de EPI */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          EPIs e Fardamentos
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {cardsEpi.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cards de ASO */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Documentos / ASO
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {cardsAso.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cards de Treinamentos */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Treinamentos / Certificações
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {cardsTreinamento.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cards de Advertências */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Advertências / Orientações
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {cardsAdvertencia.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Cards de Férias */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Férias
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cardsFerias.map((c) => (
            <div
              key={c.label}
              className={`rounded-xl border border-slate-200 border-t-4 ${c.cor} bg-white p-5 shadow-sm`}
            >
              <p className="text-3xl font-bold text-slate-900">{c.valor}</p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                {c.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">
            Distribuição por status
          </h3>
          {dadosStatus.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={dadosStatus} dataKey="value" nameKey="name" outerRadius={85} label>
                  {dadosStatus.map((_, i) => (
                    <Cell key={i} fill={CORES_STATUS[i % CORES_STATUS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">
            Distribuição por gênero
          </h3>
          {dadosGenero.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={dadosGenero} dataKey="value" nameKey="name" outerRadius={85} label>
                  {dadosGenero.map((_, i) => (
                    <Cell key={i} fill={CORES_GENERO[i % CORES_GENERO.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">
            Itens em posse por categoria
          </h3>
          {dadosCategoria.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dadosCategoria}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nome" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">
            Colaboradores por setor
          </h3>
          {dadosSetor.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dadosSetor}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="nome" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-4 text-sm font-semibold text-slate-700">
            Admissões e demissões por mês
          </h3>
          {dadosMes.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={dadosMes}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="admissao" stroke="#16a34a" strokeWidth={2} name="Admissões" />
                <Line type="monotone" dataKey="demissao" stroke="#dc2626" strokeWidth={2} name="Demissões" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="text-center">
        <Link
          to="/colaboradores"
          className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Ver todos os colaboradores
        </Link>
      </div>
    </div>
  );
}