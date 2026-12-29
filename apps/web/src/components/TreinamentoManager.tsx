import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Plus, Pencil, Check, X, Power } from "lucide-react";
import type { Treinamento, TreinamentoInput } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";

type FormTreinamento = {
  nome: string;
  norma: string;
  validadeMeses: string;
  cargaHoraria: string;
};

const formVazio: FormTreinamento = {
  nome: "",
  norma: "",
  validadeMeses: "",
  cargaHoraria: "",
};

function paraInput(form: FormTreinamento): TreinamentoInput {
  return {
    nome: form.nome.trim(),
    norma: form.norma.trim() || null,
    validadeMeses: form.validadeMeses ? Number(form.validadeMeses) : null,
    cargaHoraria: form.cargaHoraria ? Number(form.cargaHoraria) : null,
  };
}

function deTreinamento(t: Treinamento): FormTreinamento {
  return {
    nome: t.nome,
    norma: t.norma ?? "",
    validadeMeses: t.validadeMeses ? String(t.validadeMeses) : "",
    cargaHoraria: t.cargaHoraria ? String(t.cargaHoraria) : "",
  };
}

export function TreinamentoManager() {
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormTreinamento>(formVazio);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormTreinamento | null>(null);

  const { data: treinamentos, isLoading } = useQuery({
    queryKey: ["treinamentos"],
    queryFn: () => client.treinamento.listar(),
  });

  const criar = useMutation({
    mutationFn: (input: TreinamentoInput) => client.treinamento.criar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["treinamentos"] });
      setForm(formVazio);
    },
  });

  const atualizar = useMutation({
    mutationFn: (input: TreinamentoInput & { id: string }) =>
      client.treinamento.atualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["treinamentos"] });
      setEditandoId(null);
      setEditForm(null);
    },
  });

  const alternarAtivo = useMutation({
    mutationFn: (input: { id: string; ativo: number }) =>
      client.treinamento.atualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["treinamentos"] });
    },
  });

  const excluir = useMutation({
    mutationFn: (id: string) => client.treinamento.excluir({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["treinamentos"] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.nome.trim().length < 2) return;
    criar.mutate(paraInput(form));
  };

  const salvarEdicao = (id: string) => {
    if (!editForm || editForm.nome.trim().length < 2) return;
    atualizar.mutate({ id, ...paraInput(editForm) });
  };

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-800">
        Treinamentos e certificações
      </h2>

      {/* Formulário de criação */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">Nome</label>
            <input
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex.: Trabalho em altura"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">
              Norma (opcional)
            </label>
            <input
              value={form.norma}
              onChange={(e) => setForm({ ...form, norma: e.target.value })}
              placeholder="Ex.: NR-35"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">
              Validade (meses)
            </label>
            <input
              type="number"
              min={1}
              value={form.validadeMeses}
              onChange={(e) =>
                setForm({ ...form, validadeMeses: e.target.value })
              }
              placeholder="Ex.: 24"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">
              Carga horária (opcional)
            </label>
            <input
              type="number"
              min={1}
              value={form.cargaHoraria}
              onChange={(e) => setForm({ ...form, cargaHoraria: e.target.value })}
              placeholder="Ex.: 8"
              className={inputClass}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={criar.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus size={16} />
            Adicionar treinamento
          </button>
        </div>
      </form>

      {criar.error && (
        <p className="text-sm text-red-600">{getErrorMessage(criar.error)}</p>
      )}

      {/* Lista */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
        {treinamentos?.map((t) => {
          const emEdicao = editandoId === t.id;
          return (
            <div key={t.id} className="px-4 py-3 text-sm">
              {emEdicao && editForm ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <input
                        value={editForm.nome}
                        onChange={(e) =>
                          setEditForm({ ...editForm, nome: e.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        value={editForm.norma}
                        onChange={(e) =>
                          setEditForm({ ...editForm, norma: e.target.value })
                        }
                        placeholder="Norma"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        type="number"
                        min={1}
                        value={editForm.validadeMeses}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            validadeMeses: e.target.value,
                          })
                        }
                        placeholder="Validade (meses)"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <input
                        type="number"
                        min={1}
                        value={editForm.cargaHoraria}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            cargaHoraria: e.target.value,
                          })
                        }
                        placeholder="Carga horária"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => salvarEdicao(t.id)}
                      disabled={atualizar.isPending}
                      className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                    >
                      <Check size={14} />
                      Salvar
                    </button>
                    <button
                      onClick={() => {
                        setEditandoId(null);
                        setEditForm(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-300"
                    >
                      <X size={14} />
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-800">
                      {t.nome}{" "}
                      {t.norma && (
                        <span className="ml-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700">
                          {t.norma}
                        </span>
                      )}{" "}
                      {t.ativo === 0 && (
                        <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          Inativo
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.validadeMeses
                        ? `Reciclagem a cada ${t.validadeMeses} meses`
                        : "Sem validade"}
                      {" · "}
                      {t.cargaHoraria
                        ? `${t.cargaHoraria} h`
                        : "Carga horária não informada"}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() =>
                        alternarAtivo.mutate({
                          id: t.id,
                          ativo: t.ativo === 1 ? 0 : 1,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      title={t.ativo === 1 ? "Desativar" : "Ativar"}
                    >
                      <Power size={13} />
                      {t.ativo === 1 ? "Desativar" : "Ativar"}
                    </button>
                    <button
                      onClick={() => {
                        setEditandoId(t.id);
                        setEditForm(deTreinamento(t));
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                    >
                      <Pencil size={13} />
                      Editar
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Excluir "${t.nome}"?`)) {
                          excluir.mutate(t.id);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={13} />
                      Excluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {treinamentos?.length === 0 && (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            Nenhum treinamento cadastrado.
          </div>
        )}
      </div>

      {(atualizar.error || alternarAtivo.error || excluir.error) && (
        <p className="text-sm text-red-600">
          {getErrorMessage(
            atualizar.error ?? alternarAtivo.error ?? excluir.error
          )}
        </p>
      )}
    </div>
  );
}
