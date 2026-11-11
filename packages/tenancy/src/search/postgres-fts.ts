import { sql } from 'drizzle-orm';
import type { SQL, SQLWrapper } from 'drizzle-orm';

/**
 * Backend choice (X04-06/07 TSV left this open — "OpenSearch not
 * selected"): PostgreSQL full-text search over the existing RLS-protected
 * database, zero new dependency and zero new schema. These are thin
 * query-SHAPE helpers, not a separate adapter with its own authorization
 * — they only ever run inside an already-authorized tenant transaction
 * (`db.transaction(access, cb)`); RLS on the target table is what scopes
 * every row, same as every other query in this library (X02-07 pattern).
 * "No generic scope-only guarantee" (TSV): these helpers make no privacy
 * claim of their own — the guarantee is RLS's.
 *
 * `to_tsvector` runs ad hoc over the text column at query time rather
 * than a persisted `tsvector` column/index — correct for proving the
 * query shape, not a performance claim (no GIN index is implied or
 * required by this helper).
 *
 * Column references are typed Drizzle `SQLWrapper` values (table.column),
 * never raw strings — avoiding SQL-identifier injection by construction,
 * same as every other `sql` usage in this codebase.
 */
export function tsMatches(textColumn: SQLWrapper, query: string): SQL {
  return sql`to_tsvector('english', ${textColumn}) @@ plainto_tsquery('english', ${query})`;
}

export function tsRank(textColumn: SQLWrapper, query: string): SQL<number> {
  return sql<number>`ts_rank(to_tsvector('english', ${textColumn}), plainto_tsquery('english', ${query}))`;
}
