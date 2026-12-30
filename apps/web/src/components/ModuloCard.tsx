import { Link } from "@tanstack/react-router";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

interface AtalhoModulo {
  label: string;
  para: string;
}

interface ModuloCardProps {
  titulo: string;
  icone: LucideIcon;
  contagem?: number;
  unidade?: string;
  atalhos: AtalhoModulo[];
  para: string;
}

export function ModuloCard({
  titulo,
  icone: Icone,
  contagem,
  unidade,
  atalhos,
  para,
}: ModuloCardProps) {
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm transition-colors hover:border-slate-300">
      <Link
        to={para}
        className="flex items-start gap-3 border-b border-slate-100 p-4 hover:bg-slate-50"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <Icone size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-800">{titulo}</p>
          {typeof contagem === "number" && (
            <p className="text-xs text-slate-500">
              {contagem} {unidade ?? "registros"}
            </p>
          )}
        </div>
        <ArrowUpRight size={16} className="mt-0.5 shrink-0 text-slate-400" />
      </Link>

      <ul className="flex-1 space-y-1 p-3">
        {atalhos.map((a) => (
          <li key={a.para + a.label}>
            <Link
              to={a.para}
              className="block rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-50 hover:text-blue-600"
            >
              {a.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}