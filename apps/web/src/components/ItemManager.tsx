import { formatarData } from "../lib/format";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2, Plus, Pencil, Check, X, Power } from "lucide-react";
import type { ItemInput, CategoriaItem, TipoItem } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";

const labelTipo: Record<TipoItem, string> = {
  epi: "EPI",
  fardamento: "Fardamento",
};

const labelCategoria: Record<CategoriaItem, string> = {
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

export function ItemManager() {
  const queryClient = useQueryClient();

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<TipoItem>("epi");
  const [categoria, setCategoria] = useState<CategoriaItem>("cabeca");
  const [ca, setCa] = useState("");
  const [caValidade, setCaValidade] = useState("");

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{
    nome: string;
    tipo: TipoItem;
    categoria: CategoriaItem;
    ca: string;
    caValidade: string;
  } | null>(null);

  const { data: itens, isLoading } = useQuery({
    queryKey: ["itens"],
    queryFn: () => client.item.listar(),
  });

  const criar = useMutation({
    mutationFn: (input: ItemInput) => client.item.criar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itens"] });
      setNome("");
      setCa("");
      setCaValidade("");
    },
  });

  const atualizar = useMutation({
    mutationFn: (input: ItemInput & { id: string }) =>
      client.item.atualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itens"] });
      setEditandoId(null);
      setEditForm(null);
    },
  });

  const alternarAtivo = useMutation({
    mutationFn: (input: { id: string; ativo: number }) =>
      client.item.atualizar(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itens"] });
    },
  });

  const excluir = useMutation({
    mutationFn: (id: string) => client.item.excluir({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["itens"] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nome.trim().length < 2) return;
    criar.mutate({
      nome: nome.trim(),
      tipo,
      categoria,
      ca: tipo === "epi" ? ca.trim() || undefined : undefined,
      caValidade: tipo === "epi" ? caValidade || undefined : undefined,
    });
  };

  const iniciarEdicao = (item: NonNullable<typeof itens>[number]) => {
    setEditandoId(item.id);
    setEditForm({
      nome: item.nome,
      tipo: item.tipo,
      categoria: item.categoria,
      ca: item.ca ?? "",
      caValidade: item.caValidade ?? "",
    });
  };

  const salvarEdicao = (id: string) => {
    if (!editForm || editForm.nome.trim().length < 2) return;
    atualizar.mutate({
      id,
      nome: editForm.nome.trim(),
      tipo: editForm.tipo,
      categoria: editForm.categoria,
      ca: editForm.tipo === "epi" ? editForm.ca.trim() || undefined : undefined,
      caValidade: editForm.tipo === "epi" ? editForm.caValidade || undefined : undefined,
    });
  };

  if (isLoading) return <p className="text-slate-500">Carregando...</p>;

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-800">
        Itens de EPI e fardamento
      </h2>

      {/* Formulário de criação */}
      <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">Nome</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Capacete de segurança"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Tipo</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoItem)}
              className={inputClass}
            >
              <option value="epi">EPI</option>
              <option value="fardamento">Fardamento</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Categoria</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaItem)}
              className={inputClass}
            >
              {(Object.keys(labelCategoria) as CategoriaItem[]).map((c) => (
                <option key={c} value={c}>
                  {labelCategoria[c]}
                </option>
              ))}
            </select>
          </div>
          {tipo === "epi" && (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">CA</label>
                <input
                  value={ca}
                  onChange={(e) => setCa(e.target.value)}
                  placeholder="Ex.: 12345"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">
                  Validade do CA
                </label>
                <input
                  type="date"
                  value={caValidade}
                  onChange={(e) => setCaValidade(e.target.value)}
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={criar.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus size={16} />
            Adicionar item
          </button>
        </div>
      </form>

      {criar.error && (
        <p className="text-sm text-red-600">{getErrorMessage(criar.error)}</p>
      )}

      {/* Lista */}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
        {itens?.map((item) => {
          const emEdicao = editandoId === item.id;
          return (
            <div key={item.id} className="px-4 py-3 text-sm">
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
                    <select
                      value={editForm.tipo}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          tipo: e.target.value as TipoItem,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="epi">EPI</option>
                      <option value="fardamento">Fardamento</option>
                    </select>
                    <select
                      value={editForm.categoria}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          categoria: e.target.value as CategoriaItem,
                        })
                      }
                      className={inputClass}
                    >
                      {(Object.keys(labelCategoria) as CategoriaItem[]).map((c) => (
                        <option key={c} value={c}>
                          {labelCategoria[c]}
                        </option>
                      ))}
                    </select>
                    {editForm.tipo === "epi" && (
                      <>
                        <input
                          value={editForm.ca}
                          onChange={(e) =>
                            setEditForm({ ...editForm, ca: e.target.value })
                          }
                          placeholder="CA"
                          className={inputClass}
                        />
                        <input
                          type="date"
                          value={editForm.caValidade}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              caValidade: e.target.value,
                            })
                          }
                          className={inputClass}
                        />
                      </>
                    )}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => salvarEdicao(item.id)}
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
                      {item.nome}{" "}
                      {item.ativo === 0 && (
                        <span className="ml-1 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          Inativo
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {labelTipo[item.tipo]} · {labelCategoria[item.categoria]}
                      {item.ca && ` · CA ${item.ca}`}
                      {item.caValidade && ` · Validade ${formatarData(item.caValidade)}`}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() =>
                        alternarAtivo.mutate({
                          id: item.id,
                          ativo: item.ativo === 1 ? 0 : 1,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      title={item.ativo === 1 ? "Desativar" : "Ativar"}
                    >
                      <Power size={13} />
                      {item.ativo === 1 ? "Desativar" : "Ativar"}
                    </button>
                    <button
                      onClick={() => iniciarEdicao(item)}
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                    >
                      <Pencil size={13} />
                      Editar
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Excluir "${item.nome}"?`)) {
                          excluir.mutate(item.id);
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
        {itens?.length === 0 && (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            Nenhum item cadastrado.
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