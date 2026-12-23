import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { client } from "../lib/rpc";
import type { TipoMovimentacao } from "@gestao/shared";

export const Route = createFileRoute("/colaboradores/$id")({
  component: DetalheColaborador,
});

type AcaoAberta = null | "afastar" | "retornar" | "mudarCargo" | "transferir" | "demitir";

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

  const { data: cargos } = useQuery({ queryKey: ["cargos"], queryFn: () => client.cargo.listar() });
  const { data: setores } = useQuery({ queryKey: ["setores"], queryFn: () => client.setor.listar() });
  const { data: unidades } = useQuery({ queryKey: ["unidades"], queryFn: () => client.unidade.listar() });

  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["colaborador", id] });
    queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    queryClient.invalidateQueries({ queryKey: ["movimentacoes", id] });
  };

  if (isLoading) return <p>Carregando...</p>;
  if (colaboradorError) {
    return <p>Erro ao carregar colaborador: {String(colaboradorError)}</p>;
  }
  if (!colaborador) return <p>Colaborador não encontrado.</p>;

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
    <div>
      <div className="cabecalho-detalhe">
        <Link to="/colaboradores" className="btn-voltar">← Voltar</Link>
        <h1>{colaborador.nome}</h1>
      </div>

      <div className="card-detalhe">
        <div className="avatar-grande">
          {colaborador.fotoUrl ? (
            <img src={colaborador.fotoUrl} alt={colaborador.nome} />
          ) : (
            <span>{colaborador.nome.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="dados-colaborador">
          <p><strong>Matrícula:</strong> {colaborador.matricula}</p>
          <p><strong>Idade:</strong> {colaborador.idade} anos</p>
          <p><strong>Local:</strong> {colaborador.local} — {colaborador.origem}</p>
          <p><strong>Cargo:</strong> {nomeCargo(colaborador.cargoId)}</p>
          <p><strong>Setor:</strong> {nomeSetor(colaborador.setorId)}</p>
          <p><strong>Unidade:</strong> {nomeUnidade(colaborador.unidadeId)}</p>
          <p><strong>Admissão:</strong> {colaborador.dataAdmissao}</p>
          {colaborador.dataDesligamento && (
            <p><strong>Desligamento:</strong> {colaborador.dataDesligamento}</p>
          )}
          <p>
            <strong>Status:</strong>{" "}
            <span className={`status-badge status-${colaborador.status}`}>
              {colaborador.status}
            </span>
          </p>
        </div>
      </div>

      {colaborador.status !== "desligado" && (
        <div className="acoes">
          <h2>Ações</h2>
          <div className="botoes-acao">
            {colaborador.status === "ativo" && (
              <button onClick={() => setAcao("afastar")}>Afastar</button>
            )}
            {colaborador.status === "afastado" && (
              <button onClick={() => setAcao("retornar")}>Retornar</button>
            )}
            <button onClick={() => setAcao("mudarCargo")}>Mudar cargo</button>
            <button onClick={() => setAcao("transferir")}>Transferir</button>
            <button className="btn-perigo" onClick={() => setAcao("demitir")}>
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

      <div className="historico">
        <h2>Histórico de movimentações</h2>
        {movimentacoesError && (
          <p>Erro ao carregar movimentações: {String(movimentacoesError)}</p>
        )}
        {movimentacoes?.length === 0 && <p>Nenhuma movimentação registrada.</p>}
        <ul>
          {movimentacoes?.map((m) => (
            <li key={m.id} className="item-movimentacao">
              <span className="mov-data">{m.data}</span>
              <span className="mov-tipo">{labelMovimentacao[m.tipo]}</span>
              {m.motivo && <span className="mov-motivo">{m.motivo}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// ─── Formulário dinâmico de ação ───────────────────────────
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

  return (
    <form onSubmit={handleSubmit} className="form-acao">
      <h3>
        {acao === "afastar" && "Afastar colaborador"}
        {acao === "retornar" && "Registrar retorno"}
        {acao === "mudarCargo" && "Mudar cargo"}
        {acao === "transferir" && "Transferir (unidade/setor)"}
        {acao === "demitir" && "Demitir colaborador"}
      </h3>

      {acao === "mudarCargo" && (
        <label>
          Novo cargo
          <select value={cargoId} onChange={(e) => setCargoId(e.target.value)} required>
            <option value="">Selecione</option>
            {cargos.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </label>
      )}

      {acao === "transferir" && (
        <>
          <label>
            Nova unidade
            <select value={unidadeId} onChange={(e) => setUnidadeId(e.target.value)} required>
              <option value="">Selecione</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
          </label>
          <label>
            Novo setor
            <select value={setorId} onChange={(e) => setSetorId(e.target.value)} required>
              <option value="">Selecione</option>
              {setores.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
          </label>
        </>
      )}

      <label>
        Data
        <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
      </label>

      {acao !== "retornar" && (
        <label>
          Motivo
          <input
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: licença médica, promoção..."
            required={acao === "afastar" || acao === "demitir"}
          />
        </label>
      )}

      <div className="botoes-form-acao">
        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Salvando..." : "Confirmar"}
        </button>
        <button type="button" onClick={onCancelar} className="btn-cancelar">
          Cancelar
        </button>
      </div>

      {mutation.error && (
        <p style={{ color: "red" }}>Erro: {String(mutation.error)}</p>
      )}
    </form>
  );
}