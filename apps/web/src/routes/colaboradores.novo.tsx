import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { colaboradorSchema, type ColaboradorInput } from "@gestao/shared";
import { client } from "../lib/rpc";
import { UploadFoto } from "../components/UploadFoto";

export const Route = createFileRoute("/colaboradores/novo")({
  component: NovaAdmissao,
});

function NovaAdmissao() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const { data: cargos } = useQuery({
    queryKey: ["cargos"],
    queryFn: () => client.cargo.listar(),
  });
  const { data: setores } = useQuery({
    queryKey: ["setores"],
    queryFn: () => client.setor.listar(),
  });
  const { data: unidades } = useQuery({
    queryKey: ["unidades"],
    queryFn: () => client.unidade.listar(),
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ColaboradorInput>({
    resolver: zodResolver(colaboradorSchema),
    defaultValues: {
      nome: "",
      dataNascimento: "",
      genero: "feminino",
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

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20";
  const labelClass = "text-sm font-medium text-slate-700";
  const erroClass = "text-xs text-red-600";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Nova Admissão</h1>
        <p className="text-sm text-slate-500">
          Preencha os dados do novo colaborador. A matrícula será gerada automaticamente.
        </p>
      </div>

      <form
        onSubmit={handleSubmit((data) => criar.mutate(data))}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className={labelClass}>Nome completo</label>
            <input {...register("nome")} placeholder="Nome do colaborador" className={inputClass} />
            {errors.nome && <span className={erroClass}>{errors.nome.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Data de nascimento</label>
            <input type="date" {...register("dataNascimento")} className={inputClass} />
            {errors.dataNascimento && (
              <span className={erroClass}>{errors.dataNascimento.message}</span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Gênero</label>
            <select {...register("genero")} className={inputClass}>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
              <option value="outro">Outro</option>
            </select>
            {errors.genero && <span className={erroClass}>{errors.genero.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Cidade (Local)</label>
            <input {...register("local")} placeholder="Ex.: São Luís" className={inputClass} />
            {errors.local && <span className={erroClass}>{errors.local.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Estado (UF)</label>
            <input
              {...register("origem")}
              placeholder="Ex.: MA"
              maxLength={2}
              className={`${inputClass} uppercase`}
            />
            {errors.origem && <span className={erroClass}>{errors.origem.message}</span>}
          </div>

          <div className="sm:col-span-2">
            <Controller
              name="fotoUrl"
              control={control}
              render={({ field }) => (
                <UploadFoto
                  value={field.value}
                  onChange={field.onChange}
                  erro={errors.fotoUrl?.message}
                  labelClassName={labelClass}
                  onEnviandoChange={setEnviandoFoto}
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Cargo</label>
            <select {...register("cargoId")} className={inputClass}>
              <option value="">Selecione um cargo</option>
              {cargos?.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
            {errors.cargoId && <span className={erroClass}>{errors.cargoId.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Setor</label>
            <select {...register("setorId")} className={inputClass}>
              <option value="">Selecione um setor</option>
              {setores?.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
            {errors.setorId && <span className={erroClass}>{errors.setorId.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Unidade</label>
            <select {...register("unidadeId")} className={inputClass}>
              <option value="">Selecione uma unidade</option>
              {unidades?.map((u) => (
                <option key={u.id} value={u.id}>{u.nome}</option>
              ))}
            </select>
            {errors.unidadeId && <span className={erroClass}>{errors.unidadeId.message}</span>}
          </div>

          <div className="flex flex-col gap-1">
            <label className={labelClass}>Data de admissão</label>
            <input type="date" {...register("dataAdmissao")} className={inputClass} />
            {errors.dataAdmissao && (
              <span className={erroClass}>{errors.dataAdmissao.message}</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => navigate({ to: "/colaboradores" })}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={criar.isPending || enviandoFoto}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {criar.isPending ? "Salvando..." : "Admitir Colaborador"}
          </button>
        </div>

        {criar.error && (
          <p className="text-sm text-red-600">Erro: {String(criar.error)}</p>
        )}
      </form>
    </div>
  );
}