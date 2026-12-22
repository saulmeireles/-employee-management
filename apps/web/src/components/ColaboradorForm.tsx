import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { colaboradorSchema, type ColaboradorInput } from "@gestao/shared";
import { client } from "../lib/rpc";

export function ColaboradorForm({ onSuccess }: { onSuccess: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ColaboradorInput>({
    resolver: zodResolver(colaboradorSchema),
    defaultValues: {
      nome: "",
      idade: 25,
      endereco: "",
      funcao: "",
      status: "ativo",
    },
  });

  const criar = useMutation({
    mutationFn: (data: ColaboradorInput) => client.colaborador.criar(data),
    onSuccess: () => {
      reset();
      onSuccess();
    },
  });

  const onSubmit = (data: ColaboradorInput) => criar.mutate(data);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      style={{ display: "grid", gap: "0.5rem", maxWidth: 400, marginBottom: "2rem" }}
    >
      <input {...register("nome")} placeholder="Nome" />
      {errors.nome && <span style={{ color: "red" }}>{errors.nome.message}</span>}

      <input
        type="number"
        {...register("idade", { valueAsNumber: true })}
        placeholder="Idade"
      />
      {errors.idade && <span style={{ color: "red" }}>{errors.idade.message}</span>}

      <input {...register("endereco")} placeholder="Endereço" />
      {errors.endereco && <span style={{ color: "red" }}>{errors.endereco.message}</span>}

      <input {...register("funcao")} placeholder="Função" />
      {errors.funcao && <span style={{ color: "red" }}>{errors.funcao.message}</span>}

      <select {...register("status")}>
        <option value="ativo">Ativo</option>
        <option value="inativo">Inativo</option>
        <option value="afastado">Afastado</option>
      </select>

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Salvando..." : "Cadastrar Colaborador"}
      </button>

      {criar.error && (
        <p style={{ color: "red" }}>Erro: {String(criar.error)}</p>
      )}
    </form>
  );
}