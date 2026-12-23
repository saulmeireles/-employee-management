import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { client } from "../lib/rpc";
import { CatalogoManager } from "../components/CatalogoManager";

export const Route = createFileRoute("/configuracoes")({
  component: Configuracoes,
});

type Aba = "cargos" | "setores" | "unidades";

function Configuracoes() {
  const [aba, setAba] = useState<Aba>("cargos");

  return (
    <div>
      <h1>Configurações</h1>

      <div className="abas">
        <button
          className={aba === "cargos" ? "ativa" : ""}
          onClick={() => setAba("cargos")}
        >
          Cargos
        </button>
        <button
          className={aba === "setores" ? "ativa" : ""}
          onClick={() => setAba("setores")}
        >
          Setores
        </button>
        <button
          className={aba === "unidades" ? "ativa" : ""}
          onClick={() => setAba("unidades")}
        >
          Unidades
        </button>
      </div>

      {aba === "cargos" && (
        <CatalogoManager
          titulo="Cargos"
          queryKey="cargos"
          api={client.cargo}
        />
      )}
      {aba === "setores" && (
        <CatalogoManager
          titulo="Setores"
          queryKey="setores"
          api={client.setor}
        />
      )}
      {aba === "unidades" && (
        <CatalogoManager
          titulo="Unidades"
          queryKey="unidades"
          api={client.unidade}
        />
      )}
    </div>
  );
}