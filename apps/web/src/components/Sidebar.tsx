import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  Settings,
  BarChart3,
  UserCog,
  Building2,
  X,
  HardHat,
  FileText,
  GraduationCap,
  Palmtree,
  Megaphone,
} from "lucide-react";

interface SidebarProps {
  aberta: boolean;
  onFechar: () => void;
}

const itensMenu = [
  { to: "/", label: "Início", icon: LayoutDashboard },
  { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { to: "/colaboradores", label: "Colaboradores", icon: Users },
  { to: "/epis", label: "EPIs e Fardamentos", icon: HardHat },
  { to: "/documentos", label: "Documentos / ASO", icon: FileText },
  { to: "/treinamentos", label: "Treinamentos", icon: GraduationCap },
  { to: "/advertencias", label: "Advertências", icon: Megaphone },
  { to: "/ferias", label: "Férias", icon: Palmtree },
  { to: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

export function Sidebar({ aberta, onFechar }: SidebarProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const conteudo = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Cabeçalho */}
      <div className="flex items-center gap-2 border-b border-slate-800 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
          <Building2 size={18} />
        </div>
        <span className="text-base font-semibold tracking-tight">Gestão RH</span>
        <button
          onClick={onFechar}
          className="ml-auto rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          aria-label="Fechar menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Menu
        </p>
        <ul className="space-y-1">
          {itensMenu.map(({ to, label, icon: Icon }) => {
            const ativo =
              to === "/" ? pathname === "/" : pathname.startsWith(to);

            return (
              <li key={to}>
                <Link
                  to={to}
                  onClick={onFechar}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    ativo
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mb-2 mt-6 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Em breve
        </p>
        <ul className="space-y-1">
          <li className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500">
            <UserCog size={18} />
            Usuários
            <span className="ml-auto rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-400">
              Em breve
            </span>
          </li>
        </ul>
      </nav>

      {/* Rodapé */}
      <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
        Gestão de Pessoas
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 md:block">{conteudo}</aside>

      {aberta && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="w-64 shrink-0">{conteudo}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={onFechar}
            aria-label="Fechar menu"
          />
        </div>
      )}
    </>
  );
}