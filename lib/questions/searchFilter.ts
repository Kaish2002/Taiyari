/**
 * Builds a PostgREST `or` filter that looks for the text in any of the columns. The text
 * is quoted and escaped, so commas, brackets and % in a question cannot break the query.
 */
export function ilikeAny(columns: string[], text: string): string {
  const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  const quoted = `"${pattern.replace(/[\\"]/g, '\\$&')}"`;
  return columns.map((column) => `${column}.ilike.${quoted}`).join(',');
}
