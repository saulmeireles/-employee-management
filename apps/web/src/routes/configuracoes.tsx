import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { client } from "../lib/rpc";
import { CatalogoManager } from "../components/CatalogoManager";
import { ItemManager } from "../components/ItemManager";
import { RequisitosManager } from "../components/RequisitosManager";
import { TreinamentoManager } from "../components/TreinamentoManager";

export const Route = createFileRoute("/configuracoes")({
  component: Configuracoes,
});

type Aba =
  | "cargos"
  | "setores"
  | "unidades"
  | "itens"
  | "requisitos"
  | "treinamentos";

function Configuracoes() {
  const [aba, setAba] = useState<Aba>("cargos");

  const abas: { id: Aba; label: string }[] = [
    { id: "cargos", label: "Cargos" },
    { id: "setores", label: "Setores" },
    { id: "unidades", label: "Unidades" },
    { id: "itens", label: "Itens (EPI/Fardamento)" },
    { id: "requisitos", label: "Obrigatórios por setor" },
    { id: "treinamentos", label: "Treinamentos" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Configurações</h1>
        <p className="text-sm text-slate-500">
          Gerencie os catálogos utilizados nos cadastros.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {abas.map((a) => (
          <button
            key={a.id}
            onClick={() => setAba(a.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              aba === a.id
                ? "bg-blue-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {aba === "cargos" && (
          <CatalogoManager titulo="Cargos" queryKey="cargos" api={client.cargo} />
        )}
        {aba === "setores" && (
          <CatalogoManager titulo="Setores" queryKey="setores" api={client.setor} />
        )}
        {aba === "unidades" && (
          <CatalogoManager titulo="Unidades" queryKey="unidades" api={client.unidade} />
        )}
        {aba === "itens" && <ItemManager />}
        {aba === "requisitos" && <RequisitosManager />}
        {aba === "treinamentos" && <TreinamentoManager />}
      </div>
    </div>
  );
}