/** True for a Postgres unique-constraint violation (optionally a specific constraint). */
export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  const e = error as { code?: string; constraint_name?: string; cause?: { code?: string; constraint_name?: string } };
  const code = e?.code ?? e?.cause?.code;
  if (code !== "23505") return false;
  if (!constraint) return true;
  return (e?.constraint_name ?? e?.cause?.constraint_name) === constraint;
}
