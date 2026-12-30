import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { signIn } from "../lib/auth-client";
import { Building2, Lock, Mail, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const { error } = await signIn.email({ email, password });
    setEnviando(false);
    if (error) {
      setErro(error.message ?? "Não foi possível entrar. Verifique suas credenciais.");
      return;
    }
    navigate({ to: "/" });
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Coluna de branding (esquerda) — oculta em mobile */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-900 p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #2563eb 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0ea5e9 0%, transparent 45%)",
          }}
        />
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
            <Building2 size={20} />
          </div>
          <span className="text-lg font-semibold tracking-tight">Gestão RH</span>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <h1 className="text-3xl font-bold leading-tight">
            Gestão de pessoas, EPIs, documentos e férias em um só lugar.
          </h1>
          <p className="text-sm text-slate-300">
            Centralize admissões, controle de EPIs e fardamentos, ASOs,
            treinamentos, advertências e férias — com histórico e alertas de
            vencimento.
          </p>
          <ul className="space-y-2 text-sm text-slate-300">
            <li>• Controle de EPIs e fardamentos com mapa visual</li>
            <li>• ASOs e treinamentos com validade e alertas</li>
            <li>• Férias, advertências e histórico completo</li>
            <li>• Relatórios em CSV</li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Gestão de Pessoas · {new Date().getFullYear()}
        </p>
      </div>

      {/* Coluna do formulário (direita) */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          {/* Logo em mobile */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Building2 size={18} />
            </div>
            <span className="text-base font-semibold text-slate-900">Gestão RH</span>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">Entrar</h2>
            <p className="text-sm text-slate-500">
              Informe suas credenciais para acessar o sistema.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">E-mail</label>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@empresa.com"
                  required
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Senha</label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          </div>

          {erro && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {enviando ? "Entrando..." : "Entrar"}
          </button>

          <p className="text-center text-xs text-slate-400">
            Acesso restrito à equipe de Gestão de Pessoas.
          </p>
        </form>
      </div>
    </div>
  );
}