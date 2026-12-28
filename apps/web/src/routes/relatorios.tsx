import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, Users, HardHat } from "lucide-react";
import { client } from "../lib/rpc";
import { baixarCsv } from "../lib/csv";
import { formatarData } from "../lib/format";

export const Route = createFileRoute("/relatorios")({
  component: RelatoriosPage,
});

function RelatoriosPage() {
  const { data: colaboradores } = useQuery({
    queryKey: ["colaboradores"],
    queryFn: () => client.colaborador.listar(),
  });

  const { data: entregas } = useQuery({
    queryKey: ["entregasTodas"],
    queryFn: () => client.entrega.listarTodas(),
  });

  const { data: cargos } = useQuery({
    queryKey: ["cargos"],
    queryFn: () => client.cargo.listar(),
  });
  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });
  const { data: unidades } = useQuery({
    queryKey: ["unidades"],
    queryFn: () => client.unidade.listar(),
  });

  const nomeCargo = (id: string) => cargos?.find((c) => c.id === id)?.nome ?? "";
  const nomeSetor = (id: string) => setores?.find((s) => s.id === id)?.nome ?? "";
  const nomeUnidade = (id: string) =>
    unidades?.find((u) => u.id === id)?.nome ?? "";

  const exportarColaboradores = () => {
    const linhas: string[][] = [
      [
        "Matrícula",
        "Nome",
        "Data de nascimento",
        "Gênero",
        "Cidade",
        "UF",
        "Cargo",
        "Setor",
        "Unidade",
        "Data de admissão",
        "Data de desligamento",
        "Status",
      ],
      ...(colaboradores ?? []).map((c) => [
        c.matricula,
        c.nome,
        formatarData(c.dataNascimento),
        c.genero,
        c.local,
        c.origem,
        nomeCargo(c.cargoId),
        nomeSetor(c.setorId),
        nomeUnidade(c.unidadeId),
        formatarData(c.dataAdmissao),
        formatarData(c.dataDesligamento),
        c.status,
      ]),
    ];
    baixarCsv("colaboradores.csv", linhas);
  };

  const exportarEntregas = () => {
    const linhas: string[][] = [
      [
        "Colaborador",
        "Matrícula",
        "Item",
        "Tipo",
        "Categoria",
        "Quantidade",
        "CA",
        "Validade do CA",
        "Data de entrega",
        "Validade do item/troca",
        "Data de devolução",
        "Motivo da devolução",
      ],
      ...(entregas ?? []).map((e) => [
        e.colaboradorNome,
        e.colaboradorMatricula,
        e.itemNome,
        e.itemTipo,
        e.itemCategoria,
        String(e.quantidade),
        e.ca ?? "",
        formatarData(e.caValidade),
        formatarData(e.dataEntrega),
        formatarData(e.dataValidade),
        formatarData(e.dataDevolucao),
        e.motivoDevolucao ?? "",
      ]),
    ];
    baixarCsv("entregas-epi-fardamento.csv", linhas);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Relatórios</h1>
        <p className="text-sm text-slate-500">
          Exporte os dados em CSV (compatível com Excel).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Users size={20} className="text-blue-600" />
            <h2 className="text-base font-semibold text-slate-800">
              Colaboradores
            </h2>
          </div>
          <p className="mb-4 text-sm text-slate-500">
            Lista completa de colaboradores com cargo, setor, unidade, datas e
            status.
          </p>
          <button
            onClick={exportarColaboradores}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Download size={16} />
            Exportar CSV ({colaboradores?.length ?? 0})
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <HardHat size={20} className="text-sky-600" />
            <h2 className="text-base font-semibold text-slate-800">
              Entregas de EPI e fardamento
            </h2>
          </div>
          <p className="mb-4 text-sm text-slate-500">
            Histórico completo de entregas e devoluções, com CA, validades e
            quantidades.
          </p>
          <button
            onClick={exportarEntregas}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            <Download size={16} />
            Exportar CSV ({entregas?.length ?? 0})
          </button>
        </div>
      </div>
    </div>
  );
}