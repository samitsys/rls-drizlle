-- Closed private fixture; __RUN__ is replaced only with a generated hex run ID.
CREATE SCHEMA "Fixture Text";
CREATE TABLE "Fixture Text".parents (
  tenant_id text NOT NULL,
  id integer NOT NULL,
  value text NOT NULL,
  PRIMARY KEY (tenant_id, id),
  UNIQUE (tenant_id, value)
);
CREATE TABLE "Fixture Text".children (
  tenant_id text NOT NULL,
  id integer NOT NULL,
  parent_id integer NOT NULL,
  value text NOT NULL,
  PRIMARY KEY (tenant_id, id),
  FOREIGN KEY (tenant_id, parent_id) REFERENCES "Fixture Text".parents (tenant_id, id)
);
INSERT INTO "Fixture Text".parents VALUES
  ('A',1,'__RUN___A'),('B',2,'__RUN___B'),('C',3,'__RUN___C');
INSERT INTO "Fixture Text".children VALUES
  ('A',11,1,'__RUN___child_A'),('B',12,2,'__RUN___child_B'),('C',13,3,'__RUN___child_C');
ALTER TABLE "Fixture Text".parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Text".parents FORCE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Text".children ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Text".children FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Fixture Text".parents TO fixture_app
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));
CREATE POLICY tenant_isolation ON "Fixture Text".children TO fixture_app
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), ''));
GRANT USAGE ON SCHEMA "Fixture Text" TO fixture_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "Fixture Text" TO fixture_app;

-- Same physical contract, explicit non-default key; never rewrite only the setter.
CREATE SCHEMA "Fixture Override";
CREATE TABLE "Fixture Override".parents (LIKE "Fixture Text".parents INCLUDING ALL);
CREATE TABLE "Fixture Override".children (LIKE "Fixture Text".children INCLUDING ALL);
ALTER TABLE "Fixture Override".children ADD FOREIGN KEY (tenant_id, parent_id)
  REFERENCES "Fixture Override".parents (tenant_id, id);
INSERT INTO "Fixture Override".parents SELECT * FROM "Fixture Text".parents;
INSERT INTO "Fixture Override".children SELECT * FROM "Fixture Text".children;
ALTER TABLE "Fixture Override".parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Override".parents FORCE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Override".children ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Fixture Override".children FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "Fixture Override".parents TO fixture_app
  USING (tenant_id = NULLIF(current_setting('app.fixture_tenant', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.fixture_tenant', true), ''));
CREATE POLICY tenant_isolation ON "Fixture Override".children TO fixture_app
  USING (tenant_id = NULLIF(current_setting('app.fixture_tenant', true), ''))
  WITH CHECK (tenant_id = NULLIF(current_setting('app.fixture_tenant', true), ''));
GRANT USAGE ON SCHEMA "Fixture Override" TO fixture_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "Fixture Override" TO fixture_app;
