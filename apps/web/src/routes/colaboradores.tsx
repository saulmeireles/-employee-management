import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/colaboradores")({
  component: () => <Outlet />,
});