// Closed, private image registry. IDs are observations, never caller input.
export type FixtureEnvironment = 'alpine186' | 'debian186';
export interface FixtureEnvironmentPin {
  readonly tag: string;
  readonly id: string;
  readonly dataDirectory: '/var/lib/postgresql';
  readonly pgdata: '/var/lib/postgresql/18/docker';
}
const alpine186: FixtureEnvironmentPin = Object.freeze({
  tag: 'postgres:18.6-alpine',
  id: 'sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5',
  dataDirectory: '/var/lib/postgresql', pgdata: '/var/lib/postgresql/18/docker',
});
// E2 downloaded this image; read-only inspect reconfirmed ID/digest/arm64 and
// PG_VERSION=18.6-1.pgdg12+2. This is an image pin, NOT server/build support.
const debian186: FixtureEnvironmentPin = Object.freeze({
  tag: 'postgres:18.6-bookworm',
  id: 'sha256:f1ea2a1a4fb7b68d4836be1fdcb8a6466a89b072158bf9d97663600538c294c5',
  dataDirectory: '/var/lib/postgresql', pgdata: '/var/lib/postgresql/18/docker',
});
const pins: Readonly<Record<FixtureEnvironment, FixtureEnvironmentPin | undefined>> = Object.freeze({
  alpine186, debian186,
});
export function fixtureEnvironment(value: unknown): FixtureEnvironmentPin | undefined {
  if (value !== 'alpine186' && value !== 'debian186') return undefined;
  return pins[value];
}
export function isFixtureEnvironment(value: unknown): value is FixtureEnvironment {
  return value === 'alpine186' || value === 'debian186';
}
