-- X01 security scaffold; review before external application.
BEGIN;
SET LOCAL search_path = pg_catalog;
SET LOCAL standard_conforming_strings = on;
GRANT USAGE ON SCHEMA "cli_x01" TO "cli_x01_runtime";
ALTER TABLE "cli_x01"."records" ALTER COLUMN "tenant_id" SET NOT NULL;
ALTER TABLE "cli_x01"."records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cli_x01"."records" FORCE ROW LEVEL SECURITY;
CREATE POLICY "rls_x01_8bb7bb5bbc75a851810f0e57" ON "cli_x01"."records" AS PERMISSIVE FOR ALL TO "cli_x01_runtime"
  USING ("tenant_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.tenant_id'::pg_catalog.text,true),''::pg_catalog.text))
  WITH CHECK ("tenant_id" OPERATOR(pg_catalog.=) NULLIF(pg_catalog.current_setting('app.tenant_id'::pg_catalog.text,true),''::pg_catalog.text));
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "cli_x01"."records" TO "cli_x01_runtime";
COMMIT;
