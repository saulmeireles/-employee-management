import type { CategoriaItem } from "@gestao/shared";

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
}

const cores: Record<StatusCategoria, string> = {
  ok: "#16a34a",
  vencendo: "#eab308",
  vencido: "#dc2626",
  ausente: "#f87171",
  sem_dado: "#cbd5e1",
};

interface HotspotDef {
  id: CategoriaHotspot;
  x: number;
  y: number;
  label: string;
  titulo: string;
  lado: "esquerda" | "direita";
  labelY: number;
}

// Boneco centrado em x = 160 (viewBox 320x430)
const hotspots: HotspotDef[] = [
  { id: "cabeca", x: 160, y: 34, label: "Capacete", titulo: "Cabeça (capacete)", lado: "direita", labelY: 26 },
  { id: "olhos", x: 146, y: 62, label: "Óculos", titulo: "Olhos (óculos)", lado: "esquerda", labelY: 62 },
  { id: "auditivo", x: 174, y: 62, label: "Protetor", titulo: "Auditivo (protetor)", lado: "direita", labelY: 62 },
  { id: "respiratorio", x: 160, y: 84, label: "Máscara", titulo: "Respiratório (máscara)", lado: "esquerda", labelY: 92 },
  { id: "corpo", x: 160, y: 150, label: "Colete", titulo: "Tronco (colete)", lado: "direita", labelY: 150 },
  { id: "fardamento", x: 160, y: 190, label: "Fardamento", titulo: "Fardamento (camisa/calça)", lado: "esquerda", labelY: 190 },
  { id: "maos", x: 98, y: 210, label: "Luvas", titulo: "Mãos (luvas)", lado: "esquerda", labelY: 238 },
  { id: "pes", x: 140, y: 384, label: "Botas", titulo: "Pés (botas)", lado: "direita", labelY: 384 },
];

const LABEL_X_ESQ = 8;
const LABEL_X_DIR = 312;

export function BonecoEpi({
  statusPorHotspot,
  hotspotSelecionado,
  onSelecionarHotspot,
}: Props) {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 320 430"
        className="h-[420px] w-auto"
        role="img"
        aria-label="Mapa de EPIs do colaborador"
      >
        {/* Silhueta (centro x = 160) */}
        <ellipse cx="160" cy="60" rx="34" ry="38" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="150" y="94" width="20" height="14" fill="#e2e8f0" />
        <path
          d="M128 108 Q160 96 192 108 L196 236 Q160 248 124 236 Z"
          fill="#e2e8f0"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        <rect x="90" y="112" width="28" height="128" rx="14" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="202" y="112" width="28" height="128" rx="14" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="104" cy="250" r="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <circle cx="216" cy="250" r="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="132" y="244" width="24" height="144" rx="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="164" y="244" width="24" height="144" rx="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
        <rect x="126" y="386" width="36" height="18" rx="9" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />
        <rect x="158" y="386" width="36" height="18" rx="9" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="2" />

        {/* Leader lines e rótulos */}
        {hotspots.map((h) => {
          const status = statusPorHotspot[h.id] ?? "sem_dado";
          const selecionado = hotspotSelecionado === h.id;
          const labelX = h.lado === "esquerda" ? LABEL_X_ESQ : LABEL_X_DIR;
          const textoAncora = h.lado === "esquerda" ? "start" : "end";
          const linhaX = h.lado === "esquerda" ? h.x - 14 : h.x + 14;

          return (
            <g key={h.id}>
              <line
                x1={linhaX}
                y1={h.y}
                x2={labelX}
                y2={h.labelY}
                stroke={cores[status]}
                strokeWidth={1.5}
                strokeDasharray="3 3"
                opacity={0.7}
              />
              <text
                x={h.lado === "esquerda" ? labelX + 2 : labelX - 2}
                y={h.labelY + 4}
                textAnchor={textoAncora}
                fontSize="10"
                fontWeight={selecionado ? 700 : 500}
                fill={selecionado ? "#0f172a" : "#334155"}
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {h.label}
              </text>
            </g>
          );
        })}

        {/* Hotspots clicáveis */}
        {hotspots.map((h) => {
          const status = statusPorHotspot[h.id] ?? "sem_dado";
          const selecionado = hotspotSelecionado === h.id;
          return (
            <g
              key={`ponto-${h.id}`}
              onClick={() => onSelecionarHotspot(h.id)}
              style={{ cursor: "pointer" }}
            >
              {selecionado && (
                <circle cx={h.x} cy={h.y} r={15} fill={cores[status]} opacity={0.25} />
              )}
              <circle
                cx={h.x}
                cy={h.y}
                r={selecionado ? 10 : 8}
                fill={cores[status]}
                stroke={selecionado ? "#0f172a" : "white"}
                strokeWidth={selecionado ? 3 : 2}
              />
              <title>{h.titulo}</title>
            </g>
          );
        })}
      </svg>

      {/* Legenda */}
      <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs text-slate-600">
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