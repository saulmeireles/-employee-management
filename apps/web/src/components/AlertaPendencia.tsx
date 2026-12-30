import { Link } from "@tanstack/react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";

interface AlertaPendenciaProps {
  icone: LucideIcon;
  texto: string;
  contagem: number;
  para: string;
  severidade?: "critico" | "atencao";
}

export function AlertaPendencia({
  icone: Icone,
  texto,
  contagem,
  para,
  severidade = "atencao",
}: AlertaPendenciaProps) {
  if (contagem <= 0) return null;

  const critico = severidade === "critico";

  return (
    <Link
      to={para}
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
        critico
          ? "border-red-200 bg-red-50 text-red-800 hover:bg-red-100"
          : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
      }`}
    >
      <Icone size={18} className={critico ? "text-red-600" : "text-amber-600"} />
      <span className="flex-1">{texto}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
          critico
            ? "bg-red-200 text-red-800"
            : "bg-amber-200 text-amber-800"
        }`}
      >
        {contagem}
      </span>
      <ChevronRight size={16} className="opacity-60" />
    </Link>
  );
}