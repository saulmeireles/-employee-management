import type { CategoriaItem } from "@gestao/shared";

export type StatusCategoria = "ok" | "vencendo" | "vencido" | "ausente" | "sem_dado";

interface Props {
  statusPorCategoria: Partial<Record<CategoriaItem, StatusCategoria>>;
  categoriaSelecionada: CategoriaItem | null;
  onSelecionarCategoria: (categoria: CategoriaItem) => void;
}

const cores: Record<StatusCategoria, string> = {
  ok: "#16a34a",
  vencendo: "#eab308",
  vencido: "#dc2626",
  ausente: "#f87171",
  sem_dado: "#cbd5e1",
};

interface Hotspot {
  categoria: CategoriaItem;
  x: number;
  y: number;
  label: string;
}

const hotspots: Hotspot[] = [
  { categoria: "cabeca", x: 110, y: 34, label: "Cabeça (capacete)" },
  { categoria: "olhos", x: 96, y: 62, label: "Olhos (óculos)" },
  { categoria: "auditivo", x: 124, y: 62, label: "Auditivo (protetor)" },
  { categoria: "respiratorio", x: 110, y: 84, label: "Respiratório (máscara)" },
  { categoria: "corpo", x: 110, y: 150, label: "Corpo (colete)" },
  { categoria: "maos", x: 48, y: 205, label: "Mãos (luvas)" },
  { categoria: "pes", x: 90, y: 384, label: "Pés (botas)" },
];

export function BonecoEpi({
  statusPorCategoria,
  categoriaSelecionada,
  onSelecionarCategoria,
}: Props) {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 220 430"
        className="h-[380px] w-auto"
        role="img"
        aria-label="Mapa de EPIs do colaborador"
      >
        {/* Silhueta */}
        {/* Cabeça */}
        <ellipse cx="110" cy="60" rx="34" ry="38" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        {/* Pescoço */}
        <rect x="100" y="94" width="20" height="14" fill="#e2e8f0" />
        {/* Tronco */}
        <path
          d="M78 108 Q110 96 142 108 L146 236 Q110 248 74 236 Z"
          fill="#e2e8f0"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        {/* Braços */}
        <rect x="40" y="112" width="28" height="128" rx="14" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="152" y="112" width="28" height="128" rx="14" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        {/* Mãos */}
        <circle cx="54" cy="250" r="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="166" cy="250" r="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        {/* Pernas */}
        <rect x="82" y="244" width="24" height="144" rx="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="114" y="244" width="24" height="144" rx="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        {/* Pés */}
        <rect x="76" y="386" width="36" height="18" rx="9" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
        <rect x="108" y="386" width="36" height="18" rx="9" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />

        {/* Hotspots */}
        {hotspots.map((h) => {
          const status = statusPorCategoria[h.categoria] ?? "sem_dado";
          const selecionado = categoriaSelecionada === h.categoria;
          return (
            <g
              key={h.categoria}
              onClick={() => onSelecionarCategoria(h.categoria)}
              style={{ cursor: "pointer" }}
            >
              {selecionado && (
                <circle
                  cx={h.x}
                  cy={h.y}
                  r={14}
                  fill={cores[status]}
                  opacity={0.25}
                />
              )}
              <circle
                cx={h.x}
                cy={h.y}
                r={selecionado ? 10 : 8}
                fill={cores[status]}
                stroke={selecionado ? "#0f172a" : "white"}
                strokeWidth={selecionado ? 3 : 2}
              />
              <title>{h.label}</title>
            </g>
          );
        })}
      </svg>

      {/* Legenda */}
      <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs text-slate-600">
        <Legenda cor={cores.ok} texto="Em dia" />
        <Legenda cor={cores.vencendo} texto="Vence em breve" />
        <Legenda cor={cores.vencido} texto="Vencido" />
        <Legenda cor={cores.ausente} texto="Ausente" />
        <Legenda cor={cores.sem_dado} texto="Sem item" />
      </div>
    </div>
  );
}

function Legenda({ cor, texto }: { cor: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-3 w-3 rounded-full"
        style={{ backgroundColor: cor }}
      />
      {texto}
    </span>
  );
}