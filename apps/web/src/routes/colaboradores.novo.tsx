import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { colaboradorSchema, type ColaboradorInput } from "@gestao/shared";
import { client } from "../lib/rpc";

export const Route = createFileRoute("/colaboradores/novo")({
  component: NovaAdmissao,
});

function NovaAdmissao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: cargos } = useQuery({ queryKey: ["cargos"], queryFn: () => client.cargo.listar() });
  const { data: setores } = useQuery({ queryKey: ["setores"], queryFn: () => client.setor.listar() });
  const { data: unidades } = useQuery({ queryKey: ["unidades"], queryFn: () => client.unidade.listar() });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ColaboradorInput>({
    resolver: zodResolver(colaboradorSchema),
    defaultValues: {
      matricula: "",
      nome: "",
      idade: 25,
      local: "",
      origem: "",
      fotoUrl: "",
      cargoId: "",
      setorId: "",
      unidadeId: "",
      dataAdmissao: new Date().toISOString().split("T")[0],
      status: "ativo",
    },
  });

  const criar = useMutation({
    mutationFn: (data: ColaboradorInput) => client.colaborador.criar(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      navigate({ to: "/colaboradores" });
    },
  });

  return (
    <div>
      <h1>Nova Admissão</h1>
      <form onSubmit={handleSubmit((data) => criar.mutate(data))} className="form-admissao">
        <label>
          Matrícula
          <input {...register("matricula")} placeholder="Ex.: MAT-004" />
          {errors.matricula && <span>{errors.matricula.message}</span>}
        </label>

        <label>
          Nome completo
          <input {...register("nome")} placeholder="Nome do colaborador" />
          {errors.nome && <span>{errors.nome.message}</span>}
        </label>

        <label>
          Idade
          <input type="number" {...register("idade", { valueAsNumber: true })} />
          {errors.idade && <span>{errors.idade.message}</span>}
        </label>

        <label>
          Cidade (Local)
          <input {...register("local")} placeholder="Ex.: São Luís" />
          {errors.local && <span>{errors.local.message}</span>}
        </label>

        <label>
          Estado (Origem)
          <input {...register("origem")} placeholder="Ex.: MA" />
          {errors.origem && <span>{errors.origem.message}</span>}
        </label>

        <label>
          URL da foto (opcional)
          <input {...register("fotoUrl")} placeholder="https://..." />
          {errors.fotoUrl && <span>{errors.fotoUrl.message}</span>}
        </label>

        <label>
          Cargo
          <select {...register("cargoId")}>
            <option value="">Selecione um cargo</option>
            {cargos?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          {errors.cargoId && <span>{errors.cargoId.message}</span>}
        </label>

        <label>
          Setor
          <select {...register("setorId")}>
            <option value="">Selecione um setor</option>
            {setores?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </select>
          {errors.setorId && <span>{errors.setorId.message}</span>}
        </label>

        <label>
          Unidade
          <select {...register("unidadeId")}>
            <option value="">Selecione uma unidade</option>
            {unidades?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
          {errors.unidadeId && <span>{errors.unidadeId.message}</span>}
        </label>

        <label>
          Data de admissão
          <input type="date" {...register("dataAdmissao")} />
          {errors.dataAdmissao && <span>{errors.dataAdmissao.message}</span>}
        </label>

        <button type="submit" disabled={criar.isPending}>
          {criar.isPending ? "Salvando..." : "Admitir Colaborador"}
        </button>

        {criar.error && (
          <p style={{ color: "red" }}>Erro: {String(criar.error)}</p>
        )}
      </form>
    </div>
  );
}