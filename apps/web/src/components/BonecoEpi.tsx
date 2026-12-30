import {
  HardHat,
  Glasses,
  Hand,
  Footprints,
  Shield,
  Ear,
  Wind,
  Shirt,
} from "lucide-react";

export type StatusCategoria =
  | "ok"
  | "vencendo"
  | "vencido"
  | "ausente"
  | "sem_dado";

export type CategoriaHotspot =
  | "cabeca"
  | "olhos"
  | "auditivo"
  | "respiratorio"
  | "corpo"
  | "maos"
  | "pes"
  | "fardamento";

interface Props {
  statusPorHotspot: Partial<Record<CategoriaHotspot, StatusCategoria>>;
  hotspotSelecionado: CategoriaHotspot | null;
  onSelecionarHotspot: (hotspot: CategoriaHotspot) => void;
  /** Caminho da imagem do perfil (ex.: "/ppe-fem.png"). Se ausente, mostra só os cards. */
  imagem?: string;
  /** Texto alternativo da imagem (ex.: nome do colaborador). */
  imagemAlt?: string;
}

const cores: Record<StatusCategoria, string> = {
  ok: "#16a34a",
  vencendo: "#eab308",
  vencido: "#dc2626",
  ausente: "#f87171",
  sem_dado: "#94a3b8",
};

const badgeStatus: Record<StatusCategoria, string> = {
  ok: "bg-green-100 text-green-700",
  vencendo: "bg-yellow-100 text-yellow-700",
  vencido: "bg-red-100 text-red-700",
  ausente: "bg-red-50 text-red-600",
  sem_dado: "bg-slate-100 text-slate-600",
};

const labelStatus: Record<StatusCategoria, string> = {
  ok: "Em dia",
  vencendo: "Vence em breve",
  vencido: "Vencido",
  ausente: "Ausente",
  sem_dado: "Sem item",
};

const categoriasCards: {
  id: CategoriaHotspot;
  label: string;
  icon: typeof HardHat;
}[] = [
  { id: "cabeca", label: "Cabeça", icon: HardHat },
  { id: "olhos", label: "Olhos", icon: Glasses },
  { id: "auditivo", label: "Auditivo", icon: Ear },
  { id: "respiratorio", label: "Respiratório", icon: Wind },
  { id: "corpo", label: "Tronco", icon: Shield },
  { id: "fardamento", label: "Fardamento", icon: Shirt },
  { id: "maos", label: "Mãos", icon: Hand },
  { id: "pes", label: "Pés", icon: Footprints },
];

export function BonecoEpi({
  statusPorHotspot,
  hotspotSelecionado,
  onSelecionarHotspot,
  imagem,
  imagemAlt,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
      {/* Imagem do perfil (sem pontos sobrepostos) */}
      {imagem && (
        <div className="flex flex-col items-center">
          <div className="relative h-[440px] w-full max-w-[300px]">
            <img
              src={imagem}
              alt={imagemAlt ?? "Trabalhador com EPIs"}
              className="h-full w-full object-contain"
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Imagem ilustrativa do perfil (gênero × setor)
          </p>
        </div>
      )}

      {/* Quadro de status por categoria */}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categoriasCards.map((c) => {
            const status = statusPorHotspot[c.id] ?? "sem_dado";
            const selecionado = hotspotSelecionado === c.id;
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelecionarHotspot(c.id)}
                className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors ${
                  selecionado
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={18} className="text-slate-500" />
                  <span className="text-sm font-semibold text-slate-800">
                    {c.label}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeStatus[status]}`}
                >
                  {labelStatus[status]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legenda melhorada */}
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Legenda
          </p>
          <div className="flex flex-wrap gap-2">
            <Legenda cor={cores.ok} texto="Em dia" />
            <Legenda cor={cores.vencendo} texto="Vence em breve" />
            <Legenda cor={cores.vencido} texto="Vencido" />
            <Legenda cor={cores.ausente} texto="Ausente" />
            <Legenda cor={cores.sem_dado} texto="Sem item" />
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            <strong>Ausente</strong> = item obrigatório do setor ainda não
            entregue. <strong>Sem item</strong> = não há obrigatoriedade nem
            entrega para a categoria.
          </p>
        </div>
      </div>
    </div>
  );
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700">
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: cor }}
      />
      {texto}
    </span>
  );
}