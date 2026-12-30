import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { TipoAdvertencia } from "@gestao/shared";
import { client } from "../lib/rpc";
import { getErrorMessage } from "../lib/errors";

interface ColaboradorOpcao {
  id: string;
  nome: string;
  matricula: string;
}

interface AdvertenciaEditando {
  id: string;
  tipo: TipoAdvertencia;
  data: string;
  motivo: string;
  descricao: string | null;
  documentoUrl: string | null;
  assinadoEm: string | null;
}

interface FormularioAdvertenciaProps {
  colaboradorId?: string;
  colaboradores?: ColaboradorOpcao[];
  advertenciaEditando?: AdvertenciaEditando;
  onSucesso: () => void;
  onCancelar: () => void;
}

export function FormularioAdvertencia({
  colaboradorId,
  colaboradores,
  advertenciaEditando,
  onSucesso,
  onCancelar,
}: FormularioAdvertenciaProps) {
  const [colaboradorSelecionado, setColaboradorSelecionado] = useState(
    colaboradorId ?? ""
  );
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
      const cid = colaboradorId ?? colaboradorSelecionado;
      return client.advertencia.registrar({ colaboradorId: cid, ...payload });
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
        {!colaboradorId && !advertenciaEditando && (
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-600">
              Colaborador
            </label>
            <select
              value={colaboradorSelecionado}
              onChange={(e) => setColaboradorSelecionado(e.target.value)}
              required
              className={inputClass}
            >
              <option value="">Selecione um colaborador</option>
              {(colaboradores ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} ({c.matricula})
                </option>
              ))}
            </select>
          </div>
        )}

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