import { useState } from "react";

type UploadFotoProps = {
  value?: string | null;
  onChange: (url: string) => void;
  erro?: string;
  labelClassName?: string;
  onEnviandoChange?: (enviando: boolean) => void;
};

export function UploadFoto({
  value,
  onChange,
  erro,
  labelClassName = "text-xs font-medium text-slate-600",
  onEnviandoChange,
}: UploadFotoProps) {
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState<string | null>(null);

  function definirEnviando(estado: boolean) {
    setEnviando(estado);
    onEnviandoChange?.(estado);
  }

  async function enviarFoto(file: File) {
    setErroUpload(null);
    definirEnviando(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const resp = await fetch("/upload/foto", { method: "POST", body: form });
      const json: { url?: string; error?: string } = await resp.json();
      if (!resp.ok || !json.url) {
        setErroUpload(json?.error ?? "Falha no upload.");
        return;
      }
      onChange(json.url);
    } catch {
      setErroUpload("Falha de rede no upload.");
    } finally {
      definirEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <label className={labelClassName}>
        Foto (JPEG ou PNG — até 5 MB, opcional)
      </label>
      <input
        type="file"
        accept="image/jpeg,image/png"
        disabled={enviando}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void enviarFoto(f);
        }}
        className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200 disabled:opacity-60"
      />
      {enviando && <p className="text-xs text-slate-500">Enviando...</p>}
      {(erroUpload || erro) && (
        <p className="text-xs text-red-600">{erroUpload ?? erro}</p>
      )}
      {value && (
        <div className="mt-1 flex items-center gap-3">
          <img
            src={value}
            alt="Prévia da foto"
            className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover"
          />
          <p className="text-xs text-green-700">
            Foto enviada:{" "}
            <a
              href={value}
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              abrir arquivo
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
