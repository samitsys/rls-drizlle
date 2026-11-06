CREATE SCHEMA "Fixture UUID";
CREATE TABLE "Fixture UUID"."Parent Records" (
  "Tenant ID" uuid NOT NULL,
  id integer NOT NULL,
  "Value" text NOT NULL,
  PRIMARY KEY ("Tenant ID", id),
  UNIQUE ("Tenant ID", "Value")
);
CREATE TABLE "Fixture UUID"."Child Records" (
  "Tenant ID" uuid NOT NULL,
  id integer NOT NULL,
  "Parent ID" integer NOT NULL,
  "Value" text NOT NULL,
  PRIMARY KEY ("Tenant ID", id),
  FOREIGN KEY ("Tenant ID", "Parent ID") REFERENCES "Fixture UUID"."Parent Records" ("Tenant ID", id)
);
INSERT INTO "Fixture UUID"."Parent Records" VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1,'__RUN___A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',2,'__RUN___B'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc',3,'__RUN___C');
INSERT INTO "Fixture UUID"."Child Records" VALUES
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',11,1,'__RUN___child_A'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',12,2,'__RUN___child_B'),
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc',13,3,'__RUN___child_C');
ALTER TABLE "Fixture UUID"."Parent Records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture UUID"."Parent Records" FORCE ROW LEVEL SECURITY;
ALTER TABLE "Fixture UUID"."Child Records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture UUID"."Child Records" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Fixture UUID"."Parent Records" TO fixture_app
  USING ("Tenant ID" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("Tenant ID" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
CREATE POLICY tenant_isolation ON "Fixture UUID"."Child Records" TO fixture_app
  USING ("Tenant ID" = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK ("Tenant ID" = NULLIF(current_setting('app.tenant_id', true), '')::uuid);
GRANT USAGE ON SCHEMA "Fixture UUID" TO fixture_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "Fixture UUID" TO fixture_app;
