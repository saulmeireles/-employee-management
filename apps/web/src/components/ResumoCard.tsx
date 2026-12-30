import type { LucideIcon } from "lucide-react";

interface ResumoCardProps {
  titulo: string;
  valor: string | number;
  subtitulo?: string;
  corBorda?: string; // ex.: "border-t-blue-500"
  icone?: LucideIcon;
}

export function ResumoCard({
  titulo,
  valor,
  subtitulo,
  corBorda = "border-t-blue-500",
  icone: Icone,
}: ResumoCardProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200 border-t-4 ${corBorda} bg-white p-5 shadow-sm`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-3xl font-bold text-slate-900">{valor}</p>
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
            {titulo}
          </p>
        </div>
        {Icone && <Icone size={20} className="text-slate-400" />}
      </div>
      {subtitulo && (
        <p className="mt-2 text-xs text-slate-500">{subtitulo}</p>
      )}
    </div>
  );
}