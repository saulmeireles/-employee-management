import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { colaboradorSchema, type ColaboradorInput } from "@gestao/shared";
import { client } from "../lib/rpc";

export const Route = createFileRoute("/colaboradores/$id")({
  component: EditarColaborador,
});

function EditarColaborador() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: colaborador, isLoading } = useQuery({
    queryKey: ["colaborador", id],
    queryFn: () => client.colaborador.obter({ id }),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ColaboradorInput>({
    resolver: zodResolver(colaboradorSchema),
    values: colaborador,
  });

  const atualizar = useMutation({
    mutationFn: (data: ColaboradorInput) =>
      client.colaborador.atualizar({ id, ...data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      queryClient.invalidateQueries({ queryKey: ["colaborador", id] });
      navigate({ to: "/" });
    },
  });

  if (isLoading) return <p>Carregando...</p>;
  if (!colaborador) return <p>Colaborador não encontrado.</p>;

  return (
    <div>
      <h1>Editar Colaborador</h1>
      <form onSubmit={handleSubmit((data) => atualizar.mutate(data))}>
        <input {...register("nome")} placeholder="Nome" />
        {errors.nome && <span>{errors.nome.message}</span>}

        <input
          type="number"
          {...register("idade", { valueAsNumber: true })}
          placeholder="Idade"
        />
        {errors.idade && <span>{errors.idade.message}</span>}

        <input {...register("endereco")} placeholder="Endereço" />
        {errors.endereco && <span>{errors.endereco.message}</span>}

        <input {...register("funcao")} placeholder="Função" />
        {errors.funcao && <span>{errors.funcao.message}</span>}

        <select {...register("status")}>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
          <option value="afastado">Afastado</option>
        </select>

        <button type="submit" disabled={atualizar.isPending}>
          {atualizar.isPending ? "Salvando..." : "Salvar Alterações"}
        </button>
      </form>
    </div>
  );
}