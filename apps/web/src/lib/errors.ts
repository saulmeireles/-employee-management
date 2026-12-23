export function getErrorMessage(err: unknown): string {
  if (!err) return "Ocorreu um erro.";
  if (typeof err === "string") return err;

  // ORPCError tem { message, code } no topo
  if (typeof err === "object" && err !== null) {
    const e = err as Record<string, unknown>;

    if (typeof e.message === "string" && e.message.length > 0) {
      return e.message;
    }

    // Alguns erros vêm com { json: { message } } ou { error: { message } }
    const json = e.json as Record<string, unknown> | undefined;
    if (json && typeof json.message === "string") return json.message;

    const nested = e.error as Record<string, unknown> | undefined;
    if (nested && typeof nested.message === "string") return nested.message;
  }

  return "Ocorreu um erro inesperado.";
}