import { defineRelations } from 'drizzle-orm';
import { foreignKey, integer, pgSchema, primaryKey, text, unique, uuid } from 'drizzle-orm/pg-core';

const schema = pgSchema('context_fixture');
export const organizationText = schema.table('organization_text', {
  organizationId: text('organization_id').notNull(), id: integer('id').primaryKey(), value: text('value').notNull(),
});
export const organizations = schema.table('organizations', {
  organizationId: uuid('organization_id').notNull(), id: integer('id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.organizationId, table.id] }), unique().on(table.organizationId, table.value)]);
export const identities = schema.table('identities', {
  userId: uuid('user_id').notNull(), id: integer('id').primaryKey(), value: text('value').notNull(),
});
export const accounts = schema.table('accounts', {
  organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(),
  id: integer('id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.organizationId, table.accountId, table.id] }),
  unique().on(table.organizationId, table.accountId, table.subjectId, table.id)]);
export const children = schema.table('children', {
  organizationId: uuid('organization_id').notNull(), subjectId: uuid('subject_id').notNull(), accountId: uuid('account_id').notNull(),
  id: integer('id').notNull(), parentId: integer('parent_id').notNull(), value: text('value').notNull(),
}, table => [primaryKey({ columns: [table.organizationId, table.accountId, table.id] }),
  foreignKey({ columns: [table.organizationId, table.accountId, table.subjectId, table.parentId],
    foreignColumns: [accounts.organizationId, accounts.accountId, accounts.subjectId, accounts.id] })]);
export const contextRelations = defineRelations({ organizations, identities, accounts, children }, r => ({
  accounts: { children: r.many.children({ from: [r.accounts.organizationId, r.accounts.accountId, r.accounts.subjectId, r.accounts.id],
    to: [r.children.organizationId, r.children.accountId, r.children.subjectId, r.children.parentId] }) },
  children: { account: r.one.accounts({ from: [r.children.organizationId, r.children.accountId, r.children.subjectId, r.children.parentId],
    to: [r.accounts.organizationId, r.accounts.accountId, r.accounts.subjectId, r.accounts.id], optional: false }) },
}));
