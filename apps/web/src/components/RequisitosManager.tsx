import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";

const labelTipo: Record<string, string> = {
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

export function RequisitosManager() {
  const queryClient = useQueryClient();
  const [setorId, setSetorId] = useState("");
  const [selecionados, setSelecionados] = useState<string[]>([]);

  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });

  const { data: itens } = useQuery({
    queryKey: ["itens"],
    queryFn: () => client.item.listar(),
  });

  const { data: requisitos, isLoading: carregandoReq } = useQuery({
    queryKey: ["requisitos", setorId],
    queryFn: () => client.requisito.listarPorSetor({ setorId }),
    enabled: setorId !== "",
  });

  useEffect(() => {
    if (requisitos) {
      setSelecionados(requisitos.map((r) => r.itemId));
    }
  }, [requisitos]);

  const salvar = useMutation({
    mutationFn: () =>
      client.requisito.definirDoSetor({ setorId, itemIds: selecionados }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requisitos", setorId] });
    },
  });

  const toggle = (itemId: string) => {
    setSelecionados((atual) =>
      atual.includes(itemId)
        ? atual.filter((id) => id !== itemId)
        : [...atual, itemId]
    );
  };

  const itensAtivos = (itens ?? []).filter((i) => i.ativo === 1);

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-800">
        Obrigatórios por setor
      </h2>
      <p className="text-sm text-slate-500">
        Selecione um setor e marque os itens obrigatórios. O mapa de EPIs do
        colaborador marcará como ausente apenas o que for obrigatório do setor.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-slate-700">Setor:</label>
        <select
          value={setorId}
          onChange={(e) => {
            setSetorId(e.target.value);
            setSelecionados([]);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="">Selecione um setor</option>
          {setores?.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome}
            </option>
          ))}
        </select>
      </div>

      {!setorId && (
        <p className="text-sm text-slate-400">
          Escolha um setor para configurar os itens obrigatórios.
        </p>
      )}

      {setorId && carregandoReq && (
        <p className="text-sm text-slate-500">Carregando requisitos...</p>
      )}

      {setorId && !carregandoReq && (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {itensAtivos.map((item) => {
              const marcado = selecionados.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    marcado
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={marcado}
                    onChange={() => toggle(item.id)}
                    className="mt-0.5 h-4 w-4 accent-blue-600"
                  />
                  <div>
                    <p className="font-medium text-slate-800">{item.nome}</p>
                    <p className="text-xs text-slate-500">
                      {labelTipo[item.tipo] ?? item.tipo} ·{" "}
                      {labelCategoria[item.categoria] ?? item.categoria}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3">
            {salvar.error && (
              <p className="text-sm text-red-600">
                {getErrorMessage(salvar.error)}
              </p>
            )}
            <button
              onClick={() => salvar.mutate()}
              disabled={salvar.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Save size={16} />
              {salvar.isPending ? "Salvando..." : "Salvar obrigatórios"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}