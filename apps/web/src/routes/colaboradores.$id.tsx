import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UploadFoto } from "../components/UploadFoto";
import {
  ArrowLeft,
  User,
  Calendar,
  Building2,
  Briefcase,
  Pencil,
  PackagePlus,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  FilePlus,
  FileText,
  Trash2,
  GraduationCap,
  Megaphone,
  Zap,
  HardHat,
  Clock,
  Palmtree,
} from "lucide-react";
import {
  colaboradorUpdateSchema,
  type ColaboradorUpdateInput,
  type StatusColaborador,
  type TipoMovimentacao,
  type CategoriaItem,
  type TipoAso,
  type ResultadoAso,
  type TipoAdvertencia,
  type StatusFerias,
} from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";
import { formatarData } from "../lib/format";

export const Route = createFileRoute("/colaboradores/$id")({
  component: DetalheColaborador,
});

type AcaoAberta =
  | null
  | "afastar"
  | "retornar"
  | "mudarCargo"
  | "transferir"
  | "demitir";

const badgeStatus: Record<StatusColaborador, string> = {
  ativo: "bg-green-100 text-green-700",
  afastado: "bg-yellow-100 text-yellow-700",
  desligado: "bg-red-100 text-red-700",
};

const labelGenero: Record<string, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  outro: "Outro",
};

const labelTipoItem: Record<string, string> = {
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

const labelMovimentacao: Record<TipoMovimentacao, string> = {
  admissao: "Admissão",
  afastamento: "Afastamento",
  retorno: "Retorno",
  mudanca_cargo: "Mudança de cargo",
  transferencia: "Transferência",
  demissao: "Demissão",
  entrega_item: "Entrega de item",
  devolucao_item: "Devolução de item",
  aso_registrado: "ASO registrado",
  aso_atualizado: "ASO atualizado",
  treinamento_registrado: "Treinamento registrado",
  treinamento_atualizado: "Treinamento atualizado",
  advertencia_registrada: "Advertência registrada",
  advertencia_atualizada: "Advertência atualizada",
  ferias_programada: "Férias programadas",
  ferias_aprovada: "Férias aprovadas",
  ferias_gozada: "Férias gozadas",
  ferias_cancelada: "Férias canceladas",
};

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

const badgeResultadoAso: Record<ResultadoAso, string> = {
  apto: "bg-green-100 text-green-700",
  inapto: "bg-red-100 text-red-700",
  apto_com_restricao: "bg-yellow-100 text-yellow-700",
};

const labelTipoAdvertencia: Record<TipoAdvertencia, string> = {
  advertencia: "Advertência",
  orientacao: "Orientação",
};

const badgeTipoAdvertencia: Record<TipoAdvertencia, string> = {
  advertencia: "bg-red-100 text-red-700",
  orientacao: "bg-blue-100 text-blue-700",
};

const labelStatusFerias: Record<StatusFerias, string> = {
  programada: "Programada",
  aprovada: "Aprovada",
  gozada: "Gozada",
  cancelada: "Cancelada",
};

const badgeStatusFerias: Record<StatusFerias, string> = {
  programada: "bg-slate-100 text-slate-700",
  aprovada: "bg-blue-100 text-blue-700",
  gozada: "bg-green-100 text-green-700",
  cancelada: "bg-red-100 text-red-700",
};

function DetalheColaborador() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const [acao, setAcao] = useState<AcaoAberta>(null);
  const [editando, setEditando] = useState(false);
  const [entregando, setEntregando] = useState(false);
  const [devolvendoId, setDevolvendoId] = useState<string | null>(null);
  const [registrandoAso, setRegistrandoAso] = useState(false);
  const [editandoAsoId, setEditandoAsoId] = useState<string | null>(null);
  const [registrandoTreinamento, setRegistrandoTreinamento] = useState(false);
  const [editandoTreinamentoId, setEditandoTreinamentoId] = useState<
    string | null
  >(null);
  const [registrandoAdvertencia, setRegistrandoAdvertencia] = useState(false);
  const [editandoAdvertenciaId, setEditandoAdvertenciaId] = useState<
    string | null
  >(null);
  const [registrandoFerias, setRegistrandoFerias] = useState(false);
  const [editandoFeriasId, setEditandoFeriasId] = useState<string | null>(null);

  const {
    data: colaborador,
    isLoading,
    error: colaboradorError,
  } = useQuery({
    queryKey: ["colaborador", id],
    queryFn: () => client.colaborador.obter({ id }),
  });

  const { data: movimentacoes, error: movimentacoesError } = useQuery({
    queryKey: ["movimentacoes", id],
    queryFn: () =>
      client.movimentacao.listarPorColaborador({ colaboradorId: id }),
  });

  const { data: entregas, error: entregasError } = useQuery({
    queryKey: ["entregas", id],
    queryFn: () => client.entrega.listarPorColaborador({ colaboradorId: id }),
  });

  const { data: asos, error: asosError } = useQuery({
    queryKey: ["asos", id],
    queryFn: () => client.aso.listarPorColaborador({ colaboradorId: id }),
  });

  const { data: treinamentosDoColab, error: treinamentosError } = useQuery({
    queryKey: ["colaboradorTreinamentos", id],
    queryFn: () =>
      client.colaboradorTreinamento.listarPorColaborador({
        colaboradorId: id,
      }),
  });

  const { data: advertenciasDoColab, error: advertenciasError } = useQuery({
    queryKey: ["advertencias", id],
    queryFn: () => client.advertencia.listarPorColaborador({ colaboradorId: id }),
  });

  const { data: feriasDoColab, error: feriasError } = useQuery({
    queryKey: ["ferias", id],
    queryFn: () => client.ferias.listarPorColaborador({ colaboradorId: id }),
  });

  const { data: catalogoTreinamentos } = useQuery({
    queryKey: ["treinamentos"],
    queryFn: () => client.treinamento.listar(),
  });

  const { data: itens } = useQuery({
    queryKey: ["itens"],
    queryFn: () => client.item.listar(),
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

  const { data: requisitosSetor } = useQuery({
    queryKey: ["requisitos", colaborador?.setorId],
    queryFn: () =>
      client.requisito.listarPorSetor({ setorId: colaborador!.setorId }),
    enabled: !!colaborador,
  });

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["colaborador", id] });
    queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    queryClient.invalidateQueries({ queryKey: ["movimentacoes", id] });
    queryClient.invalidateQueries({ queryKey: ["entregas", id] });
    queryClient.invalidateQueries({ queryKey: ["asos", id] });
    queryClient.invalidateQueries({ queryKey: ["colaboradorTreinamentos", id] });
    queryClient.invalidateQueries({ queryKey: ["advertencias", id] });
    queryClient.invalidateQueries({ queryKey: ["ferias", id] });
  };

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (colaboradorError) {
    return (
      <p className="text-red-600">
        Erro ao carregar colaborador: {getErrorMessage(colaboradorError)}
      </p>
    );
  }
  if (!colaborador)
    return <p className="text-slate-500">Colaborador não encontrado.</p>;

  const nomeCargo = (cid: string) =>
    cargos?.find((c) => c.id === cid)?.nome ?? "—";
  const nomeSetor = (sid: string) =>
    setores?.find((s) => s.id === sid)?.nome ?? "—";
  const nomeUnidade = (uid: string) =>
    unidades?.find((u) => u.id === uid)?.nome ?? "—";

  const entregasAtivas = entregas?.filter((e) => !e.dataDevolucao) ?? [];
  const entregasDevolvidas = entregas?.filter((e) => e.dataDevolucao) ?? [];

  const itensObrigatorios = (requisitosSetor ?? [])
    .map((r) => itens?.find((i) => i.id === r.itemId))
    .filter((i): i is NonNullable<typeof i> => !!i && i.ativo === 1);

  const idsEmPosse = new Set(entregasAtivas.map((e) => e.itemId));
  const obrigatoriosPendentes = itensObrigatorios.filter(
    (i) => !idsEmPosse.has(i.id)
  );

  const asosDoColab = asos ?? [];
  const temAsoAdmissional = asosDoColab.some((a) => a.tipo === "admissional");
  const temAsoDemissional = asosDoColab.some((a) => a.tipo === "demissional");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link
          to="/colaboradores"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft size={16} />
          Voltar
        </Link>
      </div>

      {/* Card de dados */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-2xl font-bold text-blue-700">
            {colaborador.fotoUrl ? (
              <img
                src={colaborador.fotoUrl}
                alt={colaborador.nome}
                className="h-full w-full object-cover"
              />
            ) : (
              colaborador.nome.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900">
                {colaborador.nome}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStatus[colaborador.status]}`}
              >
                {colaborador.status}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              {colaborador.matricula} · {labelGenero[colaborador.genero]}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <p className="flex items-center gap-2 text-slate-700">
                <Calendar size={15} className="text-slate-400" />
                Nasc.: {formatarData(colaborador.dataNascimento)} (
                {colaborador.idade} anos)
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <User size={15} className="text-slate-400" />
                {colaborador.local} — {colaborador.origem}
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <Briefcase size={15} className="text-slate-400" />
                {nomeCargo(colaborador.cargoId)}
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <Building2 size={15} className="text-slate-400" />
                {nomeUnidade(colaborador.unidadeId)}
              </p>
              <p className="text-slate-700">
                Setor: {nomeSetor(colaborador.setorId)}
              </p>
              <p className="text-slate-700">
                Admissão: {formatarData(colaborador.dataAdmissao)}
              </p>
              {colaborador.dataDesligamento && (
                <p className="text-red-700">
                  Desligamento: {formatarData(colaborador.dataDesligamento)}
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setEditando((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil size={14} />
                {editando ? "Fechar edição" : "Editar dados"}
              </button>

              {temAsoAdmissional ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700">
                  <CheckCircle2 size={13} />
                  ASO admissional em dia
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                  <AlertTriangle size={13} />
                  ASO admissional pendente
                </span>
              )}
            </div>
          </div>
        </div>

        {editando && (
          <FormularioEdicaoDados
            colaborador={colaborador}
            onSucesso={() => {
              invalidar();
              setEditando(false);
            }}
            onCancelar={() => setEditando(false)}
          />
        )}
      </div>

      {/* Ações de ciclo de vida */}
      {colaborador.status !== "desligado" && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <Zap size={18} className="text-slate-400" />
            Ações
          </h2>

          <div className="flex flex-wrap gap-2">
            {colaborador.status === "ativo" && (
              <button
                onClick={() => setAcao("afastar")}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Afastar
              </button>
            )}
            {colaborador.status === "afastado" && (
              <button
                onClick={() => setAcao("retornar")}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Retornar
              </button>
            )}
            <button
              onClick={() => setAcao("mudarCargo")}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Mudar cargo
            </button>
            <button
              onClick={() => setAcao("transferir")}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Transferir
            </button>
            <button
              onClick={() => setAcao("demitir")}
              className="rounded-lg bg-red-50 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
            >
              Demitir
            </button>
          </div>

          {acao && (
            <FormularioAcao
              acao={acao}
              colaboradorId={id}
              cargos={cargos ?? []}
              setores={setores ?? []}
              unidades={unidades ?? []}
              setorAtual={colaborador.setorId}
              unidadeAtual={colaborador.unidadeId}
              temAsoDemissional={temAsoDemissional}
              onSucesso={() => {
                invalidar();
                setAcao(null);
              }}
              onCancelar={() => setAcao(null)}
            />
          )}
        </div>
      )}

      {/* EPIs e fardamentos */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <HardHat size={18} className="text-slate-400" />
            EPIs e fardamentos em posse
          </h2>
          {colaborador.status !== "desligado" && (
            <button
              onClick={() => setEntregando((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <PackagePlus size={16} />
              {entregando ? "Fechar" : "Entregar item"}
            </button>
          )}
        </div>

        {entregasError && (
          <p className="text-sm text-red-600">
            Erro ao carregar entregas: {getErrorMessage(entregasError)}
          </p>
        )}

        {itensObrigatorios.length > 0 && (
          <div
            className={`rounded-lg border p-3 text-sm ${
              obrigatoriosPendentes.length === 0
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {obrigatoriosPendentes.length === 0 ? (
              <p className="flex items-center gap-2 font-medium">
                <CheckCircle2 size={16} />
                Em conformidade com os itens obrigatórios do setor.
              </p>
            ) : (
              <>
                <p className="flex items-center gap-2 font-medium">
                  <AlertTriangle size={16} />
                  Itens obrigatórios do setor pendentes (
                  {obrigatoriosPendentes.length}):
                </p>
                <ul className="mt-1 list-inside list-disc pl-1">
                  {obrigatoriosPendentes.map((i) => (
                    <li key={i.id}>
                      {i.nome}{" "}
                      <span className="text-xs opacity-70">
                        ({labelTipoItem[i.tipo] ?? i.tipo} ·{" "}
                        {labelCategoria[i.categoria] ?? i.categoria})
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {entregando && (
          <FormularioEntrega
            colaboradorId={id}
            dataAdmissao={colaborador.dataAdmissao}
            itensDisponiveis={(itens ?? []).filter((i) => i.ativo === 1)}
            onSucesso={() => {
              invalidar();
              setEntregando(false);
            }}
            onCancelar={() => setEntregando(false)}
          />
        )}

        {entregasAtivas.length === 0 ? (
          <p className="text-sm text-slate-400">
            Nenhum item em posse no momento.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {entregasAtivas.map((e) => (
              <li key={e.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium text-slate-800">
                    {e.itemNome}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {labelTipoItem[e.itemTipo] ?? e.itemTipo}
                  </span>
                  <span className="text-xs text-slate-500">
                    Qtd: {e.quantidade}
                  </span>
                  <span className="text-xs text-slate-500">
                    Entrega: {formatarData(e.dataEntrega)}
                  </span>
                  {e.dataValidade && (
                    <span className="text-xs text-slate-500">
                      Validade: {formatarData(e.dataValidade)}
                    </span>
                  )}
                  {e.caValidade && <StatusCa caValidade={e.caValidade} />}
                  <button
                    onClick={() =>
                      setDevolvendoId(devolvendoId === e.id ? null : e.id)
                    }
                    className="ml-auto inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <RotateCcw size={13} />
                    Devolver
                  </button>
                </div>

                {devolvendoId === e.id && (
                  <FormularioDevolucao
                    entregaId={e.id}
                    dataEntrega={e.dataEntrega}
                    onSucesso={() => {
                      invalidar();
                      setDevolvendoId(null);
                    }}
                    onCancelar={() => setDevolvendoId(null)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}

        {entregasDevolvidas.length > 0 && (
          <div className="pt-2">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Devolvidos
            </h3>
            <ul className="divide-y divide-slate-100">
              {entregasDevolvidas.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center gap-3 py-2 text-sm text-slate-500"
                >
                  <span className="font-medium text-slate-600">
                    {e.itemNome}
                  </span>
                  <span className="text-xs">Qtd: {e.quantidade}</span>
                  <span className="text-xs">
                    Entregue em {formatarData(e.dataEntrega)} · Devolvido em{" "}
                    {formatarData(e.dataDevolucao)}
                  </span>
                  {e.motivoDevolucao && (
                    <span className="text-xs">— {e.motivoDevolucao}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Documentos / ASO */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <FileText size={18} className="text-slate-400" />
            Documentos / ASO
          </h2>
          <button
            onClick={() => {
              setRegistrandoAso((v) => !v);
              setEditandoAsoId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <FilePlus size={16} />
            {registrandoAso ? "Fechar" : "Registrar ASO"}
          </button>
        </div>

        {asosError && (
          <p className="text-sm text-red-600">
            Erro ao carregar ASOs: {getErrorMessage(asosError)}
          </p>
        )}

        {registrandoAso && (
          <FormularioAso
            colaboradorId={id}
            onSucesso={() => {
              invalidar();
              setRegistrandoAso(false);
            }}
            onCancelar={() => setRegistrandoAso(false)}
          />
        )}

        {asos && asos.length === 0 && (
          <p className="text-sm text-slate-400">Nenhum ASO registrado.</p>
        )}

        {asos && asos.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {asos.map((a) => {
              const emEdicao = editandoAsoId === a.id;
              return (
                <li key={a.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <FileText size={16} className="text-slate-400" />
                    <span className="font-medium text-slate-800">
                      ASO {labelTipoAso[a.tipo]}
                    </span>
                    <span className="text-xs text-slate-500">
                      Emissão: {formatarData(a.dataEmissao)}
                    </span>
                    {a.dataValidade && (
                      <StatusValidade dataValidade={a.dataValidade} />
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeResultadoAso[a.resultado]}`}
                    >
                      {labelResultadoAso[a.resultado]}
                    </span>
                    <div className="ml-auto flex gap-1">
                      <button
                        onClick={() =>
                          setEditandoAsoId(emEdicao ? null : a.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Pencil size={13} />
                        {emEdicao ? "Fechar" : "Editar"}
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm("Excluir este ASO?")) {
                            client.aso
                              .excluir({ id: a.id })
                              .then(() => invalidar());
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={13} />
                        Excluir
                      </button>
                    </div>
                  </div>

                  {a.observacao && (
                    <p className="ml-7 mt-1 text-xs text-slate-500">
                      {a.observacao}
                    </p>
                  )}
                  {a.anexoUrl && (
                    <p className="ml-7 mt-1 text-xs">
                      <a
                        href={a.anexoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        Ver anexo
                      </a>
                    </p>
                  )}

                  {emEdicao && (
                    <FormularioAso
                      colaboradorId={id}
                      asoEditando={a}
                      onSucesso={() => {
                        invalidar();
                        setEditandoAsoId(null);
                      }}
                      onCancelar={() => setEditandoAsoId(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Treinamentos / Certificações */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <GraduationCap size={18} className="text-slate-400" />
            Treinamentos / Certificações
          </h2>
          <button
            onClick={() => {
              setRegistrandoTreinamento((v) => !v);
              setEditandoTreinamentoId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <FilePlus size={16} />
            {registrandoTreinamento ? "Fechar" : "Registrar treinamento"}
          </button>
        </div>

        {treinamentosError && (
          <p className="text-sm text-red-600">
            Erro ao carregar treinamentos:{" "}
            {getErrorMessage(treinamentosError)}
          </p>
        )}

        {registrandoTreinamento && (
          <FormularioTreinamento
            colaboradorId={id}
            treinamentos={catalogoTreinamentos ?? []}
            onSucesso={() => {
              invalidar();
              setRegistrandoTreinamento(false);
            }}
            onCancelar={() => setRegistrandoTreinamento(false)}
          />
        )}

        {treinamentosDoColab && treinamentosDoColab.length === 0 && (
          <p className="text-sm text-slate-400">
            Nenhum treinamento registrado.
          </p>
        )}

        {treinamentosDoColab && treinamentosDoColab.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {treinamentosDoColab.map((t) => {
              const emEdicao = editandoTreinamentoId === t.id;
              return (
                <li key={t.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <GraduationCap size={16} className="text-slate-400" />
                    <span className="font-medium text-slate-800">
                      {t.treinamentoNome}
                    </span>
                    {t.treinamentoNorma && (
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        {t.treinamentoNorma}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Realização: {formatarData(t.dataRealizacao)}
                    </span>
                    {t.dataValidade ? (
                      <StatusValidade dataValidade={t.dataValidade} />
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Sem validade
                      </span>
                    )}
                    <div className="ml-auto flex gap-1">
                      <button
                        onClick={() =>
                          setEditandoTreinamentoId(emEdicao ? null : t.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Pencil size={13} />
                        {emEdicao ? "Fechar" : "Editar"}
                      </button>
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              "Excluir este registro de treinamento?"
                            )
                          ) {
                            client.colaboradorTreinamento
                              .excluir({ id: t.id })
                              .then(() => invalidar());
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={13} />
                        Excluir
                      </button>
                    </div>
                  </div>

                  {t.instrutor && (
                    <p className="ml-7 mt-1 text-xs text-slate-500">
                      Instrutor: {t.instrutor}
                    </p>
                  )}
                  {t.observacao && (
                    <p className="ml-7 mt-1 text-xs text-slate-500">
                      {t.observacao}
                    </p>
                  )}
                  {t.certificadoUrl && (
                    <p className="ml-7 mt-1 text-xs">
                      <a
                        href={t.certificadoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        Ver certificado
                      </a>
                    </p>
                  )}

                  {emEdicao && (
                    <FormularioTreinamento
                      colaboradorId={id}
                      treinamentos={catalogoTreinamentos ?? []}
                      treinamentoEditando={t}
                      onSucesso={() => {
                        invalidar();
                        setEditandoTreinamentoId(null);
                      }}
                      onCancelar={() => setEditandoTreinamentoId(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Advertências / Orientações */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <Megaphone size={18} className="text-slate-400" />
            Advertências / Orientações
          </h2>
          <button
            onClick={() => {
              setRegistrandoAdvertencia((v) => !v);
              setEditandoAdvertenciaId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <FilePlus size={16} />
            {registrandoAdvertencia
              ? "Fechar"
              : "Registrar advertência/orientação"}
          </button>
        </div>

        {advertenciasError && (
          <p className="text-sm text-red-600">
            Erro ao carregar advertências: {getErrorMessage(advertenciasError)}
          </p>
        )}

        {registrandoAdvertencia && (
          <FormularioAdvertencia
            colaboradorId={id}
            onSucesso={() => {
              invalidar();
              setRegistrandoAdvertencia(false);
            }}
            onCancelar={() => setRegistrandoAdvertencia(false)}
          />
        )}

        {advertenciasDoColab && advertenciasDoColab.length === 0 && (
          <p className="text-sm text-slate-400">
            Nenhuma advertência ou orientação registrada.
          </p>
        )}

        {advertenciasDoColab && advertenciasDoColab.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {advertenciasDoColab.map((a) => {
              const emEdicao = editandoAdvertenciaId === a.id;
              return (
                <li key={a.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeTipoAdvertencia[a.tipo]}`}
                    >
                      {labelTipoAdvertencia[a.tipo]}
                    </span>
                    <span className="font-medium text-slate-800">
                      {a.motivo}
                    </span>
                    <span className="text-xs text-slate-500">
                      Data: {formatarData(a.data)}
                    </span>
                    {a.assinadoEm && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                        Assinado em {formatarData(a.assinadoEm)}
                      </span>
                    )}
                    <div className="ml-auto flex gap-1">
                      <button
                        onClick={() =>
                          setEditandoAdvertenciaId(emEdicao ? null : a.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Pencil size={13} />
                        {emEdicao ? "Fechar" : "Editar"}
                      </button>
                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              "Excluir esta advertência/orientação?"
                            )
                          ) {
                            client.advertencia
                              .excluir({ id: a.id })
                              .then(() => invalidar());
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
                    <p className="ml-7 mt-1 text-xs text-slate-500">
                      {a.descricao}
                    </p>
                  )}
                  {a.documentoUrl && (
                    <p className="ml-7 mt-1 text-xs">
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
                      colaboradorId={id}
                      advertenciaEditando={a}
                      onSucesso={() => {
                        invalidar();
                        setEditandoAdvertenciaId(null);
                      }}
                      onCancelar={() => setEditandoAdvertenciaId(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Férias */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-800">
            <Palmtree size={18} className="text-slate-400" />
            Férias
          </h2>
          {colaborador.status !== "desligado" && (
            <button
              onClick={() => {
                setRegistrandoFerias((v) => !v);
                setEditandoFeriasId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <FilePlus size={16} />
              {registrandoFerias ? "Fechar" : "Programar férias"}
            </button>
          )}
        </div>

        {feriasError && (
          <p className="text-sm text-red-600">
            Erro ao carregar férias: {getErrorMessage(feriasError)}
          </p>
        )}

        {registrandoFerias && (
          <FormularioFerias
            colaboradorId={id}
            onSucesso={() => {
              invalidar();
              setRegistrandoFerias(false);
            }}
            onCancelar={() => setRegistrandoFerias(false)}
          />
        )}

        {feriasDoColab && feriasDoColab.length === 0 && (
          <p className="text-sm text-slate-400">
            Nenhum período de férias registrado.
          </p>
        )}

        {feriasDoColab && feriasDoColab.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {feriasDoColab.map((f) => {
              const emEdicao = editandoFeriasId === f.id;
              return (
                <li key={f.id} className="py-3 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <Palmtree size={16} className="text-slate-400" />
                    <span className="font-medium text-slate-800">
                      {formatarData(f.dataInicio)} → {formatarData(f.dataFim)}
                    </span>
                    <span className="text-xs text-slate-500">
                      {f.dias} dias
                    </span>
                    {f.abono === 1 && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-700">
                        Abono
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeStatusFerias[f.status]}`}
                    >
                      {labelStatusFerias[f.status]}
                    </span>
                    <div className="ml-auto flex gap-1">
                      <button
                        onClick={() =>
                          setEditandoFeriasId(emEdicao ? null : f.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Pencil size={13} />
                        {emEdicao ? "Fechar" : "Editar"}
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm("Excluir este período de férias?")) {
                            client.ferias
                              .excluir({ id: f.id })
                              .then(() => invalidar());
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                      >
                        <Trash2 size={13} />
                        Excluir
                      </button>
                    </div>
                  </div>

                  {f.observacao && (
                    <p className="ml-7 mt-1 text-xs text-slate-500">
                      {f.observacao}
                    </p>
                  )}

                  <div className="ml-7 mt-2 flex flex-wrap gap-1">
                    {f.status === "programada" && (
                      <>
                        <button
                          onClick={() =>
                            client.ferias
                              .mudarStatus({ id: f.id, status: "aprovada" })
                              .then(() => invalidar())
                          }
                          className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                        >
                          Aprovar
                        </button>
                        <button
                          onClick={() =>
                            client.ferias
                              .mudarStatus({ id: f.id, status: "cancelada" })
                              .then(() => invalidar())
                          }
                          className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                    {f.status === "aprovada" && (
                      <>
                        <button
                          onClick={() =>
                            client.ferias
                              .mudarStatus({ id: f.id, status: "gozada" })
                              .then(() => invalidar())
                          }
                          className="rounded-md bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100"
                        >
                          Marcar como gozada
                        </button>
                        <button
                          onClick={() =>
                            client.ferias
                              .mudarStatus({ id: f.id, status: "cancelada" })
                              .then(() => invalidar())
                          }
                          className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                  </div>

                  {emEdicao && (
                    <FormularioFerias
                      colaboradorId={id}
                      feriasEditando={f}
                      onSucesso={() => {
                        invalidar();
                        setEditandoFeriasId(null);
                      }}
                      onCancelar={() => setEditandoFeriasId(null)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Histórico */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-800">
          <Clock size={18} className="text-slate-400" />
          Histórico de movimentações
        </h2>

        {movimentacoesError && (
          <p className="text-sm text-red-600">
            Erro ao carregar movimentações:{" "}
            {getErrorMessage(movimentacoesError)}
          </p>
        )}

        {movimentacoes?.length === 0 && (
          <p className="text-sm text-slate-400">
            Nenhuma movimentação registrada.
          </p>
        )}

        <ul className="divide-y divide-slate-200">
          {movimentacoes?.map((m) => (
            <li key={m.id} className="py-3 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="w-24 font-semibold text-blue-600">
                  {formatarData(m.data)}
                </span>
                <span className="font-medium text-slate-800">
                  {labelMovimentacao[m.tipo]}
                </span>
                {m.motivo && (
                  <span className="text-slate-500">— {m.motivo}</span>
                )}
              </div>
              {m.detalhes && <DetalhesMovimentacao detalhes={m.detalhes} />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ─── Status de CA ──────────────────────────────────────────
function StatusCa({ caValidade }: { caValidade: string }) {
  const hoje = new Date().toISOString().slice(0, 10);
  const em30dias = new Date();
  em30dias.setDate(em30dias.getDate() + 30);
  const limite = em30dias.toISOString().slice(0, 10);

  let classe = "bg-green-100 text-green-700";
  let texto = `CA válido até ${formatarData(caValidade)}`;

  if (caValidade < hoje) {
    classe = "bg-red-100 text-red-700";
    texto = `CA vencido (${formatarData(caValidade)})`;
  } else if (caValidade <= limite) {
    classe = "bg-yellow-100 text-yellow-700";
    texto = `CA vence em breve (${formatarData(caValidade)})`;
  }

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${classe}`}
    >
      {texto}
    </span>
  );
}

// ─── Status de validade (ASO / treinamento) ────────────────
function StatusValidade({ dataValidade }: { dataValidade: string }) {
  const hoje = new Date().toISOString().slice(0, 10);
  const em30dias = new Date();
  em30dias.setDate(em30dias.getDate() + 30);
  const limite = em30dias.toISOString().slice(0, 10);

  let classe = "bg-green-100 text-green-700";
  let texto = `Validade ${formatarData(dataValidade)}`;

  if (dataValidade < hoje) {
    classe = "bg-red-100 text-red-700";
    texto = `Vencido (${formatarData(dataValidade)})`;
  } else if (dataValidade <= limite) {
    classe = "bg-yellow-100 text-yellow-700";
    texto = `Vence em breve (${formatarData(dataValidade)})`;
  }

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${classe}`}
    >
      {texto}
    </span>
  );
}

// ─── Detalhes de movimentação ──────────────────────────────
function DetalhesMovimentacao({ detalhes }: { detalhes: string }) {
  let parsed: Record<string, string | number | boolean | null> | null = null;
  try {
    parsed = JSON.parse(detalhes);
  } catch {
    return null;
  }
  if (!parsed) return null;

  const partes: string[] = [];

  if (parsed.cargoAnteriorNome && parsed.cargoNovoNome) {
    partes.push(`Cargo: ${parsed.cargoAnteriorNome} → ${parsed.cargoNovoNome}`);
  }
  if (parsed.unidadeAnteriorNome && parsed.unidadeNovaNome) {
    partes.push(
      `Unidade: ${parsed.unidadeAnteriorNome} → ${parsed.unidadeNovaNome}`
    );
  }
  if (parsed.setorAnteriorNome && parsed.setorNovoNome) {
    partes.push(`Setor: ${parsed.setorAnteriorNome} → ${parsed.setorNovoNome}`);
  }
  if (parsed.itemNome) {
    const qtd = parsed.quantidade ? ` × ${parsed.quantidade}` : "";
    partes.push(`${parsed.itemNome}${qtd}`);
  }
  if (parsed.tipo && parsed.resultado) {
    partes.push(
      `ASO ${labelTipoAso[parsed.tipo as TipoAso] ?? parsed.tipo} · ${
        labelResultadoAso[parsed.resultado as ResultadoAso] ?? parsed.resultado
      }${
        parsed.dataValidade
          ? ` · validade ${formatarData(String(parsed.dataValidade))}`
          : ""
      }`
    );
  }
  if (parsed.treinamentoNome) {
    const norma = parsed.norma ? ` (${parsed.norma})` : "";
    const validade = parsed.dataValidade
      ? ` · validade ${formatarData(String(parsed.dataValidade))}`
      : "";
    partes.push(
      `Treinamento: ${parsed.treinamentoNome}${norma}${
        parsed.dataRealizacao
          ? ` · realizado ${formatarData(String(parsed.dataRealizacao))}`
          : ""
      }${validade}`
    );
  }
  if (
    parsed.advertenciaId &&
    parsed.motivo &&
    !parsed.treinamentoNome &&
    !parsed.itemNome
  ) {
    const tipoLabel =
      parsed.tipo === "orientacao" ? "Orientação" : "Advertência";
    const assinatura = parsed.assinadoEm
      ? ` · assinado em ${formatarData(String(parsed.assinadoEm))}`
      : "";
    partes.push(`${tipoLabel}: ${parsed.motivo}${assinatura}`);
  }
  if (parsed.feriasId) {
    if (parsed.dataInicio && parsed.dataFim) {
      const abono = parsed.abono ? " · com abono" : "";
      partes.push(
        `Férias: ${formatarData(String(parsed.dataInicio))} → ${formatarData(
          String(parsed.dataFim)
        )} (${parsed.dias} dias)${abono}`
      );
    } else if (parsed.statusNovo) {
      partes.push(
        `Status: ${labelStatusFerias[parsed.statusNovo as StatusFerias] ?? parsed.statusNovo}`
      );
    }
  }

  if (partes.length === 0) return null;

  return (
    <p className="ml-[108px] mt-1 text-xs text-slate-500">
      {partes.join(" · ")}
    </p>
  );
}

// ─── Formulário de ASO (registrar/editar) ──────────────────
function FormularioAso({
  colaboradorId,
  asoEditando,
  onSucesso,
  onCancelar,
}: {
  colaboradorId: string;
  asoEditando?: {
    id: string;
    tipo: TipoAso;
    dataEmissao: string;
    dataValidade: string | null;
    resultado: ResultadoAso;
    observacao: string | null;
    anexoUrl: string | null;
  };
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [tipo, setTipo] = useState<TipoAso>(asoEditando?.tipo ?? "periodico");
  const [dataEmissao, setDataEmissao] = useState(
    asoEditando?.dataEmissao ?? new Date().toISOString().split("T")[0]
  );
  const [dataValidade, setDataValidade] = useState(
    asoEditando?.dataValidade ?? ""
  );
  const [resultado, setResultado] = useState<ResultadoAso>(
    asoEditando?.resultado ?? "apto"
  );
  const [observacao, setObservacao] = useState(asoEditando?.observacao ?? "");
  const [anexoUrl, setAnexoUrl] = useState(asoEditando?.anexoUrl ?? "");
  const [enviandoAnexo, setEnviandoAnexo] = useState(false);
  const [erroAnexo, setErroAnexo] = useState<string | null>(null);

  async function enviarAnexo(file: File) {
    setErroAnexo(null);
    setEnviandoAnexo(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const resp = await fetch("/upload/aso", { method: "POST", body: form });
      const json = await resp.json();
      if (!resp.ok) {
        setErroAnexo(json?.error ?? "Falha no upload.");
        return;
      }
      setAnexoUrl(json.url);
    } catch {
      setErroAnexo("Falha de rede no upload.");
    } finally {
      setEnviandoAnexo(false);
    }
  }

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        tipo,
        dataEmissao,
        dataValidade: dataValidade || undefined,
        resultado,
        observacao: observacao.trim() || undefined,
        anexoUrl: anexoUrl.trim() || undefined,
      };
      if (asoEditando) {
        return client.aso.atualizar({ id: asoEditando.id, ...payload });
      }
      return client.aso.registrar({ colaboradorId, ...payload });
    },
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        {asoEditando ? "Editar ASO" : "Registrar ASO"}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Tipo</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoAso)}
            className={inputClass}
          >
            {(Object.keys(labelTipoAso) as TipoAso[]).map((t) => (
              <option key={t} value={t}>
                {labelTipoAso[t]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Resultado
          </label>
          <select
            value={resultado}
            onChange={(e) => setResultado(e.target.value as ResultadoAso)}
            className={inputClass}
          >
            {(Object.keys(labelResultadoAso) as ResultadoAso[]).map((r) => (
              <option key={r} value={r}>
                {labelResultadoAso[r]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de emissão
          </label>
          <input
            type="date"
            value={dataEmissao}
            onChange={(e) => setDataEmissao(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Validade (opcional)
          </label>
          <input
            type="date"
            min={dataEmissao}
            value={dataValidade}
            onChange={(e) => setDataValidade(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Observação (opcional)
          </label>
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: restrição para esforço físico..."
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Anexo do ASO (PDF, JPEG ou PNG — até 5 MB)
          </label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) enviarAnexo(f);
            }}
            className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          {enviandoAnexo && (
            <p className="text-xs text-slate-500">Enviando arquivo...</p>
          )}
          {erroAnexo && <p className="text-xs text-red-600">{erroAnexo}</p>}
          {anexoUrl && (
            <p className="text-xs text-green-700">
              Anexo enviado:{" "}
              <a
                href={anexoUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                abrir arquivo
              </a>
            </p>
          )}
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending || enviandoAnexo}
          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending
            ? "Salvando..."
            : asoEditando
            ? "Salvar alterações"
            : "Registrar ASO"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de Treinamento (registrar/editar) ──────────
function FormularioTreinamento({
  colaboradorId,
  treinamentos,
  treinamentoEditando,
  onSucesso,
  onCancelar,
}: {
  colaboradorId: string;
  treinamentos: {
    id: string;
    nome: string;
    norma: string | null;
    validadeMeses: number | null;
    ativo: number;
  }[];
  treinamentoEditando?: {
    id: string;
    treinamentoId: string;
    dataRealizacao: string;
    dataValidade: string | null;
    instrutor: string | null;
    observacao: string | null;
    certificadoUrl: string | null;
  };
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [treinamentoId, setTreinamentoId] = useState(
    treinamentoEditando?.treinamentoId ?? ""
  );
  const [dataRealizacao, setDataRealizacao] = useState(
    treinamentoEditando?.dataRealizacao ?? new Date().toISOString().split("T")[0]
  );
  const [dataValidade, setDataValidade] = useState(
    treinamentoEditando?.dataValidade ?? ""
  );
  const [instrutor, setInstrutor] = useState(
    treinamentoEditando?.instrutor ?? ""
  );
  const [observacao, setObservacao] = useState(
    treinamentoEditando?.observacao ?? ""
  );
  const [certificadoUrl, setCertificadoUrl] = useState(
    treinamentoEditando?.certificadoUrl ?? ""
  );
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState<string | null>(null);

  const selecionado = treinamentos.find((t) => t.id === treinamentoId);

  async function enviarCertificado(file: File) {
    setErroUpload(null);
    setEnviando(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const resp = await fetch("/upload/certificado", {
        method: "POST",
        body: form,
      });
      const json = await resp.json();
      if (!resp.ok) {
        setErroUpload(json?.error ?? "Falha no upload.");
        return;
      }
      setCertificadoUrl(json.url);
    } catch {
      setErroUpload("Falha de rede no upload.");
    } finally {
      setEnviando(false);
    }
  }

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        treinamentoId,
        dataRealizacao,
        dataValidade: dataValidade || undefined,
        instrutor: instrutor.trim() || undefined,
        observacao: observacao.trim() || undefined,
        certificadoUrl: certificadoUrl.trim() || undefined,
      };
      if (treinamentoEditando) {
        return client.colaboradorTreinamento.atualizar({
          id: treinamentoEditando.id,
          ...payload,
        });
      }
      return client.colaboradorTreinamento.registrar({
        colaboradorId,
        ...payload,
      });
    },
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        {treinamentoEditando
          ? "Editar registro de treinamento"
          : "Registrar treinamento"}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Treinamento
          </label>
          <select
            value={treinamentoId}
            onChange={(e) => setTreinamentoId(e.target.value)}
            required
            className={inputClass}
          >
            <option value="">Selecione um treinamento</option>
            {treinamentos
              .filter((t) => t.ativo === 1 || t.id === treinamentoId)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                  {t.norma ? ` — ${t.norma}` : ""}
                  {t.validadeMeses ? ` (reciclagem ${t.validadeMeses}m)` : ""}
                </option>
              ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de realização
          </label>
          <input
            type="date"
            value={dataRealizacao}
            onChange={(e) => setDataRealizacao(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Validade (opcional)
          </label>
          <input
            type="date"
            min={dataRealizacao}
            value={dataValidade}
            onChange={(e) => setDataValidade(e.target.value)}
            className={inputClass}
          />
          {!dataValidade && selecionado?.validadeMeses ? (
            <p className="text-[11px] text-slate-500">
              Se vazio, será calculada pela validade do treinamento (
              {selecionado.validadeMeses} meses).
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Instrutor (opcional)
          </label>
          <input
            value={instrutor}
            onChange={(e) => setInstrutor(e.target.value)}
            placeholder="Ex.: João Silva"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Observação (opcional)
          </label>
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: turma 3, carga 8h..."
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Certificado (PDF, JPEG ou PNG — até 5 MB)
          </label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) enviarCertificado(f);
            }}
            className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          {enviando && (
            <p className="text-xs text-slate-500">Enviando arquivo...</p>
          )}
          {erroUpload && <p className="text-xs text-red-600">{erroUpload}</p>}
          {certificadoUrl && (
            <p className="text-xs text-green-700">
              Certificado enviado:{" "}
              <a
                href={certificadoUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                abrir arquivo
              </a>
            </p>
          )}
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending || enviando}
          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending
            ? "Salvando..."
            : treinamentoEditando
            ? "Salvar alterações"
            : "Registrar treinamento"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de Advertência/Orientação (registrar/editar) ──
function FormularioAdvertencia({
  colaboradorId,
  advertenciaEditando,
  onSucesso,
  onCancelar,
}: {
  colaboradorId: string;
  advertenciaEditando?: {
    id: string;
    tipo: TipoAdvertencia;
    data: string;
    motivo: string;
    descricao: string | null;
    documentoUrl: string | null;
    assinadoEm: string | null;
  };
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [tipo, setTipo] = useState<TipoAdvertencia>(
    advertenciaEditando?.tipo ?? "advertencia"
  );
  const [data, setData] = useState(
    advertenciaEditando?.data ?? new Date().toISOString().split("T")[0]
  );
  const [motivo, setMotivo] = useState(advertenciaEditando?.motivo ?? "");
  const [descricao, setDescricao] = useState(
    advertenciaEditando?.descricao ?? ""
  );
  const [assinadoEm, setAssinadoEm] = useState(
    advertenciaEditando?.assinadoEm ?? ""
  );
  const [documentoUrl, setDocumentoUrl] = useState(
    advertenciaEditando?.documentoUrl ?? ""
  );
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState<string | null>(null);

  async function enviarDocumento(file: File) {
    setErroUpload(null);
    setEnviando(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const resp = await fetch("/upload/certificado", {
        method: "POST",
        body: form,
      });
      const json = await resp.json();
      if (!resp.ok) {
        setErroUpload(json?.error ?? "Falha no upload.");
        return;
      }
      setDocumentoUrl(json.url);
    } catch {
      setErroUpload("Falha de rede no upload.");
    } finally {
      setEnviando(false);
    }
  }

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        tipo,
        data,
        motivo: motivo.trim(),
        descricao: descricao.trim() || undefined,
        documentoUrl: documentoUrl.trim() || undefined,
        assinadoEm: assinadoEm || undefined,
      };
      if (advertenciaEditando) {
        return client.advertencia.atualizar({
          id: advertenciaEditando.id,
          ...payload,
        });
      }
      return client.advertencia.registrar({ colaboradorId, ...payload });
    },
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        {advertenciaEditando
          ? "Editar advertência/orientação"
          : "Registrar advertência/orientação"}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Tipo</label>
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoAdvertencia)}
            className={inputClass}
          >
            <option value="advertencia">Advertência</option>
            <option value="orientacao">Orientação</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Data</label>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">Motivo</label>
          <input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: Atraso recorrente, uso inadequado de EPI..."
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Descrição (opcional)
          </label>
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Detalhes do ocorrido..."
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Assinatura em (opcional)
          </label>
          <input
            type="date"
            min={data}
            value={assinadoEm}
            onChange={(e) => setAssinadoEm(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Documento (PDF, JPEG ou PNG — até 5 MB)
          </label>
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) enviarDocumento(f);
            }}
            className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          {enviando && (
            <p className="text-xs text-slate-500">Enviando arquivo...</p>
          )}
          {erroUpload && <p className="text-xs text-red-600">{erroUpload}</p>}
          {documentoUrl && (
            <p className="text-xs text-green-700">
              Documento enviado:{" "}
              <a
                href={documentoUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                abrir arquivo
              </a>
            </p>
          )}
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending || enviando}
          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending
            ? "Salvando..."
            : advertenciaEditando
            ? "Salvar alterações"
            : "Registrar"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de Férias (registrar/editar) ───────────────
function FormularioFerias({
  colaboradorId,
  feriasEditando,
  onSucesso,
  onCancelar,
}: {
  colaboradorId: string;
  feriasEditando?: {
    id: string;
    dataInicio: string;
    dataFim: string;
    abono: number;
    observacao: string | null;
  };
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [dataInicio, setDataInicio] = useState(
    feriasEditando?.dataInicio ?? ""
  );
  const [dataFim, setDataFim] = useState(feriasEditando?.dataFim ?? "");
  const [abono, setAbono] = useState(feriasEditando?.abono === 1);
  const [observacao, setObservacao] = useState(
    feriasEditando?.observacao ?? ""
  );

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        dataInicio,
        dataFim,
        abono,
        observacao: observacao.trim() || undefined,
      };
      if (feriasEditando) {
        return client.ferias.atualizar({ id: feriasEditando.id, ...payload });
      }
      return client.ferias.registrar({ colaboradorId, ...payload });
    },
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        {feriasEditando ? "Editar férias" : "Programar férias"}
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de início
          </label>
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de fim
          </label>
          <input
            type="date"
            min={dataInicio || undefined}
            value={dataFim}
            onChange={(e) => setDataFim(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-2">
          <input
            type="checkbox"
            checked={abono}
            onChange={(e) => setAbono(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
            id="abono"
          />
          <label htmlFor="abono" className="text-sm text-slate-700">
            Abono pecuniário (vender 1/3 — exige período ≥ 20 dias)
          </label>
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Observação (opcional)
          </label>
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: fracionamento, viagem..."
            className={inputClass}
          />
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending
            ? "Salvando..."
            : feriasEditando
            ? "Salvar alterações"
            : "Programar férias"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de edição de dados cadastrais ──────────────
function FormularioEdicaoDados({
  colaborador,
  onSucesso,
  onCancelar,
}: {
  colaborador: {
    id: string;
    nome: string;
    dataNascimento: string;
    genero: "masculino" | "feminino" | "outro";
    local: string;
    origem: string;
    fotoUrl?: string | null;
  };
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ColaboradorUpdateInput>({
    resolver: zodResolver(colaboradorUpdateSchema),
    defaultValues: {
      nome: colaborador.nome,
      dataNascimento: colaborador.dataNascimento,
      genero: colaborador.genero,
      local: colaborador.local,
      origem: colaborador.origem,
      fotoUrl: colaborador.fotoUrl ?? "",
    },
  });

  const fotoAtual = watch("fotoUrl") ?? "";

  const mutation = useMutation({
    mutationFn: (data: ColaboradorUpdateInput) =>
      client.colaborador.atualizarDados({ id: colaborador.id, ...data }),
    onSuccess: onSucesso,
  });

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit((data) => mutation.mutate(data))}
      className="mt-5 space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        Editar dados cadastrais
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">Nome</label>
          <input {...register("nome")} className={inputClass} />
          {errors.nome && (
            <span className="text-xs text-red-600">{errors.nome.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de nascimento
          </label>
          <input
            type="date"
            {...register("dataNascimento")}
            className={inputClass}
          />
          {errors.dataNascimento && (
            <span className="text-xs text-red-600">
              {errors.dataNascimento.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Gênero</label>
          <select {...register("genero")} className={inputClass}>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
            <option value="outro">Outro</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Local</label>
          <input {...register("local")} className={inputClass} />
          {errors.local && (
            <span className="text-xs text-red-600">{errors.local.message}</span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">UF</label>
          <input
            {...register("origem")}
            maxLength={2}
            className={`${inputClass} uppercase`}
          />
          {errors.origem && (
            <span className="text-xs text-red-600">{errors.origem.message}</span>
          )}
        </div>

        <div className="sm:col-span-2">
          <UploadFoto
            value={fotoAtual}
            onChange={(url) =>
              setValue("fotoUrl", url, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
            erro={errors.fotoUrl?.message}
          />
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de entrega de item ─────────────────────────
function FormularioEntrega({
  colaboradorId,
  dataAdmissao,
  itensDisponiveis,
  onSucesso,
  onCancelar,
}: {
  colaboradorId: string;
  dataAdmissao: string;
  itensDisponiveis: {
    id: string;
    nome: string;
    tipo: string;
    categoria: string;
    caValidade?: string | null;
  }[];
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [itemId, setItemId] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [dataEntrega, setDataEntrega] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [dataValidade, setDataValidade] = useState("");
  const [observacao, setObservacao] = useState("");

  const itemSel = itensDisponiveis.find((i) => i.id === itemId);

  const avisoCa = (() => {
    if (!itemSel?.caValidade) return null;
    const hoje = new Date().toISOString().slice(0, 10);
    const limite = new Date();
    limite.setDate(limite.getDate() + 30);
    const limiteISO = limite.toISOString().slice(0, 10);
    if (itemSel.caValidade < hoje)
      return `Atenção: o CA deste item está vencido (${formatarData(itemSel.caValidade)}).`;
    if (itemSel.caValidade <= limiteISO)
      return `Atenção: o CA deste item vence em breve (${formatarData(itemSel.caValidade)}).`;
    return null;
  })();

  const avisoValidade =
    dataValidade && dataValidade < dataEntrega
      ? "A validade do item não pode ser anterior à data de entrega."
      : null;

  const mutation = useMutation({
    mutationFn: () =>
      client.entrega.registrar({
        colaboradorId,
        itemId,
        quantidade,
        dataEntrega,
        dataValidade: dataValidade || undefined,
        observacao: observacao.trim() || undefined,
      }),
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (avisoValidade) return;
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        Entregar EPI / fardamento
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">Item</label>
          <select
            value={itemId}
            onChange={(e) => setItemId(e.target.value)}
            required
            className={inputClass}
          >
            <option value="">Selecione um item</option>
            {itensDisponiveis.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome} — {labelTipoItem[i.tipo] ?? i.tipo} ·{" "}
                {labelCategoria[i.categoria as CategoriaItem] ?? i.categoria}
              </option>
            ))}
          </select>
          {avisoCa && (
            <p className="mt-1 rounded-md bg-yellow-50 px-2 py-1 text-xs text-yellow-800">
              ⚠ {avisoCa}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Quantidade
          </label>
          <input
            type="number"
            min={1}
            value={quantidade}
            onChange={(e) => setQuantidade(Number(e.target.value))}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Data de entrega
          </label>
          <input
            type="date"
            min={dataAdmissao}
            value={dataEntrega}
            onChange={(e) => setDataEntrega(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Validade do item / troca (opcional)
          </label>
          <input
            type="date"
            min={dataEntrega}
            value={dataValidade}
            onChange={(e) => setDataValidade(e.target.value)}
            className={inputClass}
          />
          {avisoValidade && (
            <p className="mt-1 text-xs text-red-600">{avisoValidade}</p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">
            Observação (opcional)
          </label>
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: tamanho 42, primeira via..."
            className={inputClass}
          />
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending || !!avisoValidade}
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending ? "Registrando..." : "Confirmar entrega"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário de devolução ───────────────────────────────
function FormularioDevolucao({
  entregaId,
  dataEntrega,
  onSucesso,
  onCancelar,
}: {
  entregaId: string;
  dataEntrega: string;
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [dataDevolucao, setDataDevolucao] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [motivoDevolucao, setMotivoDevolucao] = useState("");
  const [observacao, setObservacao] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      client.entrega.devolver({
        id: entregaId,
        dataDevolucao,
        motivoDevolucao,
        observacao: observacao.trim() || undefined,
      }),
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h4 className="text-xs font-semibold text-slate-700">
        Registrar devolução
      </h4>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Data</label>
          <input
            type="date"
            min={dataEntrega}
            value={dataDevolucao}
            onChange={(e) => setDataDevolucao(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Motivo</label>
          <input
            value={motivoDevolucao}
            onChange={(e) => setMotivoDevolucao(e.target.value)}
            placeholder="Ex.: troca, desgaste, desligamento..."
            required
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2">
          <label className="text-xs font-medium text-slate-600">
            Observação (opcional)
          </label>
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-60"
        >
          {mutation.isPending ? "Salvando..." : "Confirmar devolução"}
        </button>
      </div>
    </form>
  );
}

// ─── Formulário dinâmico de ação (ciclo de vida) ───────────
function FormularioAcao({
  acao,
  colaboradorId,
  cargos,
  setores,
  unidades,
  setorAtual,
  unidadeAtual,
  temAsoDemissional,
  onSucesso,
  onCancelar,
}: {
  acao: Exclude<AcaoAberta, null>;
  colaboradorId: string;
  cargos: { id: string; nome: string }[];
  setores: { id: string; nome: string }[];
  unidades: { id: string; nome: string }[];
  setorAtual?: string;
  unidadeAtual?: string;
  temAsoDemissional?: boolean;
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [data, setData] = useState(new Date().toISOString().split("T")[0]);
  const [motivo, setMotivo] = useState("");
  const [cargoId, setCargoId] = useState("");
  const [setorId, setSetorId] = useState(setorAtual ?? "");
  const [unidadeId, setUnidadeId] = useState(unidadeAtual ?? "");

  const mutation = useMutation({
    mutationFn: async () => {
      switch (acao) {
        case "afastar":
          return client.colaborador.afastar({
            id: colaboradorId,
            data,
            motivo,
          });
        case "retornar":
          return client.colaborador.retornar({
            id: colaboradorId,
            data,
            motivo,
          });
        case "mudarCargo":
          return client.colaborador.mudarCargo({
            id: colaboradorId,
            cargoId,
            setorId: setorId || undefined,
            unidadeId: unidadeId || undefined,
            data,
            motivo,
          });
        case "transferir":
          return client.colaborador.transferir({
            id: colaboradorId,
            unidadeId,
            setorId,
            data,
            motivo,
          });
        case "demitir":
          return client.colaborador.demitir({
            id: colaboradorId,
            data,
            motivo,
          });
      }
    },
    onSuccess: onSucesso,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <h3 className="text-sm font-semibold text-slate-800">
        {acao === "afastar" && "Afastar colaborador"}
        {acao === "retornar" && "Registrar retorno"}
        {acao === "mudarCargo" && "Mudar cargo"}
        {acao === "transferir" && "Transferir (unidade/setor)"}
        {acao === "demitir" && "Demitir colaborador"}
      </h3>

      {acao === "demitir" && temAsoDemissional === false && (
        <p className="rounded-md border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
          ⚠ Atenção: não há ASO demissional registrado para este colaborador. A
          demissão será registrada mesmo assim — recomendamos registrar o ASO
          demissional.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {acao === "mudarCargo" && (
          <>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-600">
                Novo cargo
              </label>
              <select
                value={cargoId}
                onChange={(e) => setCargoId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">Selecione</option>
                {cargos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Novo setor
              </label>
              <select
                value={setorId}
                onChange={(e) => setSetorId(e.target.value)}
                className={inputClass}
              >
                <option value="">Manter setor atual</option>
                {setores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Nova unidade (opcional)
              </label>
              <select
                value={unidadeId}
                onChange={(e) => setUnidadeId(e.target.value)}
                className={inputClass}
              >
                <option value="">Manter unidade atual</option>
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {acao === "transferir" && (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Nova unidade
              </label>
              <select
                value={unidadeId}
                onChange={(e) => setUnidadeId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">Selecione</option>
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">
                Novo setor
              </label>
              <select
                value={setorId}
                onChange={(e) => setSetorId(e.target.value)}
                required
                className={inputClass}
              >
                <option value="">Selecione</option>
                {setores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Data</label>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            required
            className={inputClass}
          />
        </div>

        {acao !== "retornar" && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Motivo</label>
            <input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex.: licença médica, promoção..."
              required={acao === "afastar" || acao === "demitir"}
              className={inputClass}
            />
          </div>
        )}
      </div>

      {mutation.error && (
        <p className="text-sm text-red-600">
          {getErrorMessage(mutation.error)}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancelar}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {mutation.isPending ? "Salvando..." : "Confirmar"}
        </button>
      </div>
    </form>
  );
}