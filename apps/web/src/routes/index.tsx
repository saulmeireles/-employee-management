import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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

function Dashboard() {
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

  const cards = [
    { label: "Total", valor: total, cor: "border-t-blue-500" },
    { label: "Ativos", valor: ativos, cor: "border-t-green-500" },
    { label: "Afastados", valor: afastados, cor: "border-t-yellow-500" },
    { label: "Desligados", valor: desligados, cor: "border-t-red-500" },
  ];

  return (
    <div className="space-y-6">
      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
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
                <Pie
                  data={dadosStatus}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={85}
                  label
                >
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
                <Pie
                  data={dadosGenero}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={85}
                  label
                >
                  {dadosGenero.map((_, i) => (
                    <Cell key={i} fill={CORES_GENERO[i % CORES_GENERO.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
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
                <Line
                  type="monotone"
                  dataKey="admissao"
                  stroke="#16a34a"
                  strokeWidth={2}
                  name="Admissões"
                />
                <Line
                  type="monotone"
                  dataKey="demissao"
                  stroke="#dc2626"
                  strokeWidth={2}
                  name="Demissões"
                />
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