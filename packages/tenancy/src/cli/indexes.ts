import { boolean, catalogRows, CatalogMetadataError, integer, single, text } from './catalog.js';
import type { CatalogRow } from './catalog.js';
import { tableBindings } from './artifacts.js';
import type { ProbeBinding } from './artifacts.js';
import type { InventoryDocument } from './inventory-v2.js';
import { readOnlySession } from './session.js';
import type { ReadOnlySession } from './session.js';
import { formatX01Output } from './output.js';
import type { CliOutput, IndexObservation, IndexRecommendation } from './output.js';

export interface BoundRelation { readonly tableIndex: number; readonly oid: number; readonly row: CatalogRow;
  readonly bindings: readonly ProbeBinding[]; readonly columnNumbers: readonly number[]; }
export interface IndexCatalog { readonly relations: readonly BoundRelation[]; readonly indexes: readonly CatalogRow[]; readonly exceeded: boolean; }
/** Metadata only: no index expression/predicate deparse, EXPLAIN or handler invocation. */
export async function readIndexCatalog(session: ReadOnlySession, inventory: InventoryDocument): Promise<IndexCatalog> {
  session.guard();
  const relations = await session.metadata(catalogRows(session.client, 'readEligibility', [[...inventory.schemas]]));
  const bound: BoundRelation[] = [];
  for (const [tableIndex, table] of inventory.tables.entries()) {
    if (table.scope === 'shared') continue;
    const row = single(relations.filter(item => text(item, 'schema') === table.schema && text(item, 'name') === table.name));
    const oid = integer(row, 'oid'), bindings = tableBindings(inventory, tableIndex), columnNumbers: number[] = [];
    for (const binding of bindings) {
      session.guard();
      const column = single(await session.metadata(catalogRows(session.client, 'column', [oid, binding.column])));
      columnNumbers.push(integer(column, 'number'));
    }
    bound.push({ tableIndex, oid, row, bindings, columnNumbers });
  }
  const indexes = await session.metadata(catalogRows(session.client, 'indexes', [bound.map(item => item.oid)]));
  return { relations: bound, indexes: indexes.length > 4096 ? [] : indexes, exceeded: indexes.length > 4096 };
}
export function indexColumns(row: CatalogRow): readonly number[] {
  const columns: unknown = row.columns;
  if (!Array.isArray(columns)) throw new CatalogMetadataError();
  return columns.map((value: unknown) => integer({ value }, 'value'));
}
/** Active reads reject EVERY index the planner could reach, not just the leading candidate. */
export function activeReadEligible(catalog: IndexCatalog): boolean {
  if (catalog.exceeded || catalog.relations.length === 0) return false;
  for (const relation of catalog.relations) {
    const row = relation.row;
    if (text(row, 'kind') !== 'r' || text(row, 'persistence') !== 'p' || boolean(row, 'partition') || boolean(row, 'inheritance')
      || boolean(row, 'unsafe_columns') || integer(row, 'am_oid') !== 2 || text(row, 'method') !== 'heap'
      || integer(row, 'handler') !== 3 || integer(row, 'handler_namespace') !== 11 || text(row, 'handler_language') !== '12'
      || text(row, 'handler_source') !== 'heap_tableam_handler' || boolean(row, 'handler_definer')) return false;
  }
  return catalog.indexes.every(row => !boolean(row, 'partial') && !boolean(row, 'expression') && boolean(row, 'builtin_safe'));
}
export async function runIndexes(inventory: InventoryDocument, uri: string, json: boolean, signal?: AbortSignal): Promise<CliOutput> {
  const observations: IndexObservation[] = [], recommendations: IndexRecommendation[] = [];
  const result = await readOnlySession<null>(inventory, uri, signal, async (session, checks, findings) => {
    const catalog = await readIndexCatalog(session, inventory);
    checks.push('catalog-indexes');
    if (catalog.exceeded) { findings.push({ code: 'EVIDENCE_INSUFFICIENT' }); return { status: 'inconclusive', value: null }; }
    if (catalog.relations.length === 0) { findings.push({ code: 'EVIDENCE_INSUFFICIENT' }); return { status: 'inconclusive', value: null }; }
    for (const relation of catalog.relations) {
      for (const [bindingIndex, columnNumber] of relation.columnNumbers.entries()) {
        let candidate = false;
        for (const [indexOrdinal, index] of catalog.indexes.entries()) {
          if (integer(index, 'relation_oid') !== relation.oid) continue;
          const columns = indexColumns(index), keys = integer(index, 'key_count');
          if (keys < 1 || keys > columns.length) throw new CatalogMetadataError();
          const observation: IndexObservation = { tableIndex: relation.tableIndex, bindingIndex, indexOrdinal,
            valid: boolean(index, 'valid'), ready: boolean(index, 'ready'), live: boolean(index, 'live'),
            method: integer(index, 'am_oid') === 403 && text(index, 'method') === 'btree' ? 'btree' : 'other',
            leading: columns[0] === columnNumber, partial: boolean(index, 'partial'), expression: boolean(index, 'expression') };
          observations.push(observation);
          if (observation.valid && observation.ready && observation.live && observation.method === 'btree' && observation.leading
            && !observation.partial && !observation.expression && boolean(index, 'builtin_safe')) candidate = true;
        }
        if (!candidate) recommendations.push({ tableIndex: relation.tableIndex, bindingIndex, code: 'REVIEW_LEADING_INDEX' });
      }
    }
    return { status: 'conformant', value: null };
  });
  return formatX01Output({ command: 'indexes', status: result.status, json,
    scope: { schemas: inventory.schemas.length, tables: inventory.tables.length }, checksExecuted: result.checks,
    findings: result.findings, limitations: result.limitations, details: { observations, recommendations } });
}
