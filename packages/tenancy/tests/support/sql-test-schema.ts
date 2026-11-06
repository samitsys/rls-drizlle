// Native public schema declarations only; fixtures010 own DDL/seed/policies.
import { defineRelations } from 'drizzle-orm';
import { foreignKey, integer, pgSchema, primaryKey, text, unique, uuid } from 'drizzle-orm/pg-core';
import type { RlsProfile } from './rls-fixture.js';

export function sqlTestSchema(profile: RlsProfile) {
  const schema = pgSchema(profile.schema);
  const tenantColumn = () => profile.type === 'uuid'
    ? uuid(profile.tenantColumn).notNull() : text(profile.tenantColumn).notNull();
  const parents = schema.table(profile.parent, {
    tenantId: tenantColumn(), id: integer('id').notNull(), value: text(profile.valueColumn).notNull(),
  }, table => [primaryKey({ columns: [table.tenantId, table.id] }), unique().on(table.tenantId, table.value)]);
  const children = schema.table(profile.child, {
    tenantId: tenantColumn(), id: integer('id').notNull(), parentId: integer(profile.parentColumn).notNull(),
    value: text(profile.valueColumn).notNull(),
  }, table => [primaryKey({ columns: [table.tenantId, table.id] }),
    foreignKey({ columns: [table.tenantId, table.parentId], foreignColumns: [parents.tenantId, parents.id] })]);
  const relations = defineRelations({ parents, children }, r => ({
    parents: { children: r.many.children({
      from: [r.parents.tenantId, r.parents.id], to: [r.children.tenantId, r.children.parentId],
    }) },
    children: { parent: r.one.parents({
      from: [r.children.tenantId, r.children.parentId], to: [r.parents.tenantId, r.parents.id], optional: false,
    }) },
  }));
  return { parents, children, relations };
}
