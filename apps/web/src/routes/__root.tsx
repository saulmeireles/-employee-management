import { createRootRoute, Outlet, Link } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: () => (
    <div style={{ padding: "2rem", fontFamily: "sans-serif" }}>
      <nav style={{ marginBottom: "1rem", display: "flex", gap: "1rem" }}>
        <Link to="/">Dashboard</Link>
        <Link to="/colaboradores">Colaboradores</Link>
        <Link to="/configuracoes">Configurações</Link>
      </nav>
      <Outlet />
    </div>
  ),
});