import { createFileRoute } from "@tanstack/react-router";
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
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  HardHat,
  Palmtree,
  Users,
  TrendingDown,
  ShieldAlert,
  CalendarClock,
} from "lucide-react";
import { authClient } from "../lib/auth-client";
import { client } from "../lib/rpc";
import { AlertaPendencia } from "../components/AlertaPendencia";
import { ResumoCard } from "../components/ResumoCard";

export const Route = createFileRoute("/dashboard")({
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

function ymDe(iso: string) {
  return iso.slice(0, 7);
}

function ultimosMeses(qtd: number): string[] {
  const arr: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = qtd - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const y = x.getFullYear();
    const m = String(x.getMonth() + 1).padStart(2, "0");
    arr.push(`${y}-${m}`);
  }
  return arr;
}

function Dashboard() {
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

  const { data: feriasTodas } = useQuery({
    queryKey: ["feriasTodas"],
    queryFn: () => client.ferias.listarTodas(),
  });

  const { data: feriasVencendo } = useQuery({
    queryKey: ["feriasVencendo"],
    queryFn: () => client.ferias.listarVencendo({ dias: 60 }),
  });

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;

  const colabs = colaboradores ?? [];
  const movs = movimentacoes ?? [];
  const ativosList = colabs.filter((c) => c.status === "ativo");
  const ativos = ativosList.length;
  const afastados = colabs.filter((c) => c.status === "afastado").length;
  const desligados = colabs.filter((c) => c.status === "desligado").length;

  const caVencidos = (entregasAtivas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencido"
  ).length;
  const caVencendo = (entregasAtivas ?? []).filter(
    (e) => classificarCa(e.caValidade) === "vencendo"
  ).length;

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

  const feriasVencendoQtd = feriasVencendo?.length ?? 0;

  const idsComAsoAdmissional = new Set(
    (asos ?? [])
      .filter((a) => a.tipo === "admissional")
      .map((a) => a.colaboradorId)
  );
  const ativosSemAsoAdmissional = ativosList.filter(
    (c) => !idsComAsoAdmissional.has(c.id)
  ).length;

  // Turnover
  const meses12 = ultimosMeses(12);

  const ativosNoFimDoMes = (ym: string) =>
    colabs.filter((c) => {
      if (ymDe(c.dataAdmissao) > ym) return false;
      if (
        c.status === "desligado" &&
        c.dataDesligamento &&
        ymDe(c.dataDesligamento) <= ym
      ) {
        return false;
      }
      return true;
    }).length;

  const desligamentosNoMes = (ym: string) =>
    movs.filter((m) => m.tipo === "demissao" && ymDe(m.data) === ym).length;

  const serieTurnover = meses12.map((ym) => {
    const ativosFim = ativosNoFimDoMes(ym);
    const dem = desligamentosNoMes(ym);
    const pct = ativosFim > 0 ? (dem / ativosFim) * 100 : 0;
    return {
      mes: `${ym.slice(5, 7)}/${ym.slice(2, 4)}`,
      turnover: Number(pct.toFixed(1)),
      demissoes: dem,
      ativos: ativosFim,
    };
  });

  const totalDesligamentos12m = meses12.reduce(
    (acc, ym) => acc + desligamentosNoMes(ym),
    0
  );
  const somaAtivos12m = meses12.reduce(
    (acc, ym) => acc + ativosNoFimDoMes(ym),
    0
  );
  const efetivoMedio = somaAtivos12m / meses12.length;
  const turnover12m =
    efetivoMedio > 0 ? (totalDesligamentos12m / efetivoMedio) * 100 : 0;
  const turnoverMesAtual =
    serieTurnover[serieTurnover.length - 1]?.turnover ?? 0;

  const dadosStatus = [
    { name: "Ativos", value: ativos },
    { name: "Afastados", value: afastados },
    { name: "Desligados", value: desligados },
  ].filter((d) => d.value > 0);

  const dadosGenero = ["feminino", "masculino", "outro"]
    .map((g) => ({
      name: LABEL_GENERO[g],
      value: colabs.filter((c) => c.genero === g).length,
    }))
    .filter((d) => d.value > 0);

  const dadosSetor = (setores ?? [])
    .map((s) => ({
      nome: s.nome,
      total: colabs.filter((c) => c.setorId === s.id).length,
    }))
    .filter((d) => d.total > 0);

  const dadosMes = (() => {
    const map = new Map<string, { admissao: number; demissao: number }>();
    movs.forEach((m) => {
      const mes = ymDe(m.data);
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

  const feriasAprovadas = (feriasTodas ?? []).filter(
    (f) => f.status === "aprovada"
  ).length;
  const feriasProgramadas = (feriasTodas ?? []).filter(
    (f) => f.status === "programada"
  ).length;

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

  const nenhumAlerta =
    caVencidos +
      caVencendo +
      asosVencidos +
      asosVencendo +
      treinamentosVencidos +
      treinamentosVencendo +
      feriasVencendoQtd +
      ativosSemAsoAdmissional ===
    0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Olá, {nomeUsuario} 👋
        </h1>
        <p className="text-sm text-slate-500 capitalize">
          {dataHoje}
          {papelUsuario ? ` · ${labelPapel[papelUsuario] ?? papelUsuario}` : ""}
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Precisa da sua atenção
        </h2>
        {nenhumAlerta ? (
          <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            <CheckCircle2 size={18} />
            Nenhuma pendência crítica.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2">
            <AlertaPendencia
              icone={ShieldAlert}
              texto="EPIs com CA vencido"
              contagem={caVencidos}
              para="/epis"
              severidade="critico"
            />
            <AlertaPendencia
              icone={Clock}
              texto="EPIs com CA vencendo em 30 dias"
              contagem={caVencendo}
              para="/epis"
              severidade="atencao"
            />
            <AlertaPendencia
              icone={FileText}
              texto="ASOs vencidos"
              contagem={asosVencidos}
              para="/documentos"
              severidade="critico"
            />
            <AlertaPendencia
              icone={Clock}
              texto="ASOs vencendo em 30 dias"
              contagem={asosVencendo}
              para="/documentos"
              severidade="atencao"
            />
            <AlertaPendencia
              icone={GraduationCap}
              texto="Treinamentos vencidos"
              contagem={treinamentosVencidos}
              para="/treinamentos"
              severidade="critico"
            />
            <AlertaPendencia
              icone={Clock}
              texto="Treinamentos vencendo em 30 dias"
              contagem={treinamentosVencendo}
              para="/treinamentos"
              severidade="atencao"
            />
            <AlertaPendencia
              icone={CalendarClock}
              texto="Férias com período concessivo vencendo/vencido"
              contagem={feriasVencendoQtd}
              para="/ferias"
              severidade="atencao"
            />
            <AlertaPendencia
              icone={AlertTriangle}
              texto="Colaboradores ativos sem ASO admissional"
              contagem={ativosSemAsoAdmissional}
              para="/colaboradores"
              severidade="atencao"
            />
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Resumo
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ResumoCard
            titulo="Colaboradores ativos"
            valor={ativos}
            subtitulo={`${afastados} afastados · ${desligados} desligados`}
            corBorda="border-t-green-500"
            icone={Users}
          />
          <ResumoCard
            titulo="Turnover (12 meses)"
            valor={`${turnover12m.toFixed(1)}%`}
            subtitulo={`Mensal atual: ${turnoverMesAtual.toFixed(1)}%`}
            corBorda="border-t-amber-500"
            icone={TrendingDown}
          />
          <ResumoCard
            titulo="EPIs em posse"
            valor={entregasAtivas?.length ?? 0}
            subtitulo={`${caVencidos} com CA vencido`}
            corBorda="border-t-sky-500"
            icone={HardHat}
          />
          <ResumoCard
            titulo="Férias a gozar"
            valor={feriasAprovadas + feriasProgramadas}
            subtitulo={`${feriasVencendoQtd} com concessivo vencendo`}
            corBorda="border-t-blue-500"
            icone={Palmtree}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Análises
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Turnover mensal (últimos 12 meses)
            </h3>
            {serieTurnover.every((d) => d.demissoes === 0) ? (
              <p className="py-16 text-center text-sm text-slate-400">
                Sem demissões nos últimos 12 meses
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={serieTurnover}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
                  <YAxis
                    allowDecimals
                    tick={{ fontSize: 12 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip formatter={(v) => `${v ?? 0}%`} />
                  <Line
                    type="monotone"
                    dataKey="turnover"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    name="Turnover"
                    dot={{ r: 3 }}
                  />
                </LineChart>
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
              <ResponsiveContainer width="100%" height={240}>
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
        </div>
      </section>
    </div>
  );
}