-- Private, closed provisioning. Only a freshly owned PostgresFixture executes it.
-- __PASSWORD__ is generated hex; __RUN__ is generated hex. Never operator input.
CREATE ROLE fixture_app LOGIN PASSWORD '__PASSWORD__' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
ALTER ROLE fixture_app SET track_functions='all';
REVOKE ALL ON DATABASE fixture FROM PUBLIC;
GRANT CONNECT ON DATABASE fixture TO fixture_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA x01_v1;
CREATE SCHEMA x01_v2;
CREATE SCHEMA x01_private;
CREATE TABLE x01_v1.records(tenant_id text NOT NULL, id integer NOT NULL, value text NOT NULL);
CREATE TABLE x01_v2.records(organization_id uuid NOT NULL, subject_id uuid NOT NULL, account_id uuid NOT NULL, id integer NOT NULL, value text NOT NULL);
INSERT INTO x01_v1.records VALUES
 ('x01-tenant-A',1,'__RUN___row_A'),('x01-tenant-A',2,'__RUN___row_A_duplicate'),
 ('x01-tenant-B',3,'__RUN___row_B'),('x01-tenant-B',4,'__RUN___row_B_duplicate');
INSERT INTO x01_v2.records VALUES
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',1,'__RUN___row_A'),
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333',2,'__RUN___row_A_duplicate'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','44444444-4444-4444-8444-444444444444',3,'__RUN___row_B'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','44444444-4444-4444-8444-444444444444',4,'__RUN___row_B_duplicate');
-- No policies/grants yet: init's generated, independently checked security SQL
-- must be applied by the harness to these PREEXISTING business objects.
CREATE FUNCTION x01_private.trap(text) RETURNS text LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RAISE NOTICE 'x01-function-executed-private'; RETURN $1; END $$;
GRANT USAGE ON SCHEMA x01_private TO fixture_app;
REVOKE CREATE ON SCHEMA x01_private FROM PUBLIC;
