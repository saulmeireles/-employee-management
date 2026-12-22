import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const colaboradores = sqliteTable("colaboradores", {
    id: text("id").primaryKey(),
    nome: text("nome").notNull(),
    idade: integer("idade").notNull(),
    endereco: text("endereço").notNull(),
    funcao: text("funcao").notNull(),
    status: text("status", { enum: ["ativo", "inativo", "afastado"] }).notNull().default("ativo"),
    criadoEm: text("criado_em").notNull(),
});

