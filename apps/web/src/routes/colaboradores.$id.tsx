import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, User, Calendar, Building2, Briefcase } from "lucide-react";
import { client } from "../lib/rpc";
import type { StatusColaborador, TipoMovimentacao } from "@gestao/shared";

export const Route = createFileRoute("/colaboradores/$id")({
  component: DetalheColaborador,
});

type AcaoAberta = null | "afastar" | "retornar" | "mudarCargo" | "transferir" | "demitir";

const badgeStatus: Record<StatusColaborador, string> = {
  ativo: "bg-green-100 text-green-700",
  afastado: "bg-yellow-100 text-yellow-700",
  desligado: "bg-red-100 text-red-700",
};

function DetalheColaborador() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const [acao, setAcao] = useState<AcaoAberta>(null);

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
    queryFn: () => client.movimentacao.listarPorColaborador({ colaboradorId: id }),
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

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["colaborador", id] });
    queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    queryClient.invalidateQueries({ queryKey: ["movimentacoes", id] });
  };

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;
  if (colaboradorError) {
    return <p className="text-red-600">Erro ao carregar colaborador: {String(colaboradorError)}</p>;
  }
  if (!colaborador) return <p className="text-slate-500">Colaborador não encontrado.</p>;

  const nomeCargo = (cid: string) => cargos?.find((c) => c.id === cid)?.nome ?? "—";
  const nomeSetor = (sid: string) => setores?.find((s) => s.id === sid)?.nome ?? "—";
  const nomeUnidade = (uid: string) => unidades?.find((u) => u.id === uid)?.nome ?? "—";

  const labelMovimentacao: Record<TipoMovimentacao, string> = {
    admissao: "Admissão",
    afastamento: "Afastamento",
    retorno: "Retorno",
    mudanca_cargo: "Mudança de cargo",
    transferencia: "Transferência",
    demissao: "Demissão",
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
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
              <h1 className="text-xl font-bold text-slate-900">{colaborador.nome}</h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStatus[colaborador.status]}`}
              >
                {colaborador.status}
              </span>
            </div>
            <p className="text-sm text-slate-500">{colaborador.matricula}</p>

            <div className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <p className="flex items-center gap-2 text-slate-700">
                <User size={15} className="text-slate-400" />
                {colaborador.idade} anos
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <Building2 size={15} className="text-slate-400" />
                {colaborador.local} — {colaborador.origem}
              </p>
              <p className="flex items-center gap-2 text-slate-700">
                <Briefcase size={15} className="text-slate-400" />
                {nomeCargo(colaborador.cargoId)}
              </p>
              <p className="text-slate-700">Setor: {nomeSetor(colaborador.setorId)}</p>
              <p className="text-slate-700">Unidade: {nomeUnidade(colaborador.unidadeId)}</p>
              <p className="flex items-center gap-2 text-slate-700">
                <Calendar size={15} className="text-slate-400" />
                Admissão: {colaborador.dataAdmissao}
              </p>
              {colaborador.dataDesligamento && (
                <p className="text-red-700">
                  Desligamento: {colaborador.dataDesligamento}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Ações */}
      {colaborador.status !== "desligado" && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-semibold text-slate-800">Ações</h2>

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
              onSucesso={() => {
                invalidar();
                setAcao(null);
              }}
              onCancelar={() => setAcao(null)}
            />
          )}
        </div>
      )}

      {/* Histórico */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-semibold text-slate-800">
          Histórico de movimentações
        </h2>

        {movimentacoesError && (
          <p className="text-sm text-red-600">
            Erro ao carregar movimentações: {String(movimentacoesError)}
          </p>
        )}

        {movimentacoes?.length === 0 && (
          <p className="text-sm text-slate-400">Nenhuma movimentação registrada.</p>
        )}

        <ul className="divide-y divide-slate-200">
          {movimentacoes?.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <span className="w-24 font-semibold text-blue-600">{m.data}</span>
              <span className="font-medium text-slate-800">{labelMovimentacao[m.tipo]}</span>
              {m.motivo && <span className="text-slate-500">— {m.motivo}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FormularioAcao({
  acao,
  colaboradorId,
  cargos,
  setores,
  unidades,
  onSucesso,
  onCancelar,
}: {
  acao: Exclude<AcaoAberta, null>;
  colaboradorId: string;
  cargos: { id: string; nome: string }[];
  setores: { id: string; nome: string }[];
  unidades: { id: string; nome: string }[];
  onSucesso: () => void;
  onCancelar: () => void;
}) {
  const [data, setData] = useState(new Date().toISOString().split("T")[0]);
  const [motivo, setMotivo] = useState("");
  const [cargoId, setCargoId] = useState("");
  const [setorId, setSetorId] = useState("");
  const [unidadeId, setUnidadeId] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      switch (acao) {
        case "afastar":
          return client.colaborador.afastar({ id: colaboradorId, data, motivo });
        case "retornar":
          return client.colaborador.retornar({ id: colaboradorId, data, motivo });
        case "mudarCargo":
          return client.colaborador.mudarCargo({ id: colaboradorId, cargoId, data, motivo });
        case "transferir":
          return client.colaborador.transferir({ id: colaboradorId, unidadeId, setorId, data, motivo });
        case "demitir":
          return client.colaborador.demitir({ id: colaboradorId, data, motivo });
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {acao === "mudarCargo" && (
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">Novo cargo</label>
            <select value={cargoId} onChange={(e) => setCargoId(e.target.value)} required className={inputClass}>
              <option value="">Selecione</option>
              {cargos.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </div>
        )}

        {acao === "transferir" && (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Nova unidade</label>
              <select value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)} required className={inputClass}>
                <option value="">Selecione</option>
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>{u.nome}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Novo setor</label>
              <select value={setorId} onChange={(e) => setSetorId(e.target.value)} required className={inputClass}>
                <option value="">Selecione</option>
                {setores.map((s) => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">Data</label>
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} required className={inputClass} />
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

      {mutation.error && (
        <p className="text-sm text-red-600">Erro: {String(mutation.error)}</p>
      )}
    </form>
  );
}