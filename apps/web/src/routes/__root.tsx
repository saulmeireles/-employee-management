import { useState } from "react";
import {
  createRootRoute,
  Outlet,
  useRouterState,
  redirect,
} from "@tanstack/react-router";
import { Menu, LogOut } from "lucide-react";
import { Sidebar } from "../components/Sidebar";
import { authClient, signOut } from "../lib/auth-client";

export const Route = createRootRoute({
  async beforeLoad({ location }) {
    if (location.pathname === "/login") return;
    const { data: session } = await authClient.getSession();
    if (!session) {
      throw redirect({ to: "/login" });
    }
  },
  component: RootLayout,
});

const titulosRotas: Record<string, string> = {
  "/": "Dashboard",
  "/colaboradores": "Colaboradores",
  "/colaboradores/novo": "Nova Admissão",
  "/epis": "EPIs e Fardamentos",
  "/documentos": "Documentos / ASO",
  "/treinamentos": "Treinamentos",
  "/ferias": "Férias",
  "/relatorios": "Relatórios",
  "/configuracoes": "Configurações",
  "/login": "Login",
};

function RootLayout() {
  const [menuAberto, setMenuAberto] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Tela de login: layout limpo, sem sidebar/topbar
  if (pathname === "/login") {
    return <Outlet />;
  }

  const titulo =
    titulosRotas[pathname] ??
    (pathname.startsWith("/colaboradores/")
      ? "Detalhe do Colaborador"
      : "Gestão RH");

  async function handleLogout() {
    await signOut();
    window.location.href = "/login";
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar aberta={menuAberto} onFechar={() => setMenuAberto(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuAberto(true)}
              className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
              aria-label="Abrir menu"
            >
              <Menu size={20} />
            </button>
            <h2 className="text-base font-semibold text-slate-800">
              {titulo}
            </h2>
          </div>

          <button
            onClick={handleLogout}
            className="flex h-9 items-center gap-1.5 rounded-full bg-slate-100 px-3 text-slate-600 hover:bg-slate-200"
            aria-label="Sair"
          >
            <LogOut size={16} />
            <span className="text-xs font-medium">Sair</span>
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}