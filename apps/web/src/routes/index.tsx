import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  HardHat,
  FileText,
  GraduationCap,
  Megaphone,
  Palmtree,
  BarChart3,
  Settings,
  LayoutDashboard,
} from "lucide-react";
import { authClient } from "../lib/auth-client";
import { client } from "../lib/rpc";
import { ModuloCard } from "../components/ModuloCard";

export const Route = createFileRoute("/")({
  component: Inicio,
});

function Inicio() {
  const { data: session } = authClient.useSession();

  const { data: colaboradores } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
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

  const nomeUsuario = session?.user?.name ?? "Usuário";
  const dataHoje = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Boas-vindas */}
      <div>
        <p className="text-sm text-slate-500 capitalize">{dataHoje}</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Boa tarde, {nomeUsuario} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          8 módulos disponíveis para você — os mesmos atalhos do menu lateral.
        </p>
      </div>

      {/* Grupo: Visão geral */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Visão geral
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ModuloCard
            titulo="Dashboard"
            icone={LayoutDashboard}
            para="/dashboard"
            atalhos={[
              { label: "Atenção, resumo e análises", para: "/dashboard" },
            ]}
          />
          <ModuloCard
            titulo="Relatórios"
            icone={BarChart3}
            para="/relatorios"
            atalhos={[{ label: "Exportações CSV", para: "/relatorios" }]}
          />
        </div>
      </section>

      {/* Grupo: Pessoas e conformidade */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Pessoas e conformidade
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ModuloCard
            titulo="Colaboradores"
            icone={Users}
            contagem={colaboradores?.length ?? 0}
            unidade="colaboradores"
            para="/colaboradores"
            atalhos={[
              { label: "Lista de colaboradores", para: "/colaboradores" },
            ]}
          />
          <ModuloCard
            titulo="EPIs e Fardamentos"
            icone={HardHat}
            contagem={entregasAtivas?.length ?? 0}
            unidade="entregas ativas"
            para="/epis"
            atalhos={[
              { label: "Entregas", para: "/epis" },
              { label: "Mapa de EPIs", para: "/epis" },
            ]}
          />
          <ModuloCard
            titulo="Documentos / ASO"
            icone={FileText}
            contagem={asos?.length ?? 0}
            unidade="registros"
            para="/documentos"
            atalhos={[{ label: "Lista de ASOs", para: "/documentos" }]}
          />
          <ModuloCard
            titulo="Treinamentos"
            icone={GraduationCap}
            contagem={treinamentosTodos?.length ?? 0}
            unidade="registros"
            para="/treinamentos"
            atalhos={[{ label: "Lista de treinamentos", para: "/treinamentos" }]}
          />
          <ModuloCard
            titulo="Advertências / Orientações"
            icone={Megaphone}
            contagem={advertenciasTodas?.length ?? 0}
            unidade="registros"
            para="/advertencias"
            atalhos={[
              { label: "Lista de advertências", para: "/advertencias" },
            ]}
          />
          <ModuloCard
            titulo="Férias"
            icone={Palmtree}
            contagem={feriasTodas?.length ?? 0}
            unidade="períodos"
            para="/ferias"
            atalhos={[{ label: "Lista de férias", para: "/ferias" }]}
          />
        </div>
      </section>

      {/* Grupo: Sistema */}
      <section>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Sistema
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ModuloCard
            titulo="Configurações"
            icone={Settings}
            para="/configuracoes"
            atalhos={[
              { label: "Cargos, setores e unidades", para: "/configuracoes" },
              { label: "Itens e obrigatórios", para: "/configuracoes" },
            ]}
          />
        </div>
      </section>
    </div>
  );
}