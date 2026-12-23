import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from "recharts";
import { client } from "../lib/rpc";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

const CORES_STATUS = ["#16a34a", "#eab308", "#dc2626"];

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

  if (isLoading) return <p>Carregando...</p>;

  const total = colaboradores?.length ?? 0;
  const ativos = colaboradores?.filter((c) => c.status === "ativo").length ?? 0;
  const afastados = colaboradores?.filter((c) => c.status === "afastado").length ?? 0;
  const desligados = colaboradores?.filter((c) => c.status === "desligado").length ?? 0;

  // Gráfico 1: pizza por status
  const dadosStatus = [
    { name: "Ativos", value: ativos },
    { name: "Afastados", value: afastados },
    { name: "Desligados", value: desligados },
  ].filter((d) => d.value > 0);

  // Gráfico 2: barras por setor
  const dadosSetor = (setores ?? []).map((s) => ({
    nome: s.nome,
    total: colaboradores?.filter((c) => c.setorId === s.id).length ?? 0,
  })).filter((d) => d.total > 0);

  // Gráfico 3: linha de movimentações por mês (últimos 12 meses)
  const dadosMes = (() => {
    const map = new Map<string, { admissao: number; demissao: number }>();
    (movimentacoes ?? []).forEach((m) => {
      const mes = m.data.slice(0, 7); // "YYYY-MM"
      const atual = map.get(mes) ?? { admissao: 0, demissao: 0 };
      if (m.tipo === "admissao") atual.admissao++;
      if (m.tipo === "demissao") atual.demissao++;
      map.set(mes, atual);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([mes, v]) => ({ mes, ...v }));
  })();

  return (
    <div>
      <h1>Dashboard</h1>

      <div className="cards">
        <div className="card">
          <span className="card-numero">{total}</span>
          <span className="card-label">Total</span>
        </div>
        <div className="card card-ativo">
          <span className="card-numero">{ativos}</span>
          <span className="card-label">Ativos</span>
        </div>
        <div className="card card-afastado">
          <span className="card-numero">{afastados}</span>
          <span className="card-label">Afastados</span>
        </div>
        <div className="card card-desligado">
          <span className="card-numero">{desligados}</span>
          <span className="card-label">Desligados</span>
        </div>
      </div>

      <div className="graficos">
        <div className="grafico-card">
          <h2>Distribuição por status</h2>
          {dadosStatus.length === 0 ? (
            <p className="sem-dados">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={dadosStatus} dataKey="value" nameKey="name" outerRadius={90} label>
                  {dadosStatus.map((_, i) => (
                    <Cell key={i} fill={CORES_STATUS[i % CORES_STATUS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grafico-card">
          <h2>Colaboradores por setor</h2>
          {dadosSetor.length === 0 ? (
            <p className="sem-dados">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={dadosSetor}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nome" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grafico-card grafico-largo">
          <h2>Admissões e demissões por mês</h2>
          {dadosMes.length === 0 ? (
            <p className="sem-dados">Sem dados</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={dadosMes}>
                <CartesianGrid strokeDasharray="3 3" />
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

      <div style={{ textAlign: "center", marginTop: "2rem" }}>
        <Link to="/colaboradores" className="btn-link">
          Ver todos os colaboradores
        </Link>
      </div>
    </div>
  );
}