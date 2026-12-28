// apps/web/src/lib/format.ts
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—";
  // aceita "YYYY-MM-DD" ou ISO completo
  const somenteData = iso.slice(0, 10);
  const [ano, mes, dia] = somenteData.split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}