-- X01 security scaffold; review before external application.
BEGIN;
SET LOCAL search_path = pg_catalog;
SET LOCAL standard_conforming_strings = on;
GRANT USAGE ON SCHEMA "cli_x01" TO "cli_x01_runtime";
ALTER TABLE "cli_x01"."records_v2" ALTER COLUMN "organization_id" SET NOT NULL;
ALTER TABLE "cli_x01"."records_v2" ALTER COLUMN "user_id" SET NOT NULL;
ALTER TABLE "cli_x01"."records_v2" ALTER COLUMN "account_id" SET NOT NULL;
ALTER TABLE "cli_x01"."records_v2" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rls_x01_10ca400b4878e93fabc78871" ON "cli_x01"."records_v2" AS PERMISSIVE FOR ALL TO "cli_x01_runtime"
  USING (("organization_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.tenant_id'::pg_catalog.text,true),''::pg_catalog.text)::pg_catalog.uuid) AND ("user_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.user_id'::pg_catalog.text,true),''::pg_catalog.text)) AND ("account_id" OPERATOR(pg_catalog.=) ANY(NULLIF(pg_catalog.current_setting('app.account_scope'::pg_catalog.text,true),''::pg_catalog.text)::pg_catalog.uuid[])))
  WITH CHECK (("organization_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.tenant_id'::pg_catalog.text,true),''::pg_catalog.text)::pg_catalog.uuid) AND ("user_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.user_id'::pg_catalog.text,true),''::pg_catalog.text)) AND ("account_id" OPERATOR(pg_catalog.=) ANY(NULLIF(pg_catalog.current_setting('app.account_scope'::pg_catalog.text,true),''::pg_catalog.text)::pg_catalog.uuid[])));
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "cli_x01"."records_v2" TO "cli_x01_runtime";
COMMIT;
