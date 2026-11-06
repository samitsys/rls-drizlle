/** Offline only: real private validators/guards, never pack/install/PG/Nest. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { spawnSync } from 'node:child_process';
import { linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createConnection } from 'node:net';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { applyMysql2TemplateAmendment, assertContextInventoryCoherence, canonicalWorkerReadyUrl, classifyInstalledCompiler, copyConsumerTemplate, createCliCancelWitness, createCliInterruptGate, createCliStartupParser, createExecutionControl, createWorkerPoolClose, decodeLaunchProof, decodePackAuthority, inspectCandidateArchive, installedNegativeLocals, parseInstalledEmission, performCleanupStep, reconcileTemplateInventory, recordCapturedCommandChildren, restoreInstalledNegativeSource, throwInstalledFailures, validateLaneRequest, verifyInstalledCompilerPins, verifyInstalledEmission } from './support/installed-consumer.js';
import type { CaseId, CaseResult, CaseResultFor, CleanupPorts, CommandEvidence, CompilerCheck, Diagnostic, ExecutionControl, G3TupleId, G5LaneGate, HttpFacts, InstalledEmissionProof, InstallScope, LaneReport, LaunchObservation, NegativeChecks, Observation, PackAuthority, Presence, ProcessObservation, RuntimeReport } from './support/installed-consumer.js';
import { assertInstalledCase, assertInstalledReport, checkRetainedEmissions } from './installed-consumer.integration.js';

function check(condition: boolean): void { assert.equal(condition, true, 'T014_FIXED_ASSERTION'); }
function rejects(operation: () => unknown): void {
  let rejected = false;
  try { operation(); } catch { rejected = true; }
  check(rejected);
}
function admits<T>(operation: () => T): T {
  try { return operation(); } catch { throw new Error('T014_UNEXPECTED_REJECTION'); }
}
function hash(value: string | Uint8Array): string { return createHash('sha256').update(value).digest('hex'); }
test('Q4-F3: primary presence and opaque/falsy cleanup survive aggregation outside finally', () => {
  const capture = (work: () => void): Presence<unknown> => {
    try { work(); return { present: false }; } catch (value) { return { present: true, value }; }
  };
  const opaque = new AggregateError([new Error('private nested cause')], 'private primary'), cleanup = new Error('private cleanup');
  for (const primary of [undefined, null, false, 0, '', opaque]) {
    const alone = capture(() => throwInstalledFailures({ present: true, value: primary }, []));
    check(alone.present && Object.is(alone.value, primary));
    const combined = capture(() => throwInstalledFailures({ present: true, value: primary }, [cleanup, cleanup]));
    if (!combined.present || !(combined.value instanceof AggregateError)) throw new Error('Q4_F3_AGGREGATE_REQUIRED');
    const causes: readonly unknown[] = combined.value.errors;
    check(causes.length === 2 && Object.is(causes[0], primary) && Object.is(causes[1], cleanup));
  }
  const cleanupOnly = capture(() => throwInstalledFailures({ present: false }, [undefined]));
  check(cleanupOnly.present && Object.is(cleanupOnly.value, undefined));
  const identical = capture(() => throwInstalledFailures({ present: true, value: opaque }, [opaque]));
  check(identical.present && Object.is(identical.value, opaque));
  admits(() => throwInstalledFailures({ present: false }, []));
});
test('T014 emission cleanup: real helper keeps opaque primary identity, distinct order and cleanup-only causes', () => {
  const capture = (work: () => void): Presence<unknown> => {
    try { work(); return { present: false }; } catch (value) { return { present: true, value }; }
  };
  const primary = new AggregateError([new Error('nested primary')], 'opaque primary');
  const first = new Error('first cleanup'), second = new Error('second cleanup');
  for (const presence of [{ present: true, value: primary }, { present: false }] as const) {
    const result = capture(() => throwInstalledFailures(presence, [second, first, second, ...(presence.present ? [primary] : [])]));
    if (!result.present || !(result.value instanceof AggregateError)) throw new Error('T014_CLEANUP_AGGREGATE_REQUIRED');
    const causes: readonly unknown[] = result.value.errors;
    const expected = presence.present ? [primary, second, first] : [second, first];
    check(causes.length === expected.length && causes.every((cause, index) => Object.is(cause, expected[index])));
  }
  const mutual = capture(() => throwInstalledFailures({ present: true, value: primary }, [primary, primary]));
  check(mutual.present && Object.is(mutual.value, primary));
  const cleanupOnly = capture(() => throwInstalledFailures({ present: false }, [first, first]));
  check(cleanupOnly.present && Object.is(cleanupOnly.value, first));
  admits(() => throwInstalledFailures({ present: false }, []));
});
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value); if (encoded === undefined) throw new Error('T014_DATA_INVALID'); return encoded;
  }
  if (Array.isArray(value)) return `[${value.map((item: unknown) => canonical(item)).join(',')}]`;
  return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`).join(',')}}`;
}
type MemberData = Readonly<{ path: string; data: Buffer; mode: 0o644 | 0o755; type?: string }>;
function octal(header: Buffer, offset: number, width: number, value: number): void {
  header.write(`${value.toString(8).padStart(width - 1, '0')}\0`, offset, width, 'ascii');
}
function checksum(header: Buffer): void {
  header.fill(0x20, 148, 156);
  const sum = header.reduce((total, byte) => total + byte, 0);
  header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
}
/** TAR data encoder, not a parser/inspector or a shadow decision model. */
function tarHeader(member: MemberData): Buffer {
  const header = Buffer.alloc(512);
  header.write(member.path, 0, 100, 'utf8');
  octal(header, 100, 8, member.mode); octal(header, 108, 8, 0); octal(header, 116, 8, 0);
  octal(header, 124, 12, member.data.length); octal(header, 136, 12, 0);
  header.write(member.type ?? '0', 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii'); header.write('00', 263, 2, 'ascii'); checksum(header);
  return header;
}
function tar(members: readonly MemberData[]): Buffer {
  return Buffer.concat([...members.flatMap(member => [tarHeader(member), member.data, Buffer.alloc((512 - member.data.length % 512) % 512)]), Buffer.alloc(1024)]);
}
function archive(members: readonly MemberData[]): Buffer { return gzipSync(tar(members)); }
function dataMember(path: string, source: string, mode: 0o644 | 0o755 = 0o644): MemberData { return { path, data: Buffer.from(source, 'utf8'), mode }; }
const fixturePackage = {
  name: '@rls-drizzle/tenancy-internal', version: '0.0.0', private: true, license: 'UNLICENSED', type: 'module',
  engines: { node: '26.13.0' }, files: ['dist'],
  exports: {
    '.': { types: './dist/index.d.ts', import: './dist/index.js' },
    './drizzle': { types: './dist/drizzle/index.d.ts', import: './dist/drizzle/index.js' },
    './nest': { types: './dist/nest/index.d.ts', import: './dist/nest/index.js' },
    './cli': { types: './dist/cli/index.d.ts', import: './dist/cli/index.js' },
  },
  bin: { 'tenancy-internal': './dist/cli/main.js' },
  peerDependencies: { 'drizzle-orm': '1.0.0-rc.5', pg: '8.23.1', '@types/pg': '8.23.1', '@nestjs/common': '12.3.3', '@nestjs/core': '12.3.3', 'reflect-metadata': '0.2.2', rxjs: '7.8.2' },
  peerDependenciesMeta: { '@nestjs/common': { optional: true }, '@nestjs/core': { optional: true }, 'reflect-metadata': { optional: true }, rxjs: { optional: true } },
};
function members(metadata: unknown = fixturePackage): MemberData[] {
  // Synthetic archive bytes are never emitted/imported as library code.
  return [
    dataMember('package/package.json', JSON.stringify(metadata)),
    dataMember('package/dist/index.js', 'export class TenancyError extends Error {}\n'),
    dataMember('package/dist/index.d.ts', 'export class TenancyError extends Error {}\n'),
    dataMember('package/dist/drizzle/index.js', 'export const fixtureData = 1;\n'),
    dataMember('package/dist/drizzle/index.d.ts', 'export const fixtureData: number;\n'),
    dataMember('package/dist/nest/index.js', 'export const fixtureData = 1;\n'),
    dataMember('package/dist/nest/index.d.ts', 'export const fixtureData: number;\n'),
    dataMember('package/dist/cli/index.js', 'export function runCli() {}\n'),
    dataMember('package/dist/cli/index.d.ts', 'export function runCli(): void;\n'),
    dataMember('package/dist/cli/main.js', '#!/usr/bin/env node\nimport { runCli } from "./index.js";\nrunCli();\n', 0o755),
  ].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
function authority(source: readonly MemberData[], optionalPaths: readonly string[] = []): PackAuthority {
  const metadata = source.find(member => member.path === 'package/package.json');
  if (metadata === undefined) throw new Error('T014_DATA_INVALID');
  return decodePackAuthority({
    format: 1, inputsSha256: hash('independent-source-inputs-A'), buildReceiptSha256: hash('independent-receipt-A'), compilerIdentity: hash('native-compiler-identity'),
    buildFiles: Object.fromEntries(source.filter(member => member.path.startsWith('package/dist/')).map(member => [member.path.slice('package/dist/'.length), hash(member.data)])),
    packageJsonUtf8: metadata.data.toString('utf8'),
    expectedMembers: source.map(member => ({ path: member.path, sha256: hash(member.data), bytes: member.data.length, mode: member.mode, required: !optionalPaths.includes(member.path), origin: { kind: member.path.startsWith('package/dist/') ? 'build' : optionalPaths.includes(member.path) ? 'workspace-auto-doc' : 'package-input', source: member.path.slice(member.path.startsWith('package/dist/') ? 'package/dist/'.length : 'package/'.length) } })),
  });
}
function npmRecord(bytes: Buffer, content: readonly MemberData[]) {
  const digest = createHash('sha512').update(bytes).digest();
  return {
    id: `${fixturePackage.name}@${fixturePackage.version}`, name: fixturePackage.name, version: fixturePackage.version,
    size: bytes.length, unpackedSize: content.reduce((sum, item) => sum + item.data.length, 0),
    shasum: createHash('sha1').update(bytes).digest('hex'), integrity: `sha512-${digest.toString('base64')}`,
    filename: 'rls-drizzle-tenancy-internal-0.0.0.tgz',
    files: content.filter(item => item.type === undefined || item.type === '0').map(item => ({ path: item.path.slice('package/'.length), size: item.data.length, mode: item.mode })),
    entryCount: content.length, bundled: [],
  };
}
function inspect(content: readonly MemberData[], independent = authority(content)) {
  const bytes = archive(content);
  return inspectCandidateArchive(bytes, { authority: independent, npmPackRecord: npmRecord(bytes, content) });
}
function replaceMember(source: readonly MemberData[], path: string, bytes: string, mode?: 0o644 | 0o755): MemberData[] {
  return source.map(member => member.path === path ? dataMember(path, bytes, mode ?? member.mode) : member);
}

test('T014-P01: actual inspector binds tgz SHA256/SHA512/SRI and independent authority', () => {
  const content = members(); const expected = authority(content); const bytes = archive(content);
  const result = admits(() => inspectCandidateArchive(bytes, { authority: expected, npmPackRecord: npmRecord(bytes, content) }));
  check(result.artifact.sha256 === hash(bytes) && result.artifact.bytes === bytes.length);
  check(result.artifact.sha512 === createHash('sha512').update(bytes).digest('hex'));
  check(result.artifact.sri === `sha512-${createHash('sha512').update(bytes).digest('base64')}`);
  check(result.packAuthoritySha256 === hash(canonical(expected)) && result.inputsSha256 === expected.inputsSha256 && result.buildReceiptSha256 === expected.buildReceiptSha256);
  check(result.files.length === content.length && result.files.every(file => {
    const member = content.find(item => item.path === file.path);
    return member !== undefined && file.bytes === member.data.length && file.sha256 === hash(member.data) && file.mode === member.mode;
  }));
});
test('T014-P02: source authority A is independent of TAR/npm B, metadata, size and mode', () => {
  const source = members(); const a = authority(source);
  admits(() => inspect(source, a));
  const altered = replaceMember(source, 'package/dist/index.js', 'export class Changed extends Error {}\n');
  const alteredAuthority = authority(altered);
  admits(() => inspect(altered, alteredAuthority));
  rejects(() => inspect(altered, a));
  rejects(() => inspect(source, alteredAuthority));
  const bytesChanged = a.expectedMembers.map(item => item.path === 'package/dist/index.js' ? { ...item, bytes: item.bytes + 1 } : item);
  const bytesAuthority = decodePackAuthority({ ...a, expectedMembers: bytesChanged });
  rejects(() => inspect(source, bytesAuthority));
  const modeChanged = a.expectedMembers.map(item => item.path === 'package/dist/index.js' ? { ...item, mode: 0o755 } : item);
  const modeAuthority = decodePackAuthority({ ...a, expectedMembers: modeChanged });
  rejects(() => inspect(source, modeAuthority));
  const changedMeta = members({ ...fixturePackage, version: '0.0.1' });
  const changedMetaAuthority = authority(changedMeta);
  rejects(() => inspect(changedMeta, a)); rejects(() => inspect(source, changedMetaAuthority));
  rejects(() => inspect(source.filter(item => item.path !== 'package/dist/nest/index.js'), a));
  rejects(() => inspect([...source, dataMember('package/dist/stale.js', 'export {};\n')], a));
  rejects(() => decodePackAuthority({ ...a, buildFiles: {} }));
  rejects(() => decodePackAuthority({ ...a, callerAuthority: true }));
  rejects(() => decodePackAuthority({ ...a, compilerIdentity: 'bad' }));
  rejects(() => decodePackAuthority({ ...a, buildReceiptSha256: null }));
  rejects(() => decodePackAuthority({ ...a, expectedMembers: a.expectedMembers.map(item => item.path.startsWith('package/dist/') ? { ...item, required: false } : item) }));
  rejects(() => decodePackAuthority({ ...a, expectedMembers: [...a.expectedMembers, a.expectedMembers[0]] }));
  rejects(() => decodePackAuthority(null));
});
test('T014-P03: docs optional only when independently predeclared, with expected bytes', () => {
  const source = members(); const doc = dataMember('package/README.md', '# Offline fixture\n');
  const withDoc = [...source, doc].sort((a, b) => a.path < b.path ? -1 : 1);
  const baseline = authority(source), required = authority(withDoc), optional = authority(withDoc, [doc.path]);
  admits(() => inspect(source, baseline)); admits(() => inspect(withDoc, required));
  admits(() => inspect(source, optional)); admits(() => inspect(withDoc, optional));
  rejects(() => inspect(withDoc, baseline));
  rejects(() => inspect(source, required));
  rejects(() => inspect(replaceMember(withDoc, doc.path, '# Other bytes\n'), optional));
  rejects(() => inspect([...source, dataMember('package/OTHER.md', 'unexpected')], baseline));
});
test('T014-P04: independent well-formed authority cannot bless unsafe package metadata or import closure', () => {
  const baseline = members(), baselineAuthority = authority(baseline);
  admits(() => inspect(baseline, baselineAuthority));
  const rejectArchive = (content: readonly MemberData[]): void => {
    const independent = authority(content);
    rejects(() => inspect(content, independent));
  };
  const badMetadata = [
    { ...fixturePackage, exports: { ...fixturePackage.exports, './nest': { types: './dist/missing.d.ts', import: './dist/nest/index.js' } } },
    { ...fixturePackage, exports: { ...fixturePackage.exports, '.': { types: '../private.d.ts', import: './dist/index.js' } } },
    { ...fixturePackage, exports: { ...fixturePackage.exports, './*': './dist/*.js' } },
    { ...fixturePackage, bin: { 'tenancy-internal': './dist/missing.js' } },
    { ...fixturePackage, dependencies: { '@prisma/client': '6.0.0' } },
    { ...fixturePackage, dependencies: { mysql2: '3.0.0' } },
  ];
  for (const metadata of badMetadata) rejectArchive(members(metadata));
  for (const source of [
    'export * from "./missing.js";\n', 'export * from "../../private.js";\n',
    'export * from "@prisma/client";\n', 'import "undeclared-private-package";\n',
  ]) rejectArchive(replaceMember(baseline, 'package/dist/index.js', source));
  rejectArchive(replaceMember(baseline, 'package/dist/index.d.ts', 'export * from "../../private.js";\n'));
  rejectArchive(replaceMember(baseline, 'package/dist/index.js', 'import "@nestjs/core";\nexport {};\n'));
  rejectArchive(replaceMember(baseline, 'package/dist/cli/main.js', 'import "./index.js";\n', 0o755));
  rejectArchive(replaceMember(baseline, 'package/dist/cli/main.js', '#!/usr/bin/env node\nimport "./index.js";\n', 0o644));
  for (const path of ['package/.env', 'package/tests/private.js', 'package/node_modules/pg/index.js', 'package/research/raw.txt']) rejects(() => inspect([...baseline, dataMember(path, 'unit-data')], baselineAuthority));
  rejectArchive([...baseline, dataMember('package/dist/index.js.map', JSON.stringify({ version: 3, sources: ['/private/source.ts'], sourceRoot: '/private', mappings: '' }))]);
});
test('T014-P05: native npm pack record is corroboration, never self-authority', () => {
  const source = members(); const bytes = archive(source); const a = authority(source); const record = npmRecord(bytes, source);
  admits(() => inspectCandidateArchive(bytes, { authority: a, npmPackRecord: record }));
  for (const changed of [
    { ...record, size: record.size + 1 }, { ...record, integrity: `sha512-${Buffer.alloc(64, 1).toString('base64')}` },
    { ...record, files: record.files.slice(1) }, { ...record, files: record.files.map(item => ({ ...item, size: item.size + 1 })) },
    { ...record, files: record.files.map(item => ({ ...item, mode: item.mode === 0o644 ? 0o755 : 0o644 })) },
    { ...record, unpackedSize: record.unpackedSize + 1 }, { ...record, entryCount: record.entryCount + 1 },
  ]) rejects(() => inspectCandidateArchive(bytes, { authority: a, npmPackRecord: changed }));
  const mutated = Buffer.from(bytes); mutated[mutated.length - 1] = (mutated[mutated.length - 1] ?? 0) ^ 1;
  rejects(() => inspectCandidateArchive(mutated, { authority: a, npmPackRecord: record }));
});
test('T014-P06: bounded TAR rejects traversal, links, PAX/GNU/sparse/devices and duplicates', () => {
  const source = members(); const a = authority(source);
  const invalidNames = ['../escape', '/absolute', 'package/../escape', 'package\\escape', 'package/a\0b'];
  for (const path of invalidNames) {
    const content = [...source, dataMember(path, '')]; const bytes = archive(content);
    rejects(() => inspectCandidateArchive(bytes, { authority: a, npmPackRecord: npmRecord(bytes, content) }));
  }
  const announcedBytes = archive(source);
  admits(() => inspectCandidateArchive(announcedBytes, { authority: a, npmPackRecord: npmRecord(announcedBytes, source) }));
  for (const type of ['1', '2', '3', '4', '6', '7', 'x', 'g', 'L', 'K', 'S']) {
    // Change only the typeflag of the FIRST ANNOUNCED member, not its inventory,
    // path, mode, size, payload or expected hashes. Repair dependent checksums/SRI.
    const raw = tar(source); raw.write(type, 156, 1, 'ascii'); checksum(raw.subarray(0, 512));
    const bytes = gzipSync(raw);
    rejects(() => inspectCandidateArchive(bytes, { authority: a, npmPackRecord: npmRecord(bytes, source) }));
  }
  const duplicate = source[0]; check(duplicate !== undefined);
  if (duplicate !== undefined) rejects(() => inspect([...source, duplicate], a));
});
test('T014-P07: checksum, UTF8, octal/mode, terminators, truncation and expansion limits', () => {
  const source = members(); const raw = tar(source); const a = authority(source);
  const rejectRaw = (bytes: Buffer): void => {
    const zipped = gzipSync(bytes); rejects(() => inspectCandidateArchive(zipped, { authority: a, npmPackRecord: npmRecord(zipped, source) }));
  };
  const validBytes = gzipSync(raw);
  admits(() => inspectCandidateArchive(validBytes, { authority: a, npmPackRecord: npmRecord(validBytes, source) }));
  const checksumBad = Buffer.from(raw); checksumBad[153] = checksumBad[153] === 0x30 ? 0x31 : 0x30; rejectRaw(checksumBad);
  const invalidUtf8 = Buffer.from(raw); invalidUtf8[0] = 0xff; checksum(invalidUtf8.subarray(0, 512)); rejectRaw(invalidUtf8);
  const invalidPrefix = Buffer.from(raw); invalidPrefix[345] = 0xff; checksum(invalidPrefix.subarray(0, 512)); rejectRaw(invalidPrefix);
  const escapePrefix = Buffer.from(raw); escapePrefix.write('../private', 345, 'ascii'); checksum(escapePrefix.subarray(0, 512)); rejectRaw(escapePrefix);
  const invalidMagic = Buffer.from(raw); invalidMagic.write('notar!', 257, 'ascii'); checksum(invalidMagic.subarray(0, 512)); rejectRaw(invalidMagic);
  const invalidVersion = Buffer.from(raw); invalidVersion.write('99', 263, 'ascii'); checksum(invalidVersion.subarray(0, 512)); rejectRaw(invalidVersion);
  const specialMode = Buffer.from(raw); octal(specialMode, 100, 8, 0o4755); checksum(specialMode.subarray(0, 512)); rejectRaw(specialMode);
  const badSize = Buffer.from(raw); badSize.write('zzzzzzzzzzz', 124, 'ascii'); checksum(badSize.subarray(0, 512)); rejectRaw(badSize);
  const base256 = Buffer.from(raw); base256[124] = 0x80; checksum(base256.subarray(0, 512)); rejectRaw(base256);
  for (const byte of [0x08, 0x09, 0x0a, 0x1f, 0x38, 0x39, 0xb0]) {
    const badOctalByte = Buffer.from(raw); badOctalByte[124] = byte; checksum(badOctalByte.subarray(0, 512)); rejectRaw(badOctalByte);
  }
  const embeddedNul = Buffer.from(raw); embeddedNul[125] = 0; checksum(embeddedNul.subarray(0, 512)); rejectRaw(embeddedNul);
  const spacePadded = Buffer.from(raw); spacePadded[124] = 0x20; spacePadded[135] = 0x20; checksum(spacePadded.subarray(0, 512));
  const spaceBytes = gzipSync(spacePadded);
  admits(() => inspectCandidateArchive(spaceBytes, { authority: a, npmPackRecord: npmRecord(spaceBytes, source) }));
  const oversizeMember = Buffer.from(raw); octal(oversizeMember, 124, 12, 16777217); checksum(oversizeMember.subarray(0, 512)); rejectRaw(oversizeMember);
  rejectRaw(raw.subarray(0, raw.length - 1024)); rejectRaw(raw.subarray(0, raw.length - 512)); rejectRaw(raw.subarray(0, 700));
  const zipped = archive(source); rejects(() => inspectCandidateArchive(zipped.subarray(0, zipped.length - 8), { authority: a, npmPackRecord: npmRecord(zipped, source) }));
  const trailing = Buffer.concat([raw, Buffer.from('not-padding')]); rejectRaw(trailing);
  const directories: MemberData[] = Array.from({ length: 10001 }, (_, index) => ({ path: `package/d${index}/`, data: Buffer.alloc(0), mode: 0o755, type: '5' }));
  rejectRaw(tar(directories));
  const oversizedGzip = Buffer.alloc(33554433); rejects(() => inspectCandidateArchive(oversizedGzip, { authority: a, npmPackRecord: {} }));
  const expanded = gzipSync(Buffer.alloc(134217729)); rejects(() => inspectCandidateArchive(expanded, { authority: a, npmPackRecord: {} }));
});

const tmpRoot = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
function launchData(suffix = 'A') {
  // Synthetic observations are data only; no path/resource is created or adopted.
  const runRoot = { path: `${tmpRoot}/test014-data-${suffix}`, dev: '1', ino: '101' };
  const controlRoot = { path: `${tmpRoot}/test014-control-${suffix}`, dev: '1', ino: '102' };
  const transient = { path: `${runRoot.path}/transient`, dev: '1', ino: '103' };
  const retained = { path: `${runRoot.path}/retained`, dev: '1', ino: '104' };
  const packageRoot = { path: '/offline/workspace/packages/tenancy', dev: '1', ino: '105' };
  const leaseDirectory = { path: `${packageRoot.path}/.checked-lease`, dev: '1', ino: '106' };
  const leaseOwner = { path: `${leaseDirectory.path}/owner.json`, dev: '1', ino: '107', sha256: hash('synthetic-lease-identity-not-a-token') };
  const leaseBindingSha256 = hash(canonical({ packageRoot, leaseDirectory, leaseOwner }));
  const invocationId = 'a'.repeat(32);
  const id = hash(`014-run-v1\n${invocationId}\n${leaseBindingSha256}\n${canonical(runRoot)}`).slice(0, 32);
  const markerUtf8 = canonical({ format: 1, invocationId, runId: id, mode: 'consumer', runRoot, transient, retained, leaseBindingSha256 });
  const marker = { path: `${runRoot.path}/.014-owner.json`, dev: '1', ino: '108', sha256: hash(markerUtf8) };
  const packAuthority = authority(members());
  const launchAuthority = { format: 1, invocationId, runId: id, mode: 'consumer', runRoot, transient, retained, marker, packageRoot, leaseDirectory, leaseOwner, leaseBindingSha256, packAuthority, packAuthoritySha256: hash(canonical(packAuthority)), artifactPath: null } as const;
  const authorityFile = { path: `${controlRoot.path}/launch-authority.json`, dev: '1', ino: '109', sha256: hash(canonical(launchAuthority)) };
  const body = { format: 1, invocationId, runId: id, mode: 'consumer', runRoot, controlRoot, authorityFile } as const;
  const proof = decodeLaunchProof({ ...body, invocationBindingSha256: hash(canonical(body)) });
  const observed: LaunchObservation = { authority: launchAuthority, authorityFile, controlRoot, runRoot, transient, retained, marker, markerUtf8, packageRoot, leaseDirectory, leaseOwner, cancelled: false };
  return { proof, observed, authority: launchAuthority, raw: { authorized: true, mode: 'consumer', runDir: runRoot.path } as const };
}
test('T014-L01: independent creation proof A and actual observations A admit pure request', () => {
  const a = launchData();
  const admitted = admits(() => validateLaneRequest(a.raw, a.proof, a.observed));
  check(admitted.runId === a.proof.runId && admitted.invocationBindingSha256 === a.proof.invocationBindingSha256 && admitted.packAuthoritySha256 === a.authority.packAuthoritySha256);
});
test('T014-L02: foreign/missing/inode/hash/lease/cancel observations reject without effects', () => {
  const a = launchData(); const b = launchData('B');
  admits(() => validateLaneRequest(a.raw, a.proof, a.observed));
  admits(() => validateLaneRequest(b.raw, b.proof, b.observed));
  rejects(() => validateLaneRequest(a.raw, a.proof, b.observed));
  const observations: LaunchObservation[] = [
    { ...a.observed, runRoot: { ...a.observed.runRoot, ino: '901' } },
    { ...a.observed, controlRoot: b.observed.controlRoot },
    { ...a.observed, authorityFile: { ...a.observed.authorityFile, sha256: hash('forged-file') } },
    { ...a.observed, authorityFile: { ...a.observed.authorityFile, ino: '902' } },
    { ...a.observed, marker: { ...a.observed.marker, sha256: hash('forged-marker') } },
    { ...a.observed, markerUtf8: '{}' },
    { ...a.observed, leaseOwner: { ...a.observed.leaseOwner, ino: '903' } },
    { ...a.observed, leaseDirectory: { ...a.observed.leaseDirectory, ino: '904' } },
    { ...a.observed, transient: { ...a.observed.transient, path: `${a.raw.runDir}/other` } },
    { ...a.observed, cancelled: true },
  ];
  for (const observed of observations) rejects(() => validateLaneRequest(a.raw, a.proof, observed));
  for (const raw of [null, false, {}, { ...a.raw, authorized: false }, { ...a.raw, endpoint: 'not-an-endpoint' }, { ...a.raw, env: {} }, { ...a.raw, pid: 7 }, { ...a.raw, callback: () => undefined }, { ...a.raw, runDir: 'relative' }, { ...a.raw, mode: 'example' }, { ...a.raw, artifactPath: '/unowned/other.tgz' }]) rejects(() => validateLaneRequest(raw, a.proof, a.observed));
  rejects(() => decodeLaunchProof({ ...a.proof, runRoot: { ...a.proof.runRoot, symbolicLink: true } }));
  rejects(() => decodeLaunchProof({ ...a.proof, invocationBindingSha256: 'bad' }));
  rejects(() => decodeLaunchProof({ ...a.proof, runRoot: undefined }));
  // No effect API/port is supplied to the pure validator, and no runtime is called.
});

const identity = { runId: 'b'.repeat(32), invocationBindingSha256: hash('bound-test-invocation') } as const;
function control(role: 'parent' | 'worker' = 'worker'): ExecutionControl {
  const value = createExecutionControl({ role, ...identity });
  value.accept({ kind: 'AUTHORITY', valid: true });
  return value;
}
function init(sequence = 1) {
  const sha512 = createHash('sha512').update('offline-artifact').digest();
  return { protocolVersion: 1, runId: identity.runId, sequence, kind: 'INIT', lane: 'nest-esm', artifactPath: `${tmpRoot}/offline-data.tgz`, artifactSha256: hash('offline-artifact'), artifactSha512: sha512.toString('hex'), sri: `sha512-${sha512.toString('base64')}`, contentManifestSha256: hash('offline-manifest'), fixture: { host: '127.0.0.1', port: 35432, database: 'fixture', user: 'fixture_app', password: 'synthetic-unit-data-not-used-for-login', tarballSha256: hash('offline-artifact') } };
}
function stop(sequence = 2) { return { protocolVersion: 1, runId: identity.runId, sequence, kind: 'STOP' }; }
function closed(sequence = 1) { return { protocolVersion: 1, runId: identity.runId, sequence, kind: 'CLOSED', closeAcknowledged: true, pendingWork: 0, probePoolsClosed: true }; }
function received(value: ExecutionControl, message: unknown) { return value.accept({ kind: 'MESSAGE', direction: 'received', value: message }); }
function drainedParent(): ExecutionControl {
  const value = control('parent');
  value.accept({ kind: 'FIXTURE_OWNED' }); value.accept({ kind: 'CHILD_STARTED' });
  value.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
  value.accept({ kind: 'MESSAGE', direction: 'sent', value: stop() });
  received(value, closed()); value.accept({ kind: 'WORK_SETTLED' });
  value.accept({ kind: 'CHILD_CLOSED', natural: true, streamsClosed: true, descendantsEmpty: true });
  value.accept({ kind: 'ORACLE_SETTLED' });
  return value;
}
function counterPorts(owner: () => Promise<boolean> = async () => true) {
  const calls: string[] = [];
  const ports: CleanupPorts = { assertCurrentOwnership: owner, cleanupFixture: async () => { calls.push('fixture'); }, removeTransient: async () => { calls.push('transient'); } };
  return { calls, ports };
}
test('T014-G01: invalid authority admits no effect and cannot settle successful', async () => {
  const value = createExecutionControl({ role: 'parent', ...identity });
  const step = value.accept({ kind: 'AUTHORITY', valid: false });
  check(step.actions.includes('REJECT') && !step.actions.includes('ADMIT_LOCAL_EFFECTS'));
  const ports = counterPorts(); await performCleanupStep(value, ports.ports);
  check(ports.calls.length === 0 && value.settle().ok === false);
  rejects(() => control().settle());
});
test('T014-G02: real worker guard rejects replay/extra/schema/size/direction/run without second startup', () => {
  for (const packet of [
    { ...init(), extra: true }, { ...init(), sequence: 0 }, { ...init(), sequence: 1.5 },
    { ...init(), runId: 'c'.repeat(32) }, { ...init(), fixture: { ...init().fixture, host: '192.0.2.1' } },
    { ...init(), fixture: { ...init().fixture, password: 'x'.repeat(32769) } }, null, [], false,
  ]) {
    // Positive counterfactual and mutant each start from a fresh authorized IDLE.
    const positive = received(control(), init());
    check(positive.actions.filter(action => action === 'START_APP').length === 1);
    const firstInvalid = received(control(), packet);
    check(firstInvalid.actions.includes('REJECT') && !firstInvalid.actions.includes('START_APP') && !firstInvalid.actions.includes('RUN_PROBES'));
  }
  for (const replay of [init(), init(2)]) {
    const value = control(); check(received(value, init()).actions.includes('START_APP'));
    const repeated = received(value, replay);
    check(repeated.actions.includes('REJECT') && !repeated.actions.includes('START_APP'));
  }
  const wrongDirection = control();
  const rejected = wrongDirection.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
  check(rejected.actions.includes('REJECT') && !rejected.actions.includes('START_APP'));
  const separate = control(); check(received(separate, init()).actions.includes('START_APP'));
});
test('T014-G03: accepted unknown packet is a closed detached snapshot', () => {
  const value = control(); const packet = init(); const accepted = received(value, packet);
  check(accepted.message.present);
  packet.fixture.host = '192.0.2.1'; packet.artifactSha256 = hash('mutated-after-accept');
  if (accepted.message.present) {
    const copy = accepted.message.value;
    check(copy.kind === 'INIT');
    if (copy.kind === 'INIT') check(copy.fixture.host === '127.0.0.1' && copy.artifactSha256 === hash('offline-artifact'));
  }
});
test('T014-G04: STOP before INIT never starts app; START_PENDING cancellation never sends READY', async () => {
  const early = control();
  const stopped = received(early, stop(1)); check(!stopped.actions.includes('START_APP'));
  const late = received(early, init(2)); check(late.actions.includes('REJECT') && !late.actions.includes('START_APP'));
  const pending = control(); received(pending, init());
  const cancellation = pending.accept({ kind: 'CANCEL' });
  check(cancellation.actions.includes('WAIT_STARTUP') && !cancellation.actions.includes('SEND_CLOSED'));
  const ports = counterPorts(); await performCleanupStep(pending, ports.ports); check(ports.calls.length === 0);
  const started = pending.accept({ kind: 'START_SUCCEEDED' });
  check(started.actions.includes('CLOSE_APP') && !started.actions.includes('SEND_READY') && !started.actions.includes('SEND_CLOSED'));
  const work = pending.accept({ kind: 'WORK_SETTLED' }); check(!work.actions.includes('SEND_CLOSED'));
  const app = pending.accept({ kind: 'APP_CLOSED' }); check(app.actions.includes('SEND_CLOSED'));
  check(!pending.view().startPending && pending.view().workSettled && pending.view().appClosed);
});
test('T014-G05: START_FAILED settles startup but does not fabricate APP_CLOSED/ACK', () => {
  const value = control(); received(value, init());
  value.accept({ kind: 'FAILURE', stage: 'primary', reason: undefined });
  value.accept({ kind: 'START_FAILED' });
  check(!value.view().startPending && !value.view().closeAck && value.view().primaryPresent);
});
test('T014-G06: natural close without CLOSED ACK then deadline retains PG and transient', async () => {
  const value = control('parent'); value.accept({ kind: 'FIXTURE_OWNED' }); value.accept({ kind: 'CHILD_STARTED' });
  value.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
  value.accept({ kind: 'WORK_SETTLED' });
  value.accept({ kind: 'CHILD_CLOSED', natural: true, streamsClosed: true, descendantsEmpty: true });
  const step = value.accept({ kind: 'DEADLINE' });
  check(value.view().uncertain && step.actions.includes('RETAIN_OWNED'));
  const ports = counterPorts(); await performCleanupStep(value, ports.ports); await performCleanupStep(value, ports.ports);
  check(ports.calls.length === 0 && !value.settle().ok);
});
test('T014-G07: every natural/streams/descendants condition is mandatory for cleanup', async () => {
  for (const flags of [
    { natural: false, streamsClosed: true, descendantsEmpty: true },
    { natural: true, streamsClosed: false, descendantsEmpty: true },
    { natural: true, streamsClosed: true, descendantsEmpty: false },
  ]) {
    const value = control('parent'); value.accept({ kind: 'FIXTURE_OWNED' }); value.accept({ kind: 'CHILD_STARTED' });
    value.accept({ kind: 'MESSAGE', direction: 'sent', value: init() }); value.accept({ kind: 'MESSAGE', direction: 'sent', value: stop() });
    received(value, closed()); value.accept({ kind: 'WORK_SETTLED' }); value.accept({ kind: 'CHILD_CLOSED', ...flags });
    value.accept({ kind: 'ORACLE_SETTLED' }); const ports = counterPorts(); await performCleanupStep(value, ports.ports);
    check(value.view().uncertain && ports.calls.length === 0);
  }
});
test('T014-G08: actual cleanup reserves before await, fixture once then transient once', async () => {
  const value = drainedParent(); const order: string[] = [];
  let release: (() => void) | undefined;
  const barrier = new Promise<void>(resolveBarrier => { release = resolveBarrier; });
  let checks = 0;
  const ports: CleanupPorts = {
    assertCurrentOwnership: async () => { checks += 1; await barrier; return true; },
    cleanupFixture: async () => { order.push('fixture'); }, removeTransient: async () => { order.push('transient'); },
  };
  const first = performCleanupStep(value, ports); const competing = performCleanupStep(value, ports);
  check(checks === 1 && order.length === 0); check(release !== undefined);
  if (release !== undefined) release();
  await Promise.all([first, competing]);
  check(order.length === 1 && order[0] === 'fixture');
  await performCleanupStep(value, ports); await performCleanupStep(value, ports);
  check(order.length === 2 && order[1] === 'transient' && checks === 2 && value.view().fixtureRemoved && value.view().transientRemoved);
  check(value.settle().ok && Object.is(value.settle(), value.settle()));
});
test('T014-G09: ownership false or throw never calls either removal; cleanup throw retains', async () => {
  for (const ownership of [async () => false, async (): Promise<boolean> => { throw undefined; }]) {
    const value = drainedParent(); const ports = counterPorts(ownership);
    await performCleanupStep(value, ports.ports);
    check(ports.calls.length === 0 && value.view().uncertain && !value.settle().ok);
  }
  const value = drainedParent(); let removed = 0;
  await performCleanupStep(value, { assertCurrentOwnership: async () => true, cleanupFixture: async () => { throw false; }, removeTransient: async () => { removed += 1; } });
  await performCleanupStep(value, counterPorts().ports);
  check(value.view().uncertain && removed === 0 && !value.settle().ok);
});
test('T014-G10: falsy reasons, Object.is dedupe, opaque Aggregate and terminal memoization', async () => {
  for (const reason of [undefined, null, false, 0, '']) {
    const value = control('parent'); value.accept({ kind: 'FAILURE', stage: 'primary', reason });
    await performCleanupStep(value, counterPorts().ports);
    const result = value.settle(); check(!result.ok);
    if (!result.ok) check(Object.is(result.reason, reason));
    check(Object.is(result, value.settle()));
  }
  const shared = {}; const opaque = new AggregateError([false, null], 'unit-opaque');
  const value = control('parent');
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: shared });
  value.accept({ kind: 'FAILURE', stage: 'primary', reason: undefined });
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: shared });
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: opaque });
  await performCleanupStep(value, counterPorts().ports);
  const result = value.settle(); check(!result.ok);
  if (!result.ok) {
    check(result.reason instanceof AggregateError);
    if (result.reason instanceof AggregateError) {
      const errors: readonly unknown[] = result.reason.errors;
      check(errors.length === 3 && Object.is(errors[0], undefined) && Object.is(errors[1], shared) && Object.is(errors[2], opaque));
    }
  }
  check(Object.is(result, value.settle()));
});

function ready(sequence = 1) {
  const data = init();
  return { protocolVersion: 1, runId: identity.runId, sequence, kind: 'READY', observedArtifactSha256: data.artifactSha256, observedArtifactSha512: data.artifactSha512, sri: data.sri, installedContentManifestSha256: data.contentManifestSha256, packageName: fixturePackage.name, packageVersion: fixturePackage.version, url: 'http://127.0.0.1:35433/' };
}
test('F014-NC-01: real READY producer canonicalizes Nest URLs and original guards require the valid protocol phase', () => {
  for (const raw of ['http://127.0.0.1:64994', 'http://127.0.0.1:64995', 'http://127.0.0.1:35433/', 'http://127.0.0.1:1', 'http://127.0.0.1:65535/']) {
    const url = canonicalWorkerReadyUrl(raw);
    check(url === (raw.endsWith('/') ? raw : raw + '/') && canonicalWorkerReadyUrl(url) === url);
    const worker = control(); check(received(worker, init()).actions.includes('START_APP'));
    check(worker.accept({ kind: 'START_SUCCEEDED' }).actions.includes('SEND_READY'));
    const sent = worker.accept({ kind: 'MESSAGE', direction: 'sent', value: { ...ready(), url } });
    check(sent.message.present && !sent.actions.includes('REJECT') && worker.view().phase === 'READY');
    const parent = control('parent'); parent.accept({ kind: 'CHILD_STARTED' });
    parent.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
    const accepted = received(parent, { ...ready(), url });
    check(accepted.message.present && !accepted.actions.includes('REJECT') && parent.view().phase === 'READY');
  }
  const rawWorker = control(); received(rawWorker, init()); rawWorker.accept({ kind: 'START_SUCCEEDED' });
  const rawRejected = rawWorker.accept({ kind: 'MESSAGE', direction: 'sent', value: { ...ready(), url: 'http://127.0.0.1:64994' } });
  check(rawRejected.actions.includes('REJECT') && !rawRejected.message.present);
  const outOfPhase = control();
  check(outOfPhase.accept({ kind: 'MESSAGE', direction: 'sent', value: { ...ready(), url: canonicalWorkerReadyUrl('http://127.0.0.1:64994') } }).actions.includes('REJECT'));
});
test('F014-NC-01: real READY producer rejects external, aliased or non-root URLs without relaxing the decoder', () => {
  for (const raw of [
    'https://127.0.0.1:35433/', 'ftp://127.0.0.1:35433/', 'http://192.0.2.1:35433/', 'http://10.0.0.1:35433/',
    'http://localhost:35433/', 'http://127.0.0.2:35433/', 'http://127.1:35433/', 'http://[::1]:35433/',
    'http://127.0.0.1/', 'http://127.0.0.1:0/', 'http://127.0.0.1:-1/', 'http://127.0.0.1:65536/', 'http://127.0.0.1:035433/',
    'http://127.0.0.1:80/', 'http://127.0.0.1:35433/path', 'http://127.0.0.1:35433/path/..', 'http://127.0.0.1:35433//',
    'http://127.0.0.1:35433/?query=1', 'http://127.0.0.1:35433/?', 'http://127.0.0.1:35433/#hash', 'http://127.0.0.1:35433/#',
    'http://user:password@127.0.0.1:35433/', 'http://@127.0.0.1:35433/', ' http://127.0.0.1:35433/', 'http://127.0.0.1:35433/\n',
  ]) rejects(() => canonicalWorkerReadyUrl(raw));
});
/** Event source/pg port only: all drain decisions belong to the real helper. */
class WorkerPoolDrainFixture extends EventEmitter {
  totalCount = 0;
  waitingCount = 0;
  endCalls = 0;
  endResult: Promise<void> = Promise.resolve();
  end(): Promise<void> { this.endCalls++; return this.endResult; }
}
test('F014-WR-01: real pool close ignores an old empty generation and outsider remove, then waits for the last current client', async () => {
  const pool = new WorkerPoolDrainFixture(), a = {}, b = {}, outsider = {};
  const resources = new Set([pool]);
  const close = createWorkerPoolClose(pool, assert.equal, () => { resources.delete(pool); });
  pool.emit('connect', a); pool.emit('remove', a); pool.emit('connect', b);
  let endDone: () => void = () => { throw new Error('T014_END_NOT_BOUND'); };
  pool.endResult = new Promise<void>(resolve => { endDone = resolve; });
  const first = close(); check(first === close());
  let settled = false; void first.then(() => { settled = true; }, () => { settled = true; });
  await Promise.resolve(); check(pool.endCalls === 1);
  endDone(); await pool.endResult;
  // end has resolved with total/waiting0 while B is still tracked.
  check(!settled && resources.has(pool));
  pool.emit('remove', outsider); await Promise.resolve();
  check(!settled && resources.has(pool));
  pool.emit('remove', b); await first;
  check(!resources.has(pool) && pool.endCalls === 1 && first === close());
  await close(); check(pool.endCalls === 1);
});
test('F014-WR-01: zero-client close shares one Promise and calls end only once before and after success', async () => {
  const pool = new WorkerPoolDrainFixture(); let drained = 0;
  const close = createWorkerPoolClose(pool, assert.equal, () => { drained++; });
  const first = close(), second = close(); check(first === second);
  await Promise.all([first, second]); check(pool.endCalls === 1 && drained === 1);
  check(close() === first); await close(); check(pool.endCalls === 1 && drained === 1);
});
test('F014-WR-01: end rejection keeps its opaque identity and failed resource without a second end or clean retry', async () => {
  const pool = new WorkerPoolDrainFixture(), client = {}, opaque = Object.freeze({ failure: 'opaque-end' });
  const resources = new Set([pool]);
  const close = createWorkerPoolClose(pool, assert.equal, () => { resources.delete(pool); });
  pool.emit('connect', client);
  let rejectEnd: (reason: unknown) => void = () => { throw new Error('T014_END_NOT_BOUND'); };
  pool.endResult = new Promise<void>((_resolve, reject) => { rejectEnd = reject; });
  const first = close(); check(first === close());
  const failed = assert.rejects(first, (reason: unknown) => Object.is(reason, opaque));
  await Promise.resolve(); rejectEnd(opaque); await failed;
  pool.emit('remove', client);
  check(close() === first && resources.has(pool));
  await assert.rejects(close(), (reason: unknown) => Object.is(reason, opaque));
  check(pool.endCalls === 1 && resources.has(pool));
});
test('F014-WR-01: total, waiting and error assertions stay fail-closed and cache the same rejection after counter repair', async () => {
  for (const invalid of ['total', 'waiting', 'error'] as const) {
    const pool = new WorkerPoolDrainFixture(), resources = new Set([pool]);
    const close = createWorkerPoolClose(pool, assert.equal, () => { resources.delete(pool); });
    if (invalid === 'total') pool.totalCount = 1;
    else if (invalid === 'waiting') pool.waitingCount = 1;
    else pool.emit('error', new Error('owned fixture pool error'));
    const first = close();
    const failure = await first.then(() => { throw new Error('T014_EXPECTED_DRAIN_FAILURE'); }, (reason: unknown) => reason);
    check(failure instanceof Error && failure.name === 'AssertionError');
    pool.totalCount = 0; pool.waitingCount = 0;
    check(first === close() && resources.has(pool));
    await assert.rejects(close(), (reason: unknown) => Object.is(reason, failure));
    check(pool.endCalls === 1 && resources.has(pool));
  }
});
function workingWorker(): ExecutionControl {
  const value = control(); received(value, init()); value.accept({ kind: 'START_SUCCEEDED' });
  value.accept({ kind: 'MESSAGE', direction: 'sent', value: ready() });
  received(value, { protocolVersion: 1, runId: identity.runId, sequence: 2, kind: 'RUN_PROBES' });
  return value;
}
function programPackets() {
  return [
    { caseId: 'I-AUTH/CANON', outcome: 'PASS', observations: { kind: 'observed', value: { missingWorkCalls: 0, deniedWorkCalls: 0, canonicalWorkCalls: 1, canonicalIdentityMatched: true, canonicalSettingMatched: true, canonicalDatasetMatched: true } } },
    { caseId: 'I-SQL', outcome: 'PASS', observations: { kind: 'observed', value: { scenarios: ['SELECT_A', 'SELECT_B', 'RELATION_A', 'RELATION_B', 'RAW_A', 'RAW_B', 'MISSING_SETTING'].map(id => ({ id, rowCount: id === 'MISSING_SETTING' ? 0 : 1, childCount: id.startsWith('RELATION_') ? 1 : null, datasetMatched: true, settingMatched: id === 'MISSING_SETTING' ? null : true })), role: { sessionEqualsCurrent: true, appRoleMatched: true, superuser: false, bypassRls: false, memberships: 0, ownsObjects: false } } } },
    { caseId: 'I-TX', outcome: 'PASS', observations: { kind: 'observed', value: { rootThrowRejected: true, rootRollbackRejected: true, primaryIdentityMatched: true, childRollbackRejected: true, parentContinued: true, parentIdentityMatched: true, sqlFailureRejected: true, sqlState: { kind: 'observed', value: '22012' } } } },
    reuseCase(), concurrentCase(),
    { caseId: 'I-TIMEOUT/LIMIT', outcome: 'PASS', observations: { kind: 'observed', value: { timeoutRejected: true, timeoutSqlState: { kind: 'observed', value: '57014' }, closedGetterRejected: true, suspendedParentRejected: true, nestingSerialMatched: true, sqlCancellationPromised: false } } },
    contextCaseData(),
  ];
}
function contextCaseData(): CaseResultFor<'I-CONTEXT'> {
  const scenarios = ['subject-only', 'organization-A', 'organization-B', 'organization-text', 'accounts-subject', 'raw', 'prepared', 'crud', 'spoof', 'cross-organization', 'optional-empty', 'optional-omitted', 'residual-all-keys', 'nested-snapshot', 'di-sync', 'di-mixed-denied', 'concurrent'] as const;
  const http = ['identity-A', 'identity-B', 'accounts-A', 'accounts-B', 'spoof', 'downgrade', 'empty-dependent', 'empty-independent', 'unauthenticated'] as const;
  return { caseId: 'I-CONTEXT', outcome: 'PASS', observations: { kind: 'observed', value: {
    scenarios: scenarios.map(id => ({ id, matched: true })), reusePids: [71, 71, 71, 71, 71, 71], localRollbackPids: [72, 72, 72], discardPids: [73, 74],
    empty: { acquireBefore: 0, acquireAfter: 0, workCalls: 0, code: 'CONTEXT_EMPTY_DENIED' },
    http: http.map(id => ({ id, status: id === 'spoof' || id === 'empty-dependent' ? 403 : id === 'downgrade' ? 400 : id === 'unauthenticated' ? 401 : 200, matched: true })),
    oracleBefore: true, oracleAfter: true,
  } } };
}
test('T017 report oracle rejects false rollback/reuse/authority/HTTP claims independently', () => {
  const data = contextCaseData(); admits(() => assertInstalledCase(data));
  const facts = data.observations.kind === 'observed' ? data.observations.value : undefined;
  if (!facts) throw new Error('T017_DATA_INVALID');
  for (const changed of [
    { ...facts, reusePids: [71, 72, 73, 74, 75, 76] }, { ...facts, localRollbackPids: [72, 73, 74] },
    { ...facts, discardPids: [73, 73] }, { ...facts, empty: { ...facts.empty, acquireAfter: 1 } },
    { ...facts, oracleAfter: false }, { ...facts, scenarios: facts.scenarios.filter(s => s.id !== 'cross-organization') },
    { ...facts, http: facts.http.map(h => h.id === 'downgrade' ? { ...h, status: 200 } : h) },
  ]) rejects(() => assertInstalledCase({ ...data, observations: { kind: 'observed', value: changed } }));
});
test('T014-G11: actual PROBES_DONE guard consumes new closed cases, not removed aliases', () => {
  const complete = { protocolVersion: 1, runId: identity.runId, sequence: 2, kind: 'PROBES_DONE', cases: programPackets() };
  const valid = workingWorker().accept({ kind: 'MESSAGE', direction: 'sent', value: complete });
  check(!valid.actions.includes('REJECT') && valid.message.present);
  const invalidPackets: unknown[] = [
    { ...complete, reusePid: 41, concurrentPids: [41, 42] },
    { ...complete, cases: programPackets().slice(1) },
    { ...complete, cases: [...programPackets(), reuseCase()] },
    { ...complete, cases: programPackets().map(item => ({ ...item, passed: true })) },
    { ...complete, cases: programPackets().map(item => item.caseId === 'I-REUSE' ? reuseCase(0) : item) },
    { ...complete, cases: programPackets().map(item => item.caseId === 'I-REUSE' ? { ...reuseCase(), observations: { kind: 'observed', value: { ...reuseCase().observations.value, privateExtra: 'unit-data' } } } : item) },
  ];
  for (const packet of invalidPackets) check(workingWorker().accept({ kind: 'MESSAGE', direction: 'sent', value: packet }).actions.includes('REJECT'));
  const wrongChannel = workingWorker(); check(received(wrongChannel, complete).actions.includes('REJECT'));
});
test('T014-G12: READY replay/foreign URL, incomplete ACK and missing oracle cannot authorize cleanup', async () => {
  for (const packet of [{ ...ready(), url: 'http://192.0.2.1/' }, { ...ready(), url: 'http://127.0.0.1:35433/?private=1' }, { ...ready(), observedArtifactSha256: 'bad' }]) {
    const value = control('parent'); value.accept({ kind: 'CHILD_STARTED' }); value.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
    check(received(value, packet).actions.includes('REJECT'));
  }
  const duplicate = control('parent'); duplicate.accept({ kind: 'CHILD_STARTED' }); duplicate.accept({ kind: 'MESSAGE', direction: 'sent', value: init() });
  check(!received(duplicate, ready()).actions.includes('REJECT'));
  check(received(duplicate, ready(2)).actions.includes('REJECT'));
  for (const packet of [{ ...closed(), pendingWork: 1 }, { ...closed(), closeAcknowledged: false }, { ...closed(), probePoolsClosed: false }]) {
    const value = control('parent'); value.accept({ kind: 'FIXTURE_OWNED' }); value.accept({ kind: 'CHILD_STARTED' });
    value.accept({ kind: 'MESSAGE', direction: 'sent', value: init() }); value.accept({ kind: 'MESSAGE', direction: 'sent', value: stop() });
    check(received(value, packet).actions.includes('REJECT'));
    value.accept({ kind: 'DEADLINE' }); const ports = counterPorts(); await performCleanupStep(value, ports.ports); check(ports.calls.length === 0);
  }
  const noOracle = control('parent'); noOracle.accept({ kind: 'FIXTURE_OWNED' }); noOracle.accept({ kind: 'WORK_SETTLED' });
  const ports = counterPorts(); await performCleanupStep(noOracle, ports.ports); check(ports.calls.length === 0);
});
test('T014-G13: unbound resources and duplicate STOP cannot create authority or reopen work', () => {
  const unbound = createExecutionControl({ role: 'parent', ...identity });
  const rejected = unbound.accept({ kind: 'FIXTURE_OWNED' });
  check(rejected.actions.includes('REJECT') && !unbound.view().fixtureOwned && !unbound.view().authorityValid);
  const worker = control(); received(worker, stop(1));
  const duplicate = received(worker, stop(2));
  check(duplicate.actions.includes('REJECT') && !duplicate.actions.includes('START_APP'));
});
test('T014-G14: Object.is distinguishes signed zeros and deduplicates NaN', async () => {
  const value = control('parent');
  value.accept({ kind: 'FAILURE', stage: 'primary', reason: 0 });
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: -0 });
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: Number.NaN });
  value.accept({ kind: 'FAILURE', stage: 'cleanup', reason: Number.NaN });
  await performCleanupStep(value, counterPorts().ports);
  const result = value.settle(); check(!result.ok);
  if (!result.ok) {
    check(result.reason instanceof AggregateError);
    if (result.reason instanceof AggregateError) {
      const errors: readonly unknown[] = result.reason.errors;
      check(errors.length === 3 && Object.is(errors[0], 0) && Object.is(errors[1], -0) && Object.is(errors[2], Number.NaN));
    }
  }
});
test('T014-G15: drained oracle failure preserves primary while permitting owned cleanup; late authority loss retains', async () => {
  const primary = {};
  const value = control('parent'); value.accept({ kind: 'FIXTURE_OWNED' }); value.accept({ kind: 'WORK_SETTLED' });
  value.accept({ kind: 'FAILURE', stage: 'primary', reason: primary }); value.accept({ kind: 'ORACLE_SETTLED' });
  const ports = counterPorts(); await performCleanupStep(value, ports.ports); await performCleanupStep(value, ports.ports);
  check(ports.calls.length === 2 && ports.calls[0] === 'fixture' && ports.calls[1] === 'transient');
  const result = value.settle(); check(!result.ok); if (!result.ok) check(Object.is(result.reason, primary));
  const lost = drainedParent(); lost.accept({ kind: 'AUTHORITY', valid: false }); const retained = counterPorts();
  await performCleanupStep(lost, retained.ports); check(retained.calls.length === 0 && lost.view().uncertain && !lost.settle().ok);
});

function reuseCase(pid = 41) {
  return { caseId: 'I-REUSE', outcome: 'PASS', observations: { kind: 'observed', value: { trace: [
    { frameId: 'reuse-1-A', ordinal: 1, pid, rowCount: 1, settingMatched: true, datasetMatched: true },
    { frameId: 'reuse-2-B', ordinal: 2, pid, rowCount: 1, settingMatched: true, datasetMatched: true },
    { frameId: 'reuse-3-A', ordinal: 3, pid, rowCount: 1, settingMatched: true, datasetMatched: true },
  ], outsideTransactionRows: 0 } } };
}
function concurrentCase() {
  return { caseId: 'I-CONCURRENT', outcome: 'PASS', observations: { kind: 'observed', value: { events: [
    { kind: 'entered', frameId: 'concurrent-A', ordinal: 1 }, { kind: 'entered', frameId: 'concurrent-B', ordinal: 2 },
    { kind: 'pid-observed', frameId: 'concurrent-A', ordinal: 3, pid: 41 }, { kind: 'pid-observed', frameId: 'concurrent-B', ordinal: 4, pid: 42 },
    { kind: 'barrier-released', ordinal: 5 }, { kind: 'settled', frameId: 'concurrent-A', ordinal: 6, pid: 41 }, { kind: 'settled', frameId: 'concurrent-B', ordinal: 7, pid: 42 },
  ], results: [ { frameId: 'concurrent-A', pid: 41, rowCount: 1, settingMatched: true, datasetMatched: true }, { frameId: 'concurrent-B', pid: 42, rowCount: 1, settingMatched: true, datasetMatched: true } ] } } };
}
test('T014-R01: Test2 real report assertions distinguish forged PID/order despite declared PASS', () => {
  const source = members(), packAuthority = authority(source);
  admits(() => inspect(source, packAuthority));
  admits(() => assertInstalledCase(reuseCase())); admits(() => assertInstalledCase(concurrentCase()));
  rejects(() => assertInstalledCase(reuseCase(0)));
  const different = reuseCase(); const middle = different.observations.value.trace[1]; if (middle !== undefined) middle.pid = 42;
  rejects(() => assertInstalledCase(different));
  const reordered = reuseCase(); reordered.observations.value.trace.reverse(); rejects(() => assertInstalledCase(reordered));
  const late = concurrentCase(); const released = late.observations.value.events.find(item => item.kind === 'barrier-released'); if (released !== undefined) released.ordinal = 3;
  rejects(() => assertInstalledCase(late));
  const samePid = concurrentCase(); for (const event of samePid.observations.value.events) if ('pid' in event) event.pid = 41;
  for (const result of samePid.observations.value.results) result.pid = 41;
  rejects(() => assertInstalledCase(samePid));
  const missing = concurrentCase(); missing.observations.value.events.pop(); rejects(() => assertInstalledCase(missing));
  rejects(() => assertInstalledCase({ ...reuseCase(), observations: { kind: 'not-observed', reason: 'NOT_STARTED' } }));
  rejects(() => assertInstalledCase({ ...reuseCase(), privateExtra: 'unit-data' }));
  rejects(() => assertInstalledReport({ outcome: 'LOCAL_CANDIDATE_READY_FOR_QA', lanes: [], caseIds: [] }, packAuthority));
});
test('T014-R02: closed unknown report/case schemas do not execute getters or own toJSON', () => {
  let calls = 0;
  const forged = Object.defineProperty({}, 'caseId', { enumerable: true, get: () => { calls += 1; return 'I-REUSE'; } });
  rejects(() => assertInstalledCase(forged));
  rejects(() => assertInstalledCase({ ...reuseCase(), toJSON: () => { calls += 1; return {}; } }));
  rejects(() => assertInstalledCase(Object.defineProperty(reuseCase(), 'toJSON', { value: () => { calls += 1; return {}; } })));
  check(calls === 0);
});
test('T014-R03: programmatic flags/counts/SQLSTATE facts are checked, not only case outcomes', () => {
  for (const packet of programPackets()) admits(() => assertInstalledCase(packet));
  rejects(() => assertInstalledCase({ caseId: 'I-AUTH/CANON', outcome: 'PASS', observations: { kind: 'observed', value: { missingWorkCalls: 1, deniedWorkCalls: 0, canonicalWorkCalls: 1, canonicalIdentityMatched: true, canonicalSettingMatched: true, canonicalDatasetMatched: true } } }));
  rejects(() => assertInstalledCase({ caseId: 'I-TIMEOUT/LIMIT', outcome: 'PASS', observations: { kind: 'observed', value: { timeoutRejected: true, timeoutSqlState: { kind: 'observed', value: 'OTHER' }, closedGetterRejected: true, suspendedParentRejected: true, nestingSerialMatched: true, sqlCancellationPromised: false } } }));
  admits(() => assertInstalledCase({ caseId: 'I-SQL', outcome: 'NOT_RUN', observations: { kind: 'not-observed', reason: 'G5_BLOCKED' } }));
});
test('T014-R04: HTTP and oracle facts reject semantic mismatch without dumping bodies/rows', () => {
  const response = { method: 'GET', route: '/parents', status: { kind: 'observed', value: 200 }, responseCompleted: true, bodyShapeMatched: { kind: 'observed', value: true }, dataset: { kind: 'observed', value: { parentCount: 1, relatedParentCount: 1, childCount: 1, matched: true } }, redaction: { checked: true, leakDetected: false } };
  admits(() => assertInstalledCase({ caseId: 'H-GET-A', outcome: 'PASS', observations: { kind: 'observed', value: response } }));
  for (const value of [{ ...response, status: { kind: 'observed', value: 403 } }, { ...response, redaction: { checked: true, leakDetected: true } }, { ...response, dataset: { kind: 'observed', value: { parentCount: 0, relatedParentCount: 0, childCount: 0, matched: true } } }]) rejects(() => assertInstalledCase({ caseId: 'H-GET-A', outcome: 'PASS', observations: { kind: 'observed', value } }));
  const oracle = { stage: 'final', expectedRowCount: 20, validatedRowCount: { kind: 'observed', value: 20 }, matched: true, order: 'PROFILE_THEN_IDENTITY_LEXICAL' };
  admits(() => assertInstalledCase({ caseId: 'O-FINAL20', outcome: 'PASS', observations: { kind: 'observed', value: oracle } }));
  rejects(() => assertInstalledCase({ caseId: 'O-FINAL20', outcome: 'PASS', observations: { kind: 'observed', value: { ...oracle, validatedRowCount: { kind: 'observed', value: 18 } } } }));
  rejects(() => assertInstalledCase({ caseId: 'O-FINAL20', outcome: 'PASS', observations: { kind: 'observed', value: { ...oracle, validatedRowCount: { kind: 'not-observed', reason: 'ORACLE_REJECTED' } } } }));
});
test('T014-R05: CLI JSON claims cannot replace native exits, checks, scope or redaction', () => {
  // Data-only counterexamples for the real entry validator, not executed CLI results.
  const process = { kind: 'started', pid: { kind: 'observed', value: 1001 }, nativeExit: 0, signal: null, closed: true, spawnFailed: false, deadlineHit: false, outputLimitHit: false };
  const baseline = { command: 'doctor', process, jsonParsed: true, jsonSchemaVersion: { kind: 'observed', value: 1 }, reportCommand: { kind: 'observed', value: 'doctor' }, reportStatus: { kind: 'observed', value: 'conformant' }, findings: [], findingCount: { kind: 'observed', value: 0 }, checksExecuted: ['inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'], scope: { kind: 'observed', value: { schemas: 1, tables: 2 } }, helpTextMatched: { kind: 'not-observed', reason: 'NOT_APPLICABLE' }, redaction: { checked: true, leakDetected: false } };
  admits(() => assertInstalledCase({ caseId: 'K-BASELINE', outcome: 'PASS', observations: { kind: 'observed', value: baseline } }));
  for (const value of [{ ...baseline, process: { ...process, nativeExit: 3 } }, { ...baseline, findingCount: { kind: 'observed', value: 1 } }, { ...baseline, checksExecuted: [] }, { ...baseline, scope: { kind: 'observed', value: { schemas: 0, tables: 0 } } }, { ...baseline, jsonParsed: false }, { ...baseline, redaction: { checked: false, leakDetected: false } }]) rejects(() => assertInstalledCase({ caseId: 'K-BASELINE', outcome: 'PASS', observations: { kind: 'observed', value } }));
  const cancelled = { ...baseline, process: { ...process, nativeExit: 5 }, reportStatus: { kind: 'observed', value: 'cancelled' }, findings: ['CANCELLED'], findingCount: { kind: 'observed', value: 1 } };
  admits(() => assertInstalledCase({ caseId: 'K-CANCEL', outcome: 'PASS', observations: { kind: 'observed', value: cancelled } }));
  rejects(() => assertInstalledCase({ caseId: 'K-CANCEL', outcome: 'PASS', observations: { kind: 'observed', value: { ...cancelled, process: { ...process, nativeExit: 143 } } } }));
  // Signal delivery is additionally required by assertInstalledReport's matching command.
  const bin = { process, target: { kind: 'observed', value: 'dist/cli/main.js' }, containedLink: true, shebangMatched: true, executable: true, packageName: fixturePackage.name, packageVersion: fixturePackage.version, redaction: { checked: true, leakDetected: false } };
  admits(() => assertInstalledCase({ caseId: 'K-BIN', outcome: 'PASS', observations: { kind: 'observed', value: bin } }));
  rejects(() => assertInstalledCase({ caseId: 'K-BIN', outcome: 'PASS', observations: { kind: 'observed', value: { ...bin, containedLink: false } } }));
});

// F014-T2 batch: complete REPORT DATA fixtures, never executed application/PG/CLI
// evidence. They exercise the real integral validator, not a producer/state model.
const fixtureNotApplicable = { kind: 'not-observed', reason: 'NOT_APPLICABLE' } as const;
const fixtureOuterActive = { kind: 'not-observed', reason: 'OUTER_RUNTIME_ACTIVE' } as const;
function observationData<T>(value: T): Observation<T> { return { kind: 'observed', value }; }
function processData(pid: number, exit = 0): ProcessObservation {
  return { kind: 'started', pid: observationData(pid), nativeExit: exit, signal: null, closed: true, spawnFailed: false, deadlineHit: false, outputLimitHit: false };
}
function childCounterData() {
  const empty = () => ({ spawned: 0, closed: 0, activeAtEnd: 0, streamsOpenAtEnd: 0, forcedTermination: false });
  return { children: { 'core-only': empty(), 'nest-esm': empty(), example: empty(), cli: empty() }, unsafeChildren: false };
}
function countCapturedData(commands: readonly CommandEvidence[]) {
  const state = childCounterData();
  for (const command of commands) {
    if (command.process.kind !== 'started' || command.process.pid.kind !== 'observed' || command.process.signal !== null) throw new Error('F11_COMMAND_DATA_INVALID');
    recordCapturedCommandChildren(state, command.id, command.laneId, { pid: command.process.pid.value, forced: false, signal: null });
  }
  return state;
}
function checkedCaseData(value: unknown): CaseResult { assertInstalledCase(value); return value; }
function g3DiagnosticData(includeMissingDriver = false): readonly Readonly<{ id: G3TupleId; diagnostic: Diagnostic; message: string }>[] {
  // Literal messages from readonly allowedDiagnostics/ADR0005/0007, not tsc output
  // invented as an execution result. Hash messages independently of entry constants.
  const policy = (prefix: string): string => `Class '${prefix}Policy' incorrectly implements interface '${prefix}PolicyConfig'.\n  Types of property 'as' are incompatible.\n    Type '"permissive" | "restrictive" | undefined' is not assignable to type '"permissive" | "restrictive"'.\n      Type 'undefined' is not assignable to type '"permissive" | "restrictive"'.`;
  const role = (prefix: string): string => `Class '${prefix}Role' incorrectly implements interface '${prefix}RoleConfig'.\n  Types of property 'createDb' are incompatible.\n    Type 'boolean | undefined' is not assignable to type 'boolean'.\n      Type 'undefined' is not assignable to type 'boolean'.`;
  const tuples = [
    ['singlestore-driver-8', 'singlestore/driver.d.ts', 8, 47, 'TS2307', "Cannot find module 'mysql2' or its corresponding type declarations."],
    ['singlestore-driver-9', 'singlestore/driver.d.ts', 9, 60, 'TS2307', "Cannot find module 'mysql2/promise' or its corresponding type declarations."],
    ['singlestore-session-9', 'singlestore/session.d.ts', 9, 79, 'TS2307', "Cannot find module 'mysql2/promise' or its corresponding type declarations."],
    ['cockroach-policy-14', 'cockroach-core/policies.d.ts', 14, 15, 'TS2420', policy('Cockroach')],
    ['cockroach-role-7', 'cockroach-core/roles.d.ts', 7, 15, 'TS2420', role('Cockroach')],
    ['pg-policy-14', 'pg-core/policies.d.ts', 14, 15, 'TS2420', policy('Pg')],
    ['pg-role-8', 'pg-core/roles.d.ts', 8, 15, 'TS2420', role('Pg')],
  ] as const;
  return tuples.filter(([, , , , code]) => includeMissingDriver || code === 'TS2420').map(([id, file, line, column, code, message]): Readonly<{ id: G3TupleId; diagnostic: Diagnostic; message: string }> => ({ id, message, diagnostic: { code, location: { kind: 'file', fileLabel: `dependency/drizzle-orm/${file}`, line, column }, messageSha256: hash(message) } }));
}
function httpData(method: 'GET' | 'POST', status: number, counts: readonly [number, number, number] | null): HttpFacts {
  return { method, route: '/parents', status: observationData(status), responseCompleted: true, bodyShapeMatched: observationData(true), dataset: counts === null ? fixtureNotApplicable : observationData({ parentCount: counts[0], relatedParentCount: counts[1], childCount: counts[2], matched: true }), redaction: { checked: true, leakDetected: false } };
}
function installedRuntimeCaseData(): CaseResult[] {
  const cases = programPackets().map(checkedCaseData);
  const singles: readonly (readonly [CaseId, 'GET' | 'POST', number, readonly [number, number, number] | null])[] = [
    ['H-GET-A', 'GET', 200, [1, 1, 1]], ['H-GET-B', 'GET', 200, [1, 1, 1]],
    ['H-NO-BEARER', 'GET', 401, null], ['H-FAKE-BEARER', 'GET', 401, null], ['H-NO-CLAIM', 'GET', 400, null], ['H-BAD-CLAIM', 'GET', 400, null],
    ['H-SPOOF-A-B', 'GET', 403, null], ['H-DUPLICATE-HEADER', 'GET', 400, null],
    ['H-BODY-TENANT', 'POST', 400, null], ['H-BODY-EXTRA', 'POST', 400, null], ['H-BODY-TYPE', 'POST', 400, null], ['H-BODY-ID', 'POST', 400, null], ['H-BODY-LARGE', 'POST', 413, null],
    ['H-POST-A101', 'POST', 201, [1, 0, 0]], ['H-POST-B102', 'POST', 201, [1, 0, 0]], ['H-DUPLICATE-PK', 'POST', 500, null], ['H-DUPLICATE-VALUE', 'POST', 500, null], ['H-AFTER-ERROR', 'GET', 200, [2, 2, 1]],
  ];
  for (const [caseId, method, status, counts] of singles) cases.push(checkedCaseData({ caseId, outcome: 'PASS', observations: observationData(httpData(method, status, counts)) }));
  cases.push(checkedCaseData({ caseId: 'H-PARALLEL', outcome: 'PASS', observations: observationData({ requests: ['p-a1', 'p-b1', 'p-a2', 'p-b2', 'p-a3', 'p-b3', 'p-a4', 'p-b4'].map(requestId => ({ requestId, response: httpData('GET', 200, [1, 1, 1]) })) }) }));
  cases.push(checkedCaseData({ caseId: 'H-ABORT', outcome: 'PASS', observations: observationData({ method: 'GET', route: '/parents', socketOpened: true, abortObserved: true, requestClosed: true, socketClosed: true, responseStatus: { kind: 'not-observed', reason: 'NO_RESPONSE' }, followup: httpData('GET', 200, [2, 2, 1]), sqlCancellationPromised: false }) }));
  for (const [caseId, stage, expected] of [['O-BASELINE18', 'baseline', 18], ['O-AFTER-PROBES18', 'after-probes', 18], ['O-FINAL20', 'final', 20]] as const) cases.push(checkedCaseData({ caseId, outcome: 'PASS', observations: observationData({ stage, expectedRowCount: expected, validatedRowCount: observationData(expected), matched: true, order: 'PROFILE_THEN_IDENTITY_LEXICAL' }) }));
  cases.push(checkedCaseData({ caseId: 'O-COUNTERPROOFS', outcome: 'PASS', observations: observationData({ cases: ['dataset', 'missing-row', 'policy'].map(kind => ({ kind, detected: true, restored: true, validatedRowCount: observationData(18) })) }) }));
  return cases;
}
function fullReportFixture(mode: 'consumer' | 'example' = 'consumer'): { report: RuntimeReport; packAuthority: PackAuthority } {
  const source = members(); const packAuthority = authority(source); const candidate = inspect(source, packAuthority);
  const commands: CommandEvidence[] = [];
  const addCommand = (id: CommandEvidence['id'], laneId: CommandEvidence['laneId'], caseId: CaseId | null = null, exit = 0): CommandEvidence => {
    const ordinal = commands.length + 1; const pid = 5000 + ordinal;
    const command: CommandEvidence = {
      ordinal, id, laneId, caseId, sanitizedArgv: id === 'INSTALL' ? ['node', 'npm', 'install', '--engine-strict'] : id === 'CI' ? ['node', 'npm', 'ci', '--engine-strict']
        : id === 'BUILD' ? ['node', 'fixture-data-only', '--listFiles', '--listEmittedFiles']
          : ['TYPES', 'NEGATIVE_REMOVED', 'NEGATIVE_REPAIRED', 'CONTEXT_NEGATIVE_REMOVED', 'CONTEXT_NEGATIVE_REPAIRED'].includes(id) ? ['node', 'fixture-data-only', '--noEmit', '--listFiles'] : ['node', 'fixture-data-only'],
      cwdLabel: laneId === 'library' ? 'root' : laneId, startedAt: observationData('2026-11-05T00:00:00.000Z'), endedAt: observationData('2026-11-05T00:00:01.000Z'), process: processData(pid, exit),
      signalDelivery: caseId === 'K-CANCEL' ? observationData({ signal: 'SIGINT' as const, delivered: true, targetPid: pid, afterSpawn: true, afterReadiness: true, readinessKind: 'postgres-startup' as const }) : fixtureNotApplicable,
      sanitizedOutputSha256: observationData(hash(`synthetic-command-${ordinal}`)),
    };
    commands.push(command); return command;
  };
  const compilerData = (command: CommandEvidence, diagnostics: readonly Diagnostic[] = []): CompilerCheck => ({ kind: 'checked', source: { kind: 'command', ordinal: command.ordinal }, process: command.process, diagnostics, diagnosticsComplete: true, options: { strict: true, skipLibCheck: false, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, noEmitOnError: true, module: 'NodeNext', moduleResolution: 'NodeNext' }, inputGraphSha256: hash('synthetic compiler input graph') });
  const lanes: LaneReport[] = []; const gates: G5LaneGate[] = [];
  const common = (scope: InstallScope) => ({ artifactSha256: observationData(candidate.artifact.sha256), artifactSha512: observationData(candidate.artifact.sha512), sri: observationData(candidate.artifact.sri), installedContentManifestSha256: observationData(candidate.contentManifestSha256), packageName: observationData(candidate.package.name), packageVersion: observationData(candidate.package.version), lockSha256: observationData(hash(`synthetic-lock-${scope}`)), graphSha256: observationData(hash(`synthetic-npm-graph-${scope}`)), compilerExit: observationData(0), diagnostics: [] });
  const makeScope = (scope: InstallScope): G5LaneGate => {
    const install = addCommand('INSTALL', scope); const ci = addCommand('CI', scope);
    const typecheck = compilerData(addCommand('TYPES', scope));
    let negatives: NegativeChecks = { kind: 'not-run', reason: 'NOT_APPLICABLE' };
    if (scope === 'nest-esm') {
      const negativeCaseIds = ['column', 'relation', 'value', 'selected-result', 'readonly-metadata', 'pg-owned-no-native-query-alias', 'pg-owned-query-view-no-transaction', 'pg-owned-query-view-no-client', 'pg-owned-no-setTransaction', 'pg-owned-readonly-db', 'pg-owned-nested-options', 'pg-owned-no-savepoint-alias', 'missing-access', 'access-shape', 'result', 'pool', 'bypass', 'snapshot', 'required-setting-key', 'async-inject-arity', 'async-tuple-types', 'unsupported-useClass', 'unsupported-useExisting-even-undefined'] as const;
      const lines = [72, 74, 76, 80, 84, 86, 88, 90, 92, 94, 96, 98, 102, 104, 106, 108, 110, 112, 114, 117, 119, 121, 123];
      const codes = ['TS2339', 'TS2353', 'TS2769', 'TS2322', 'TS2540', 'TS2339', 'TS2339', 'TS2339', 'TS2551', 'TS2540', 'TS2554', 'TS2339', 'TS2554', 'TS2741', 'TS2322', 'TS2339', 'TS2339', 'TS2353', 'TS2741', 'TS2322', 'TS2322', 'TS2322', 'TS2379'] as const;
      const removed: Diagnostic[] = codes.map((code, index) => ({ code, location: { kind: 'file', fileLabel: 'consumer/contracts.types.ts', line: lines[index] ?? 0, column: 1 }, messageSha256: hash(`synthetic negative diagnostic ${index}`) }));
      const repairedColumns = [5, 5, 5, 7, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];
      const repaired: Diagnostic[] = removed.map((diagnostic, index): Diagnostic => {
        if (diagnostic.location.kind !== 'file') throw new Error('T014_FIXTURE_INVALID');
        return { ...diagnostic, code: 'TS2578', location: { ...diagnostic.location, line: diagnostic.location.line - 1, column: repairedColumns[index] ?? 0 }, messageSha256: hash("Unused '@ts-expect-error' directive.") };
      });
      const contextualIds = ['identity-no-organization', 'readonly-subject', 'readonly-profile', 'no-native-client', 'nested-no-access', 'readonly-accounts', 'unknown-profile', 'no-legacy-top-level-options', 'context-async-arity', 'context-no-useClass', 'context-no-useExisting'] as const;
      const contextualLines = [193, 195, 197, 199, 201, 209, 213, 215, 217, 219, 221];
      const contextualCodes = ['TS2339', 'TS2540', 'TS2540', 'TS2339', 'TS2554', 'TS2339', 'TS2322', 'TS2353', 'TS2322', 'TS2322', 'TS2379'] as const;
      const contextualRemoved: Diagnostic[] = contextualCodes.map((code, index) => ({ code, location: { kind: 'file', fileLabel: 'consumer/contracts.types.ts', line: contextualLines[index] ?? 0, column: 1 }, messageSha256: hash(`synthetic contextual diagnostic ${index}`) }));
      const contextRepairedColumns = [5, 5, 5, 5, 5, 5, 3, 3, 3, 3, 3];
      const contextualRepaired: Diagnostic[] = contextualRemoved.map((d, index): Diagnostic => {
        if (d.location.kind !== 'file') throw new Error('T017_FIXTURE_INVALID');
        return { ...d, code: 'TS2578', location: { ...d.location, line: d.location.line - 1, column: contextRepairedColumns[index] ?? 0 }, messageSha256: hash("Unused '@ts-expect-error' directive.") };
      });
      negatives = { kind: 'checked', caseIds: negativeCaseIds, baseline: typecheck, removed: compilerData(addCommand('NEGATIVE_REMOVED', scope, null, 1), removed), repaired: compilerData(addCommand('NEGATIVE_REPAIRED', scope, null, 1), repaired), expectedSourceSha256: '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef', restoredSourceSha256: '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef',
        contextual: { kind: 'checked', caseIds: contextualIds, baseline: typecheck,
          removed: compilerData(addCommand('CONTEXT_NEGATIVE_REMOVED', scope, null, 1), contextualRemoved), repaired: compilerData(addCommand('CONTEXT_NEGATIVE_REPAIRED', scope, null, 1), contextualRepaired),
          expectedSourceSha256: '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef', restoredSourceSha256: '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef' } };
    }
    const build = compilerData(addCommand('BUILD', scope));
    const gate: G5LaneGate = { laneId: scope, installationScope: scope, installCommandOrdinals: [install.ordinal, ci.ordinal], typecheck, build, negatives, status: 'PASS' }; gates.push(gate);
    let caseResults: readonly CaseResult[];
    if (scope === 'core-only') {
      const smoke = addCommand('ROOT_SMOKE', scope, 'C-ROOT-IMPORT');
      const root: CaseResultFor<'C-ROOT-IMPORT'> = { caseId: 'C-ROOT-IMPORT', outcome: 'PASS', observations: observationData({ exports: ['TenancyError', 'defineRlsContext'], errorCode: 'TENANT_ACCESS_REQUIRED', process: smoke.process }) };
      caseResults = [root, checkedCaseData({ caseId: 'C-OPTIONAL-CLOSURE', outcome: 'PASS', observations: observationData({ physicalInventorySha256: hash('synthetic physical inventory'), categories: ['NEST_COMMON', 'NEST_CORE', 'NEST_PLATFORM_EXPRESS', 'REFLECT_METADATA', 'RXJS', 'OTEL', 'CACHE', 'BROKER', 'EXTRA_DRIVER'].map(category => ({ category, packageNames: [], installedCount: 0, resolvable: false })) }) })];
    } else { addCommand('WORKER', scope); caseResults = installedRuntimeCaseData(); }
    lanes.push({ id: scope, installationScope: scope, ...common(scope), caseIds: caseResults.map(result => result.caseId), caseResults, children: { spawned: 1, closed: 1, activeAtEnd: 0, streamsOpenAtEnd: 0, forcedTermination: false }, status: 'PASS' });
    return gate;
  };
  if (mode === 'consumer') makeScope('core-only');
  const scope = mode === 'consumer' ? 'nest-esm' : 'example'; const ownerGate = makeScope(scope);
  const cliResults: CaseResult[] = [];
  for (const [caseId, exit] of [['K-BIN', 0], ['K-HELP', 0], ['K-INVENTORY', 0], ['K-BASELINE', 0], ['K-DRIFT', 1], ['K-USAGE', 2], ['K-WRONG-PASSWORD', 3], ['K-UNSUPPORTED', 4], ['K-CANCEL', 5], ['K-INVENTORY-V2', 0], ['K-CONTEXT-V2', 0], ['K-CONTEXT-V2-UNKNOWN', 4]] as const) {
    const command = addCommand('CLI', 'cli', caseId, exit);
    if (caseId === 'K-BIN') cliResults.push(checkedCaseData({ caseId, outcome: 'PASS', observations: observationData({ process: command.process, target: observationData('dist/cli/main.js'), containedLink: true, shebangMatched: true, executable: true, packageName: candidate.package.name, packageVersion: candidate.package.version, redaction: { checked: true, leakDetected: false } }) }));
    else if (caseId === 'K-HELP') cliResults.push(checkedCaseData({ caseId, outcome: 'PASS', observations: observationData({ command: 'help', process: command.process, jsonParsed: false, jsonSchemaVersion: fixtureNotApplicable, reportCommand: fixtureNotApplicable, reportStatus: fixtureNotApplicable, findings: [], findingCount: fixtureNotApplicable, checksExecuted: [], scope: fixtureNotApplicable, helpTextMatched: observationData(true), redaction: { checked: true, leakDetected: false } }) }));
    else {
      const v2 = caseId === 'K-INVENTORY-V2' || caseId === 'K-CONTEXT-V2' || caseId === 'K-CONTEXT-V2-UNKNOWN';
      const unknown = caseId === 'K-UNSUPPORTED' || caseId === 'K-CONTEXT-V2-UNKNOWN';
      const status = caseId === 'K-DRIFT' ? 'findings' : caseId === 'K-USAGE' ? 'usage-error' : caseId === 'K-WRONG-PASSWORD' ? 'execution-error' : unknown ? 'unsupported' : caseId === 'K-CANCEL' ? 'cancelled' : 'conformant';
      const findings = caseId === 'K-DRIFT' ? ['CATALOG_DRIFT'] : caseId === 'K-USAGE' ? ['ARGV_INVALID'] : caseId === 'K-WRONG-PASSWORD' ? ['EXECUTION_FAILED'] : unknown ? ['SURFACE_UNSUPPORTED'] : caseId === 'K-CANCEL' ? ['CANCELLED'] : [];
      const checks = caseId === 'K-INVENTORY' ? ['inventory-v1'] : caseId === 'K-INVENTORY-V2' ? ['inventory-v2'] : caseId === 'K-BASELINE' || caseId === 'K-CONTEXT-V2' ? [v2 ? 'inventory-v2' : 'inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants'] : [];
      const name = caseId === 'K-INVENTORY' || caseId === 'K-INVENTORY-V2' ? 'inventory' : 'doctor';
      cliResults.push(checkedCaseData({ caseId, outcome: 'PASS', observations: observationData({ command: name, process: command.process, jsonParsed: true, jsonSchemaVersion: observationData(v2 ? 2 : 1), reportCommand: observationData(name), reportStatus: observationData(status), findings, findingCount: observationData(findings.length), checksExecuted: checks, scope: observationData({ schemas: caseId === 'K-USAGE' ? 0 : 1, tables: caseId === 'K-USAGE' ? 0 : v2 ? 5 : 2 }), helpTextMatched: fixtureNotApplicable, redaction: { checked: true, leakDetected: false } }) }));
    }
  }
  lanes.push({ id: 'cli', installationScope: scope, ...common(scope), caseIds: cliResults.map(result => result.caseId), caseResults: cliResults, children: { spawned: 12, closed: 12, activeAtEnd: 0, streamsOpenAtEnd: 0, forcedTermination: false }, status: 'PASS' });
  gates.push({ ...ownerGate, laneId: 'cli', negatives: { kind: 'not-run', reason: 'NOT_APPLICABLE' } });
  const projected = g3DiagnosticData();
  const g3Check: CompilerCheck = { kind: 'checked', source: { kind: 'verified-receipt', sha256: hash('synthetic verified receipt') }, process: { kind: 'started', pid: { kind: 'not-observed', reason: 'NATIVE_PID_UNEXPOSED' }, nativeExit: 1, signal: null, closed: true, spawnFailed: false, deadlineHit: false, outputLimitHit: false }, diagnostics: projected.map(tuple => tuple.diagnostic), diagnosticsComplete: true, options: { strict: true, skipLibCheck: false, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, noEmitOnError: true, module: 'NodeNext', moduleResolution: 'NodeNext' }, inputGraphSha256: hash('synthetic library input graph') };
  const retainedArtifacts: RuntimeReport['retainedArtifacts'] = [
    { kind: 'tgz', pathLabel: `retained/${candidate.artifact.basename}`, sha256: observationData(candidate.artifact.sha256), bytes: observationData(candidate.artifact.bytes) },
    { kind: 'candidate-identity', pathLabel: 'retained/candidate-identity.json', sha256: observationData(hash(canonical(candidate))), bytes: observationData(Buffer.byteLength(canonical(candidate))) },
    { kind: 'candidate-authority', pathLabel: 'retained/candidate-authority.json', sha256: observationData(hash(canonical(packAuthority))), bytes: observationData(Buffer.byteLength(canonical(packAuthority))) },
  ];
  const fixtureResources: RuntimeReport['cleanup']['fixtureResources'] = (['legacy', 'context', 'cli-drift', 'cli-unsupported', 'cli-context-unknown'] as const).map(slot => ({ slot,
    runId: hash(`synthetic-fixture-run-${slot}`).slice(0, 32), invocationBindingSha256: identity.invocationBindingSha256,
    containerId: observationData(hash(`synthetic-container-${slot}`)), networkId: observationData(hash(`synthetic-network-${slot}`)),
    oracleVerified: true, ownershipChecked: true, containerAbsent: observationData(true), networkAbsent: observationData(true), cleanupAuthority: 'closed-fixture-helper' }));
  const report: RuntimeReport = { schemaVersion: 1, phase: 'entry-return', runId: identity.runId, mode, artifactIdentity: observationData(candidate), inputFreezeSha256: candidate.inputsSha256, invocationBindingSha256: identity.invocationBindingSha256, packAuthoritySha256: candidate.packAuthoritySha256, commands, lanes, gates: { libraryG3: { check: g3Check, admission: 'EXACT_FOUR_WAIVER', matchedTupleIds: projected.map(tuple => tuple.id) }, installedG5: gates }, cleanup: { primaryPresent: false, primaryCode: null, cleanupCodes: [], cancelledSignal: null, deadlineHit: false, processGroupEmpty: fixtureOuterActive, closeAcknowledged: observationData(true), fixtureContainerId: observationData(hash('synthetic-container-legacy')), fixtureNetworkId: observationData(hash('synthetic-network-legacy')), fixtureRemoved: observationData(true), fixtureResources, transientRemoved: observationData(true), uncertain: false }, supervisor: fixtureOuterActive, retainedArtifacts, outcome: 'EXPERIMENTAL_READY_FOR_QA' };
  return { report, packAuthority };
}
function withG3Diagnostics(report: RuntimeReport, diagnostics: readonly Diagnostic[]): RuntimeReport {
  const g3 = report.gates.libraryG3;
  if (g3.check.kind !== 'checked') throw new Error('T014_FIXTURE_INVALID');
  return { ...report, gates: { ...report.gates, libraryG3: { ...g3, check: { ...g3.check, diagnostics } } } };
}
test('T014-F01: FULL reports admit exact original G3 projection and reject isolated tuple mutations', () => {
  for (const mode of ['consumer', 'example'] as const) {
    const fixture = fullReportFixture(mode);
    admits(() => assertInstalledReport(fixture.report, fixture.packAuthority));
  }
  const { report, packAuthority } = fullReportFixture();
  const diagnostics = g3DiagnosticData().map(tuple => tuple.diagnostic); const first = diagnostics[0];
  if (first === undefined || first.location.kind !== 'file') throw new Error('T014_FIXTURE_INVALID');
  const changed: readonly Diagnostic[] = [
    { ...first, location: { kind: 'global' } }, { ...first, location: { ...first.location, line: first.location.line + 1 } },
    { ...first, location: { ...first.location, column: first.location.column + 1 } },
    { ...first, location: { ...first.location, fileLabel: 'dependency/drizzle-orm/other/driver.d.ts' } },
    { ...first, location: { ...first.location, fileLabel: 'dependency/unverified/drizzle-orm/singlestore/driver.d.ts' } },
    { ...first, messageSha256: hash('foreign message') },
  ];
  for (const mutant of changed) rejects(() => assertInstalledReport(withG3Diagnostics(report, [mutant, ...diagnostics.slice(1)]), packAuthority));
  rejects(() => assertInstalledReport(withG3Diagnostics(report, diagnostics.map((diagnostic, index) => index === 1 ? first : diagnostic)), packAuthority));
  rejects(() => assertInstalledReport(withG3Diagnostics(report, diagnostics.map((diagnostic, index) => index === 0 ? { ...diagnostic, code: 'TS2307' } : diagnostic)), packAuthority));
  const ids = report.gates.libraryG3.matchedTupleIds;
  rejects(() => assertInstalledReport({ ...report, gates: { ...report.gates, libraryG3: { ...report.gates.libraryG3, matchedTupleIds: ids.map((id, index) => index === 1 ? 'singlestore-driver-8' : id) } } }, packAuthority));
  const g3 = report.gates.libraryG3;
  if (g3.check.kind !== 'checked') throw new Error('T014_FIXTURE_INVALID');
  const clean: RuntimeReport = { ...report, outcome: 'LOCAL_CANDIDATE_READY_FOR_QA', gates: { ...report.gates, libraryG3: { check: { ...g3.check, process: processData(9001), diagnostics: [] }, admission: 'CLEAN', matchedTupleIds: [] } } };
  admits(() => assertInstalledReport(clean, packAuthority));
  rejects(() => assertInstalledReport({ ...clean, gates: { ...clean.gates, libraryG3: { ...clean.gates.libraryG3, admission: 'EXACT_FOUR_WAIVER' } } }, packAuthority));
});
test('T014-F02: FULL report negative-source digest is pinned to FINAL, not merely self-equal', () => {
  const { report, packAuthority } = fullReportFixture(); admits(() => assertInstalledReport(report, packAuthority));
  const gates = report.gates.installedG5.map(gate => gate.laneId === 'nest-esm' && gate.negatives.kind === 'checked' ? { ...gate, negatives: { ...gate.negatives, expectedSourceSha256: hash('foreign type source'), restoredSourceSha256: hash('foreign type source') } } : gate);
  rejects(() => assertInstalledReport({ ...report, gates: { ...report.gates, installedG5: gates } }, packAuthority));
});
test('T014-F03: FULL reports correlate runtime child counts, worker and every CLI process', () => {
  for (const mode of ['consumer', 'example'] as const) {
    const { report, packAuthority } = fullReportFixture(mode); admits(() => assertInstalledReport(report, packAuthority));
    const runtimeLane = mode === 'consumer' ? 'nest-esm' : 'example';
    for (const laneId of [runtimeLane, 'cli'] as const) {
      const zero = report.lanes.map(lane => lane.id === laneId ? { ...lane, children: { ...lane.children, spawned: 0, closed: 0 } } : lane);
      rejects(() => assertInstalledReport({ ...report, lanes: zero }, packAuthority));
      const inflated = report.lanes.map(lane => lane.id === laneId ? { ...lane, children: { ...lane.children, spawned: lane.children.spawned + 1, closed: lane.children.closed + 1 } } : lane);
      rejects(() => assertInstalledReport({ ...report, lanes: inflated }, packAuthority));
    }
    rejects(() => assertInstalledReport({ ...report, commands: report.commands.filter(command => command.id !== 'WORKER') }, packAuthority));
    rejects(() => assertInstalledReport({ ...report, commands: report.commands.filter(command => command.id !== 'WORKER'), lanes: report.lanes.map(lane => lane.id === runtimeLane ? { ...lane, children: { ...lane.children, spawned: 0, closed: 0 } } : lane) }, packAuthority));
    rejects(() => assertInstalledReport({ ...report, commands: report.commands.filter(command => command.caseId !== 'K-HELP') }, packAuthority));
    const wrongPid = report.commands.map(command => command.caseId === 'K-HELP' ? { ...command, process: processData(99991) } : command);
    rejects(() => assertInstalledReport({ ...report, commands: wrongPid }, packAuthority));
    const bin = report.commands.find(command => command.caseId === 'K-BIN'); if (bin === undefined) throw new Error('T014_FIXTURE_INVALID');
    const reusedPidCommands = report.commands.map(command => command.caseId === 'K-HELP' ? { ...command, process: bin.process } : command);
    const reusedPidLanes = report.lanes.map(lane => lane.id !== 'cli' ? lane : { ...lane, caseResults: lane.caseResults.map(result => result.caseId === 'K-HELP' && result.observations.kind === 'observed' ? { ...result, observations: observationData({ ...result.observations.value, process: bin.process }) } : result) });
    rejects(() => assertInstalledReport({ ...report, commands: reusedPidCommands, lanes: reusedPidLanes }, packAuthority));
    const duplicateOrdinal = report.commands.map((command, index) => index === 1 ? { ...command, ordinal: 1 } : command);
    rejects(() => assertInstalledReport({ ...report, commands: duplicateOrdinal }, packAuthority));
  }
});
test('T014-F04: FULL report binds candidate receipt to the already validated PackAuthority', () => {
  const { report, packAuthority } = fullReportFixture(); admits(() => assertInstalledReport(report, packAuthority));
  if (report.artifactIdentity.kind !== 'observed') throw new Error('T014_FIXTURE_INVALID');
  const candidate = report.artifactIdentity.value;
  rejects(() => assertInstalledReport({ ...report, artifactIdentity: observationData({ ...candidate, buildReceiptSha256: hash('foreign build receipt') }) }, packAuthority));
});
test('T014-F05: installed G5 errors remain blocked with zero runtime children and no consumer waiver', () => {
  const { report, packAuthority } = fullReportFixture(); admits(() => assertInstalledReport(report, packAuthority));
  const owner = report.gates.installedG5.find(gate => gate.laneId === 'nest-esm');
  if (owner === undefined || owner.typecheck.kind !== 'checked' || owner.typecheck.source.kind !== 'command') throw new Error('T014_FIXTURE_INVALID');
  const typeOrdinal = owner.typecheck.source.ordinal;
  const diagnostics = g3DiagnosticData(true).map(tuple => tuple.diagnostic);
  const failedProcess = processData(5000 + typeOrdinal, 1);
  const failedType: CompilerCheck = { ...owner.typecheck, process: failedProcess, diagnostics };
  const blocked: RuntimeReport = {
    ...report, outcome: 'BLOCKED_EXPERIMENTAL',
    commands: report.commands.filter(command => command.laneId === 'core-only' || command.laneId === 'nest-esm' && ['INSTALL', 'CI', 'TYPES'].includes(command.id)).map(command => command.ordinal === typeOrdinal ? { ...command, process: failedProcess } : command),
    gates: { ...report.gates, installedG5: report.gates.installedG5.map((gate): G5LaneGate => gate.laneId === 'core-only' ? gate : { ...gate, status: 'BLOCKED', typecheck: failedType, build: { kind: 'not-run', reason: 'G5_BLOCKED' }, negatives: { kind: 'not-run', reason: 'G5_BLOCKED' } }) },
    lanes: report.lanes.map((lane): LaneReport => lane.id === 'core-only' ? lane : { ...lane, status: 'BLOCKED', compilerExit: observationData(1), diagnostics, caseResults: lane.caseResults.map(result => checkedCaseData({ caseId: result.caseId, outcome: 'NOT_RUN', observations: { kind: 'not-observed', reason: 'G5_BLOCKED' } })), children: { spawned: 0, closed: 0, activeAtEnd: 0, streamsOpenAtEnd: 0, forcedTermination: false } }),
    cleanup: { ...report.cleanup, primaryPresent: true, primaryCode: 'COMPILER_FAILED', closeAcknowledged: fixtureNotApplicable, fixtureContainerId: fixtureNotApplicable, fixtureNetworkId: fixtureNotApplicable, fixtureRemoved: fixtureNotApplicable, fixtureResources: [] },
  };
  admits(() => assertInstalledReport(blocked, packAuthority));
  const counters = countCapturedData(blocked.commands);
  const accounted: RuntimeReport = { ...blocked, lanes: blocked.lanes.map(lane => ({ ...lane, children: counters.children[lane.id] })) };
  admits(() => assertInstalledReport(accounted, packAuthority));
  check(counters.children['core-only'].spawned === 1 && counters.children['nest-esm'].spawned === 0 && counters.children.cli.spawned === 0);
  check(accounted.commands === blocked.commands && accounted.gates === blocked.gates && accounted.lanes.find(lane => lane.id === 'nest-esm')?.diagnostics.length === 7);
  rejects(() => assertInstalledReport({ ...accounted, lanes: accounted.lanes.map(lane => lane.id === 'core-only'
    ? { ...lane, children: { ...lane.children, spawned: 6, closed: 6 } } : lane) }, packAuthority));
  rejects(() => assertInstalledReport({ ...accounted, outcome: 'EXPERIMENTAL_READY_FOR_QA' }, packAuthority));
  rejects(() => assertInstalledReport({ ...blocked, outcome: 'EXPERIMENTAL_READY_FOR_QA' }, packAuthority));
});
// End F014-T2 complete report data fixtures.

test('Q6-UNIT-02: positive authority keeps build origins dist-relative and package/docs origins separate', () => {
  const content = [...members(), dataMember('package/README.md', '# Optional workspace documentation\n'), dataMember('package/LICENSE', 'Synthetic package input\n')];
  const expected = admits(() => authority(content, ['package/README.md']));
  const root = expected.expectedMembers.find(m => m.path === 'package/dist/index.js');
  const nested = expected.expectedMembers.find(m => m.path === 'package/dist/drizzle/index.js');
  const metadata = expected.expectedMembers.find(m => m.path === 'package/package.json');
  const optionalDoc = expected.expectedMembers.find(m => m.path === 'package/README.md');
  const packageDoc = expected.expectedMembers.find(m => m.path === 'package/LICENSE');
  check(root?.origin.kind === 'build' && root.origin.source === 'index.js' && root.required);
  check(nested?.origin.kind === 'build' && nested.origin.source === 'drizzle/index.js' && nested.required);
  check(metadata?.origin.kind === 'package-input' && metadata.origin.source === 'package.json' && metadata.required);
  check(optionalDoc?.origin.kind === 'workspace-auto-doc' && optionalDoc.origin.source === 'README.md' && !optionalDoc.required);
  check(packageDoc?.origin.kind === 'package-input' && packageDoc.origin.source === 'LICENSE' && packageDoc.required);
  admits(() => inspect(content, expected));
  for (const source of ['dist/index.js', 'unknown/index.js']) {
    const expectedMembers = expected.expectedMembers.map(m => m.path === 'package/dist/index.js' ? { ...m, origin: { ...m.origin, source } } : m);
    rejects(() => decodePackAuthority({ ...expected, expectedMembers }));
  }
});
test('T017 coherence: required protected dimensions, matching keys/types, array deny', () => {
  const definition = {
    dimensions: { subject: { settingKey: 'app.user_id', type: 'uuid' }, accounts: { settingKey: 'app.account_scope', type: 'uuid[]' } },
    profiles: {
      dependent: { allowed: ['subject', 'accounts'], required: ['subject', 'accounts'], empty: { accounts: 'deny' } },
      independent: { allowed: ['subject', 'accounts'], required: ['subject'], empty: { accounts: 'allow' } },
    },
  } as const;
  const table = { schema: 'Context', name: 'Account Records', scope: 'protected', bindings: {
    subject: { dimension: 'subject', column: 'user_id', columnType: 'uuid', requireNotNull: true },
    accounts: { dimension: 'accounts', column: 'account_id', columnType: 'uuid', requireNotNull: true },
  } };
  const inventory = { version: 2, dimensions: definition.dimensions, tables: [table] };
  const mapping = { '["Context","Account Records"]': 'dependent' };
  admits(() => assertContextInventoryCoherence(definition, inventory, mapping));
  rejects(() => assertContextInventoryCoherence(definition, { ...inventory, dimensions: { ...definition.dimensions, subject: { settingKey: 'app.wrong', type: 'uuid' } } }, mapping));
  rejects(() => assertContextInventoryCoherence(definition, { ...inventory, dimensions: { ...definition.dimensions, subject: { settingKey: 'app.user_id', type: 'text' } } }, mapping));
  rejects(() => assertContextInventoryCoherence(definition, inventory, { '["Context","Account Records"]': 'missing' }));
  rejects(() => assertContextInventoryCoherence(definition, inventory, { '["Context","Account Records"]': 'independent' }));
  rejects(() => assertContextInventoryCoherence(definition, inventory, {}));
  rejects(() => assertContextInventoryCoherence(definition, { ...inventory, version: 1 }, mapping));
});
test('T017-I2 resources: exact contextual IDs/binding and per-resource absence cannot be replaced by aggregate cleanup', () => {
  const { report, packAuthority } = fullReportFixture();
  admits(() => assertInstalledReport(report, packAuthority));
  const legacy = report.cleanup.fixtureResources.find(r => r.slot === 'legacy');
  if (!legacy) throw new Error('T017_RESOURCE_DATA_INVALID');
  const variants = [
    report.cleanup.fixtureResources.filter(r => r.slot !== 'context'),
    report.cleanup.fixtureResources.map(r => r.slot === 'context' ? { ...r, containerId: legacy.containerId } : r),
    report.cleanup.fixtureResources.map(r => r.slot === 'context' ? { ...r, invocationBindingSha256: hash('foreign invocation') } : r),
    report.cleanup.fixtureResources.map(r => r.slot === 'context' ? { ...r, runId: legacy.runId } : r),
    report.cleanup.fixtureResources.map(r => r.slot === 'context' ? { ...r, ownershipChecked: false } : r),
    report.cleanup.fixtureResources.map(r => r.slot === 'context' ? { ...r, networkAbsent: observationData(false) } : r),
    report.cleanup.fixtureResources.map(r => r.slot === 'cli-context-unknown' ? { ...r, oracleVerified: false } : r),
  ];
  for (const fixtureResources of variants) rejects(() => assertInstalledReport({ ...report, cleanup: { ...report.cleanup, fixtureResources } }, packAuthority));
  rejects(() => assertInstalledReport({ ...report, cleanup: { ...report.cleanup, fixtureContainerId: observationData(hash('foreign legacy container')) } }, packAuthority));
});
test('T017-I2 contextual negatives: independent commands, lines, restoration, native exits and all11 cases required', () => {
  const { report, packAuthority } = fullReportFixture();
  admits(() => assertInstalledReport(report, packAuthority));
  const gate = report.gates.installedG5.find(g => g.laneId === 'nest-esm');
  if (!gate || gate.negatives.kind !== 'checked' || gate.negatives.contextual.kind !== 'checked') throw new Error('T017_NEGATIVE_DATA_INVALID');
  const contextual = gate.negatives.contextual;
  if (contextual.removed.kind !== 'checked' || contextual.repaired.kind !== 'checked') throw new Error('T017_NEGATIVE_DATA_INVALID');
  const bad: unknown[] = [
    { kind: 'not-run', reason: 'NOT_APPLICABLE' }, { ...contextual, caseIds: contextual.caseIds.slice(1) },
    { ...contextual, restoredSourceSha256: hash('foreign source') },
    { ...contextual, removed: { ...contextual.removed, source: gate.negatives.removed.kind === 'checked' ? gate.negatives.removed.source : {} } },
    { ...contextual, repaired: { ...contextual.repaired, diagnostics: contextual.repaired.diagnostics.slice(1) } },
    { ...contextual, removed: { ...contextual.removed, diagnostics: contextual.removed.diagnostics.map((d, i) => i === 0 && d.location.kind === 'file' ? { ...d, location: { ...d.location, line: d.location.line + 1 } } : d) } },
    { ...contextual, removed: { ...contextual.removed, process: processData(12345, 0) } },
  ];
  for (const replacement of bad) rejects(() => assertInstalledReport({ ...report, gates: { ...report.gates, installedG5: report.gates.installedG5.map(g => g === gate ? { ...gate, negatives: { ...gate.negatives, contextual: replacement } } : g) } }, packAuthority));
});
test('T017-I2 CLI2: protected fixture schema2 required; unknown capabilities never become conformant', () => {
  const { report, packAuthority } = fullReportFixture();
  admits(() => assertInstalledReport(report, packAuthority));
  const results = report.lanes.find(l => l.id === 'cli')?.caseResults;
  const baseline = results?.find(c => c.caseId === 'K-CONTEXT-V2');
  const unknown = results?.find(c => c.caseId === 'K-CONTEXT-V2-UNKNOWN');
  const inventory = results?.find(c => c.caseId === 'K-INVENTORY-V2');
  if (!baseline || baseline.caseId !== 'K-CONTEXT-V2' || baseline.observations.kind !== 'observed'
    || !unknown || unknown.caseId !== 'K-CONTEXT-V2-UNKNOWN' || unknown.observations.kind !== 'observed'
    || !inventory || inventory.caseId !== 'K-INVENTORY-V2' || inventory.observations.kind !== 'observed') throw new Error('T017_CLI_DATA_INVALID');
  const inventoryFacts = inventory.observations.value, unknownFacts = unknown.observations.value;
  admits(() => assertInstalledCase({ caseId: 'K-CONTEXT-V2', outcome: 'INCONCLUSIVE', observations: unknown.observations }));
  rejects(() => assertInstalledCase({ ...baseline, observations: unknown.observations }));
  rejects(() => assertInstalledCase({ ...unknown, observations: baseline.observations }));
  rejects(() => assertInstalledCase({ ...inventory, observations: observationData({ ...inventoryFacts, jsonSchemaVersion: observationData(1) }) }));
  rejects(() => assertInstalledCase({ ...inventory, observations: observationData({ ...inventoryFacts, checksExecuted: ['inventory-v1'] }) }));
  rejects(() => assertInstalledCase({ ...unknown, observations: observationData({ ...unknownFacts, findings: [], findingCount: observationData(0) }) }));
  rejects(() => assertInstalledReport({ ...report, lanes: report.lanes.map(l => l.id === 'cli' ? { ...l,
    caseResults: l.caseResults.map(c => c.caseId === 'K-CONTEXT-V2' ? { caseId: 'K-CONTEXT-V2', outcome: 'INCONCLUSIVE', observations: unknown.observations } : c) } : l) }, packAuthority));
});
test('F11 report: real accounting excludes compiler/install/audit counts without dropping command evidence', () => {
  const { report, packAuthority } = fullReportFixture();
  admits(() => assertInstalledReport(report, packAuthority));
  const audit: CommandEvidence = { ordinal: Math.max(...report.commands.map(c => c.ordinal)) + 1, id: 'AUDIT', laneId: 'core-only', caseId: null,
    sanitizedArgv: ['npm', 'audit', '--json'], cwdLabel: 'core-only', startedAt: observationData('2026-11-05T00:00:02.000Z'),
    endedAt: observationData('2026-11-05T00:00:03.000Z'), process: processData(19001), signalDelivery: fixtureNotApplicable,
    sanitizedOutputSha256: observationData(hash('synthetic audit only')) };
  const commands = [...report.commands, audit];
  const baseline: RuntimeReport = { ...report, commands };
  admits(() => assertInstalledReport(baseline, packAuthority));
  const commandBytes = canonical(commands), counters = countCapturedData(commands);
  const projected: RuntimeReport = { ...baseline, lanes: baseline.lanes.map(lane => ({ ...lane, children: counters.children[lane.id] })) };
  admits(() => assertInstalledReport(projected, packAuthority));
  check(commands.filter(c => c.laneId === 'core-only').length === 6 && counters.children['core-only'].spawned === 1 && counters.children['core-only'].closed === 1);
  check(projected.commands === commands && canonical(projected.commands) === commandBytes && !counters.unsafeChildren);
  check(projected.commands.some(c => c.id === 'AUDIT' && c.ordinal === audit.ordinal));
  for (const count of [0, 6]) rejects(() => assertInstalledReport({ ...projected, lanes: projected.lanes.map(lane => lane.id === 'core-only'
    ? { ...lane, children: { ...lane.children, spawned: count, closed: count } } : lane) }, packAuthority));
  rejects(() => assertInstalledReport({ ...projected, commands: commands.filter(c => c.id !== 'ROOT_SMOKE') }, packAuthority));
  rejects(() => assertInstalledReport({ ...projected, lanes: projected.lanes.map(lane => lane.id === 'core-only'
    ? { ...lane, children: { ...lane.children, forcedTermination: true } } : lane) }, packAuthority));
  rejects(() => assertInstalledReport({ ...projected, commands: commands.map(c => c.id === 'ROOT_SMOKE' && c.process.kind === 'started'
    ? { ...c, process: { ...c.process, spawnFailed: true } } : c) }, packAuthority));
});
test('F11 report: forced or signaled non-runtime commands remain globally unsafe', () => {
  for (const id of ['PACK', 'LIBRARY_TYPES', 'LIBRARY_BUILD', 'INSTALL', 'CI', 'TYPES', 'BUILD', 'AUDIT',
    'NEGATIVE_REMOVED', 'NEGATIVE_REPAIRED', 'CONTEXT_NEGATIVE_REMOVED', 'CONTEXT_NEGATIVE_REPAIRED'] as const) {
    const lane = id === 'PACK' || id === 'LIBRARY_TYPES' || id === 'LIBRARY_BUILD' ? 'library' : 'core-only';
    const baseline = childCounterData();
    recordCapturedCommandChildren(baseline, id, lane, { pid: 20001, forced: false, signal: null });
    assert.deepEqual(baseline, childCounterData());
    for (const result of [{ pid: 20001, forced: true, signal: null }, { pid: 20001, forced: false, signal: 'SIGTERM' as const }]) {
      const state = childCounterData();
      recordCapturedCommandChildren(state, id, lane, result);
      check(state.unsafeChildren);
      const expected = childCounterData();
      if (lane !== 'library') expected.children[lane].forcedTermination = true;
      assert.deepEqual(state.children, expected.children);
      recordCapturedCommandChildren(state, id, lane, { pid: 20002, forced: false, signal: null });
      check(state.unsafeChildren);
    }
  }
  for (const [id, lane] of [['ROOT_SMOKE', 'core-only'], ['CLI', 'cli'], ['WORKER', 'nest-esm']] as const) {
    const state = childCounterData();
    recordCapturedCommandChildren(state, id, lane, { pid: 21001, forced: false, signal: null });
    check(state.children[lane].spawned === 1 && state.children[lane].closed === 1 && !state.unsafeChildren);
    recordCapturedCommandChildren(state, id, lane, { pid: undefined, forced: true, signal: null });
    check(state.children[lane].spawned === 1 && state.children[lane].closed === 1 && state.children[lane].forcedTermination && state.unsafeChildren);
  }
});

// F014-RUN-05/07 offline archive counterproofs. These helpers encode DATA only;
// every admission/rejection decision belongs to the real inspectCandidateArchive.
function optionalSubpathData(): MemberData[] {
  let source = members();
  source = replaceMember(source, 'package/dist/nest/index.js', 'import "@nestjs/core";\nexport const fixtureData = 1;\n');
  source = replaceMember(source, 'package/dist/nest/index.d.ts', 'import "@nestjs/common";\nexport const fixtureData: number;\n');
  source = replaceMember(source, 'package/dist/cli/index.js', 'import "reflect-metadata";\nexport function runCli() {}\n');
  source = replaceMember(source, 'package/dist/cli/index.d.ts', 'import "reflect-metadata";\nexport function runCli(): void;\n');
  return source;
}
function relativeRootData(root: 'runtime' | 'declaration'): MemberData[] {
  const rootPath = root === 'runtime' ? 'package/dist/index.js' : 'package/dist/index.d.ts';
  const source = optionalSubpathData(); const entry = source.find(member => member.path === rootPath);
  if (entry === undefined) throw new Error('T014_DATA_INVALID');
  // The root keeps its original public exports. Its side-effect relative import
  // reaches a reexport hop and leaf; .js specifiers in declarations resolve to
  // the corresponding .d.ts, while matching JS files are also genuinely present.
  return [
    ...replaceMember(source, rootPath, `import "./root-hop.js";\n${entry.data.toString('utf8')}`),
    dataMember('package/dist/root-hop.js', 'export * from "./root-leaf.js";\n'),
    dataMember('package/dist/root-hop.d.ts', 'export * from "./root-leaf.js";\n'),
    dataMember('package/dist/root-leaf.js', 'export const leaf = 1;\n'),
    dataMember('package/dist/root-leaf.d.ts', 'export const leaf: number;\n'),
  ].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
test('T014-A01: root runtime closure rejects direct/transitive optional peers without banning subpaths', () => {
  const independent = optionalSubpathData();
  // Positive includes legitimate optional imports in Nest/CLI JS AND declarations.
  // A global ban on optional/Nest imports would fail this counterfactual.
  admits(() => inspect(independent, authority(independent)));
  const root = independent.find(member => member.path === 'package/dist/index.js');
  if (root === undefined) throw new Error('T014_DATA_INVALID');
  const direct = replaceMember(independent, root.path, `import "@nestjs/core";\n${root.data.toString('utf8')}`);
  // Each mutant receives its OWN matching authority and npm corroboration. Unlike
  // A-versus-B integrity negatives, only the optional root dependency is invalid.
  rejects(() => inspect(direct, authority(direct)));
  const relative = relativeRootData('runtime');
  admits(() => inspect(relative, authority(relative)));
  const transitive = replaceMember(relative, 'package/dist/root-leaf.js', 'import "@nestjs/core";\nexport const leaf = 1;\n');
  rejects(() => inspect(transitive, authority(transitive)));
});
test('T014-A02: root declaration closure rejects direct/transitive optional peers independently of runtime', () => {
  const independent = optionalSubpathData();
  admits(() => inspect(independent, authority(independent)));
  const root = independent.find(member => member.path === 'package/dist/index.d.ts');
  if (root === undefined) throw new Error('T014_DATA_INVALID');
  const direct = replaceMember(independent, root.path, `import "@nestjs/common";\n${root.data.toString('utf8')}`);
  rejects(() => inspect(direct, authority(direct)));
  const relative = relativeRootData('declaration');
  admits(() => inspect(relative, authority(relative)));
  // The corresponding runtime leaf remains independent: catching only JS imports
  // cannot reject this declaration-only optional leak through two relative hops.
  const transitive = replaceMember(relative, 'package/dist/root-leaf.d.ts', 'import "@nestjs/common";\nexport const leaf: number;\n');
  rejects(() => inspect(transitive, authority(transitive)));
});
test('T014-A03: npm corroboration must be bijective, not duplicate one equal-sized file and omit another', () => {
  const source = members(); const expected = authority(source); const bytes = archive(source);
  const nominal = npmRecord(bytes, source);
  admits(() => inspectCandidateArchive(bytes, { authority: expected, npmPackRecord: nominal }));
  const p = nominal.files.find(file => file.path === 'dist/drizzle/index.js');
  const q = nominal.files.find(file => file.path === 'dist/nest/index.js');
  if (p === undefined || q === undefined) throw new Error('T014_DATA_INVALID');
  check(p.path !== q.path && p.size === q.size && p.mode === q.mode);
  // Only ONE path changes. Both possible paths refer to real announced regular
  // files of identical size/mode; all other metadata and actual archive bytes stay.
  const duplicate = { ...nominal, files: nominal.files.map(file => file.path === q.path ? { ...file, path: p.path } : file) };
  check(duplicate.files.length === nominal.files.length && duplicate.entryCount === nominal.entryCount);
  check(duplicate.files.reduce((sum, file) => sum + file.size, 0) === nominal.unpackedSize);
  check(duplicate.files.filter(file => file.path === p.path).length === 2 && !duplicate.files.some(file => file.path === q.path));
  check(duplicate.size === nominal.size && duplicate.unpackedSize === nominal.unpackedSize && duplicate.integrity === nominal.integrity && duplicate.shasum === nominal.shasum);
  check(duplicate.files.every((file, index) => file.size === nominal.files[index]?.size && file.mode === nominal.files[index]?.mode));
  rejects(() => inspectCandidateArchive(bytes, { authority: expected, npmPackRecord: duplicate }));
});
// End F014-RUN-05/07 offline archive counterproofs.

// F014-BUILDER-01: isolated offline calls to the REAL wrapper. Invalid argv is
// the pre-lease fence; neither these probes nor their child check runs npm/pack/PG.
const bootstrapNode = '/Users/satanare/.nvm/versions/node/v26.13.0/bin/node';
const bootstrapClosedPath = '/Users/satanare/.nvm/versions/node/v26.13.0/bin:/usr/bin:/bin:/usr/sbin:/sbin';
function bootstrapProbe(callerPath: string, extraEnvironment: Readonly<Record<string, string>> = {}): string {
  const wrapper = new URL(import.meta.url.endsWith('.ts') ? '../scripts/run-consumer.mjs' : '../../scripts/run-consumer.mjs', import.meta.url);
  const childCheck = `process.stdout.write(process.env.PATH === ${JSON.stringify(bootstrapClosedPath)} && !Object.hasOwn(process.env, 'NODE') && Object.keys(process.env).sort().join(',') === 'HOME,LANG,LC_ALL,PATH,TMPDIR,TZ,__CF_USER_TEXT_ENCODING' ? 'CLOSED' : 'UNSAFE');`;
  const probe = [
    "import { spawnSync } from 'node:child_process';",
    'try {',
    `const { runInstalledLane } = await import(${JSON.stringify(wrapper.href)});`,
    "const exit = await runInstalledLane('consumer', ['--014-offline-invalid-argv']);",
    `const normalized = process.env.PATH === ${JSON.stringify(bootstrapClosedPath)} && Object.keys(process.env).sort().join(',') === 'HOME,LANG,LC_ALL,PATH,TMPDIR,TZ';`,
    `const nodePinned = normalized ? !Object.hasOwn(process.env, 'NODE') : process.env.NODE === ${JSON.stringify(bootstrapNode)};`,
    'let childPathMatched = null;',
    'if (normalized && exit === 1) {',
    `const child = spawnSync(process.execPath, ['--input-type=module', '--eval', ${JSON.stringify(childCheck)}], { env: process.env, encoding: 'utf8', timeout: 5000, maxBuffer: 1024, stdio: ['ignore', 'pipe', 'pipe'] });`,
    "childPathMatched = child.status === 0 && child.signal === null && child.error === undefined && child.stdout === 'CLOSED' && child.stderr === '';",
    '}',
    // Booleans/null/exit only: never print caller PATH, env values or raw errors.
    'process.stdout.write(JSON.stringify({ exit, normalized, nodePinned, childPathMatched }));',
    "} catch { process.stderr.write('T014_BOOTSTRAP_PROBE_FAILED\\n'); process.exitCode = 1; }",
  ].join('\n');
  let stdout = '';
  withEntryConfigFiles(files => {
    const result = spawnSync(bootstrapNode, ['--input-type=module', '--eval', probe], {
      cwd: new URL('../', wrapper), encoding: 'utf8', timeout: 15000, maxBuffer: 8192, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: callerPath, NODE: bootstrapNode, HOME: files.root, TMPDIR: files.root, LANG: 'C', LC_ALL: 'C', TZ: 'UTC', ...extraEnvironment },
    });
    check(result.status === 0 && result.signal === null && result.error === undefined);
    check(result.stderr === 'INSTALLED_WRAPPER_FAILED\n');
    stdout = result.stdout;
  });
  return stdout;
}
test('T014-B01: real wrapper normalizes lifecycle and untrusted caller PATH before children', () => {
  for (const callerPath of [
    '/lifecycle/package/node_modules/.bin:/lifecycle/node_modules/.bin:' + bootstrapClosedPath,
    '/untrusted-caller/bin:/another-untrusted/bin:' + bootstrapClosedPath,
  ]) {
    check(bootstrapProbe(callerPath, { npm_lifecycle_event: 'test:consumer' })
      === JSON.stringify({ exit: 1, normalized: true, nodePinned: true, childPathMatched: true }));
  }
  for (const callerPath of ['/untrusted-caller/bin:.:/another-untrusted/bin:/usr/bin:/bin',
    '.:' + bootstrapClosedPath, ':' + bootstrapClosedPath, '/private/../bin:' + bootstrapClosedPath]) {
    check(bootstrapProbe(callerPath) === JSON.stringify({ exit: 1, normalized: false, nodePinned: true, childPathMatched: null }));
  }
});
test('T014-B02: real wrapper still rejects mismatched Node hints, secrets and unsafe configs before normalization', () => {
  const invalidEnvironments: readonly Readonly<Record<string, string>>[] = [
    { NODE: '/usr/bin/env' }, { NODE: 'node' },
    { PGPASSWORD: 'T014_OFFLINE_VALUE' }, { DATABASE_URL: 'T014_OFFLINE_VALUE' },
    { NPM_TOKEN: 'T014_OFFLINE_VALUE' }, { PRIVATE_CREDENTIAL: 'T014_OFFLINE_VALUE' },
    { NODE_OPTIONS: '--no-warnings' }, { NODE_PATH: '/untrusted-node-path' },
    { RLS014_UNTRUSTED: 'T014_OFFLINE_VALUE' },
    { npm_config_userconfig: '/untrusted-config/user.npmrc' },
    { npm_config_globalconfig: '/untrusted-config/global.npmrc' },
    { npm_config_cache: '/untrusted-config/cache' },
  ];
  for (const environment of invalidEnvironments) {
    check(bootstrapProbe('/untrusted-caller/bin:' + bootstrapClosedPath, environment)
      === JSON.stringify({ exit: 1, normalized: false, nodePinned: environment.NODE === undefined, childPathMatched: null }));
  }
});

// F014-ENTRY-01: real wrapper -> inherited child ENV -> real main's guard.
// Fixtures below are created only when QA executes these tests, never by authorship.
function entryEnvironmentProbe(environment: Readonly<Record<string, string>>, throughWrapper: boolean): string {
  const entry = new URL('./installed-consumer.integration.js', import.meta.url);
  const wrapper = new URL(import.meta.url.endsWith('.ts') ? '../scripts/run-consumer.mjs' : '../../scripts/run-consumer.mjs', import.meta.url);
  const guardProbe = [
    'try {',
    `const { assertEntryEnvironment } = await import(${JSON.stringify(entry.href)});`,
    'let admitted = false; try { assertEntryEnvironment(); admitted = true; } catch {}',
    `const expected = ${JSON.stringify(environment)};`,
    'const preserved = Object.entries(expected).every(([key, value]) => process.env[key] === value);',
    'process.stdout.write(JSON.stringify({ admitted, preserved }));',
    "} catch { process.stderr.write('T014_ENTRY_ENV_PROBE_FAILED\\n'); process.exitCode = 1; }",
  ].join('\n');
  const inheritedProbe = [
    "import { spawnSync } from 'node:child_process';",
    'try {',
    `const { runInstalledLane } = await import(${JSON.stringify(wrapper.href)});`,
    "const exit = await runInstalledLane('consumer', ['--014-offline-invalid-argv']);",
    `if (exit !== 1 || process.env.PATH !== ${JSON.stringify(bootstrapClosedPath)}) throw new Error('T014_WRAPPER_FENCE');`,
    `const child = spawnSync(process.execPath, ['--input-type=module', '--eval', ${JSON.stringify(guardProbe)}], { env: process.env, encoding: 'utf8', timeout: 5000, maxBuffer: 1024, stdio: ['ignore', 'pipe', 'pipe'] });`,
    "if (child.status !== 0 || child.signal !== null || child.error !== undefined || child.stderr !== '') throw new Error('T014_CHILD_FENCE');",
    'process.stdout.write(child.stdout);',
    "} catch { process.stderr.write('T014_ENTRY_ENV_PROBE_FAILED\\n'); process.exitCode = 1; }",
  ].join('\n');
  let stdout = '';
  withEntryConfigFiles(files => {
    const result = spawnSync(bootstrapNode, ['--input-type=module', '--eval', throughWrapper ? inheritedProbe : guardProbe], {
      cwd: new URL('../', wrapper), encoding: 'utf8', timeout: 15000, maxBuffer: 8192, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: (throughWrapper ? '/lifecycle/node_modules/.bin:' : '') + bootstrapClosedPath,
        ...(throughWrapper ? { NODE: bootstrapNode } : {}), HOME: files.root, TMPDIR: files.root, LANG: 'C', LC_ALL: 'C', TZ: 'UTC', ...environment },
    });
    check(result.status === 0 && result.signal === null && result.error === undefined);
    check(result.stderr === (throughWrapper ? 'INSTALLED_WRAPPER_FAILED\n' : ''));
    stdout = result.stdout;
  });
  return stdout;
}
function withEntryConfigFiles(work: (files: Readonly<Record<'root' | 'user' | 'global' | 'nonempty' | 'symlink' | 'hardlink', string>>) => void): void {
  const root = mkdtempSync('/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/014-entry-env-unit-');
  const owned = lstatSync(root, { bigint: true });
  try {
    const user = join(root, 'user.npmrc'), global = join(root, 'global.npmrc'), nonempty = join(root, 'nonempty.npmrc');
    const symlink = join(root, 'symlink.npmrc'), hardlink = join(root, 'hard.npmrc');
    for (const file of [user, global, hardlink]) writeFileSync(file, '', { flag: 'wx', mode: 0o600 });
    writeFileSync(nonempty, 'T014_OFFLINE_CONFIG_DATA\n', { flag: 'wx', mode: 0o600 });
    symlinkSync('user.npmrc', symlink); linkSync(hardlink, join(root, 'hard-alias.npmrc'));
    mkdirSync(join(root, 'cache'), { mode: 0o700 });
    work({ root, user, global, nonempty, symlink, hardlink });
  } finally {
    const current = lstatSync(root, { bigint: true });
    check(current.isDirectory() && !current.isSymbolicLink() && current.dev === owned.dev && current.ino === owned.ino);
    rmSync(root, { recursive: true });
    let absent = false;
    try { lstatSync(root); } catch (reason) { absent = reason instanceof Error && 'code' in reason && reason.code === 'ENOENT'; }
    check(absent);
  }
}
test('T014-E01: real wrapper validates then discards owned empty npm selectors before the inherited real entry guard', () => {
  check(entryEnvironmentProbe({}, false) === JSON.stringify({ admitted: true, preserved: true }));
  withEntryConfigFiles(files => {
    const environments: readonly Readonly<Record<string, string>>[] = [
      { NPM_CONFIG_USERCONFIG: files.user, NPM_CONFIG_GLOBALCONFIG: files.global, NPM_CONFIG_CACHE: join(files.root, 'cache') },
      { npm_config_userconfig: files.user, npm_config_globalconfig: files.global },
      { NPM_CONFIG_USERCONFIG: files.user, npm_config_userconfig: files.global, NPM_CONFIG_GLOBALCONFIG: files.global, npm_config_globalconfig: files.user },
    ];
    for (const environment of environments) check(entryEnvironmentProbe(environment, true) === JSON.stringify({ admitted: true, preserved: false }));
  });
});
test('T014-E02: real entry guard rejects arbitrary config paths, links, nonempty bytes and secret ENV', () => {
  withEntryConfigFiles(files => {
    for (const config of [files.nonempty, files.symlink, files.hardlink, files.root, join(files.root, 'missing.npmrc'), files.root + '/./user.npmrc', '/dev/null', 'relative.npmrc']) {
      for (const key of ['NPM_CONFIG_USERCONFIG', 'npm_config_globalconfig']) {
        check(entryEnvironmentProbe({ [key]: config }, false) === JSON.stringify({ admitted: false, preserved: true }));
        check(bootstrapProbe('/untrusted-caller/bin:' + bootstrapClosedPath, { [key]: config })
          === JSON.stringify({ exit: 1, normalized: false, nodePinned: true, childPathMatched: null }));
      }
    }
    for (const key of ['PGPASSWORD', 'DATABASE_URL', 'NPM_TOKEN', 'PRIVATE_SECRET', 'NODE_PATH', 'RLS014_OWNED_PG']) {
      check(entryEnvironmentProbe({ [key]: 'T014_OFFLINE_ENV_DATA' }, false) === JSON.stringify({ admitted: false, preserved: true }));
    }
    const mixed: readonly Readonly<Record<string, string>>[] = [
      { NPM_CONFIG_USERCONFIG: files.user, npm_config_userconfig: files.nonempty },
      { NPM_CONFIG_GLOBALCONFIG: files.global, npm_config_globalconfig: files.hardlink },
      { NPM_CONFIG_USERCONFIG: files.user, NPM_TOKEN: 'T014_OFFLINE_ENV_DATA' },
    ];
    for (const environment of mixed) {
      check(entryEnvironmentProbe(environment, false) === JSON.stringify({ admitted: false, preserved: true }));
      check(bootstrapProbe('/untrusted-caller/bin:' + bootstrapClosedPath, environment)
        === JSON.stringify({ exit: 1, normalized: false, nodePinned: true, childPathMatched: null }));
    }
    check(entryEnvironmentProbe({ NODE_OPTIONS: '--no-warnings' }, false) === JSON.stringify({ admitted: false, preserved: true }));
    check(bootstrapProbe('/untrusted-caller/bin:' + bootstrapClosedPath, { PRIVATE_SECRET: 'T014_OFFLINE_ENV_DATA' })
      === JSON.stringify({ exit: 1, normalized: false, nodePinned: true, childPathMatched: null }));
  });
});

// F014-EXP01: original pinned parent + approved2-entry amendment. These are
// offline template-data checks only; no artifact is packed/imported/installed.
interface TemplateParentFixture {
  schemaVersion: number;
  candidates: { targetPath: string; producedSha256: string; sourceUtf8: string; utf8Bytes: number }[];
}
interface TemplateAmendmentFixture {
  schemaVersion: number; parentSha256: string;
  amendments: { targetPath: string; beforeSha256: string; afterSha256: string; sourceUtf8: string }[];
}
const templateParentPath = 'docs/implementation/evidence/014-pg-owned-consumer-templates.json';
const templateAmendmentPath = 'docs/implementation/evidence/014-template-manifest-amendments.json';
const mysql2AmendmentPath = 'docs/implementation/evidence/014-mysql2-consumer-template-amendments.json';
function templateInputs(): { parentBytes: Buffer; amendmentBytes: Buffer; mysql2Bytes: Buffer; parent: TemplateParentFixture; amendment: TemplateAmendmentFixture } {
  const root = new URL(import.meta.url.endsWith('.ts') ? '../../../' : '../../../../', import.meta.url);
  const parentBytes = readFileSync(new URL(templateParentPath, root)), amendmentBytes = readFileSync(new URL(templateAmendmentPath, root));
  return { parentBytes, amendmentBytes, mysql2Bytes: readFileSync(new URL(mysql2AmendmentPath, root)), parent: JSON.parse(parentBytes.toString('utf8')) as TemplateParentFixture,
    amendment: JSON.parse(amendmentBytes.toString('utf8')) as TemplateAmendmentFixture };
}
function cloneTemplate<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
function withTemplateWorkspace(work: (workspace: string, inputs: ReturnType<typeof templateInputs>) => void): void {
  const workspace = mkdtempSync('/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/014-template-unit-');
  const owner = lstatSync(workspace, { bigint: true });
  try {
    const inputs = templateInputs(), root = new URL(import.meta.url.endsWith('.ts') ? '../../../' : '../../../../', import.meta.url);
    for (const [name, bytes] of [[templateParentPath, inputs.parentBytes], [templateAmendmentPath, inputs.amendmentBytes], [mysql2AmendmentPath, inputs.mysql2Bytes]] as const) {
      const file = join(workspace, name); mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      writeFileSync(file, bytes, { flag: 'wx', mode: 0o600 });
    }
    for (const candidate of inputs.parent.candidates) {
      const file = join(workspace, candidate.targetPath); mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      writeFileSync(file, readFileSync(new URL(candidate.targetPath, root)), { flag: 'wx', mode: 0o600 });
    }
    work(workspace, inputs);
  } finally {
    const current = lstatSync(workspace, { bigint: true });
    check(current.isDirectory() && !current.isSymbolicLink() && current.dev === owner.dev && current.ino === owner.ino);
    rmSync(workspace, { recursive: true });
    let absent = false;
    try { lstatSync(workspace); } catch (reason) { absent = reason instanceof Error && 'code' in reason && reason.code === 'ENOENT'; }
    check(absent);
  }
}
test('T014-TPL01: real reconciler preserves9 candidates and real copier uses both amended manifests with only TGZ substitution', () => {
  withTemplateWorkspace((workspace, inputs) => {
    check(hash(inputs.parentBytes) === 'fe84b369c964720c5cafe6746eba38b4308a478c2c5aebcd697dfc7dc705524e');
    check(hash(inputs.amendmentBytes) === '2f1ce50bf388048ac1f79b32891dc1b91be1068df628e4336e6d9ad38da7fdb1');
    const effective = admits(() => reconcileTemplateInventory(inputs.parent, inputs.amendment));
    check(effective.length === 11 && new Set(effective.map(candidate => candidate.targetPath)).size === 11);
    let changed = 0;
    for (const candidate of effective) {
      const before = inputs.parent.candidates.find(value => value.targetPath === candidate.targetPath);
      if (!before) throw new Error('T014_TEMPLATE_FIXTURE_MISSING');
      const amendment = inputs.amendment.amendments.find(value => value.targetPath === candidate.targetPath);
      if (amendment) {
        changed++; check(amendment.beforeSha256 === before.producedSha256 && amendment.afterSha256 === candidate.producedSha256);
        check(candidate.sourceUtf8 === amendment.sourceUtf8 && hash(candidate.sourceUtf8) === amendment.afterSha256);
      } else check(candidate.sourceUtf8 === before.sourceUtf8 && candidate.producedSha256 === before.producedSha256);
    }
    check(changed === 2);
    // Deliberately absent DATA path: only substitution is under test, never installation.
    const artifact = join(workspace, 'same candidate.tgz');
    for (const lane of ['core-only', 'nest-esm', 'example'] as const) {
      const target = join(workspace, 'copied-' + lane);
      admits(() => copyConsumerTemplate(workspace, lane, target, artifact));
      const prefix = lane === 'example' ? 'examples/nest-http/' : 'fixtures/consumers/' + lane + '/';
      for (const candidate of effective.filter(value => value.targetPath.startsWith(prefix))) {
        const relative = candidate.targetPath.slice(prefix.length), copied = readFileSync(join(target, relative), 'utf8');
        const currentSource = readFileSync(join(workspace, candidate.targetPath), 'utf8');
        if (relative !== 'package.json') check(copied === currentSource);
        else {
          const metadata = JSON.parse(copied) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
          check(metadata.dependencies['@rls-drizzle/tenancy-internal'] === 'file:' + artifact);
          check(lane === 'core-only' ? !Object.hasOwn(metadata.devDependencies, '@types/express') : metadata.devDependencies['@types/express'] === '5.0.6');
          check(lane === 'core-only' ? !Object.hasOwn(metadata.devDependencies, 'mysql2') : metadata.devDependencies.mysql2 === '3.24.6');
          metadata.dependencies['@rls-drizzle/tenancy-internal'] = 'file:__014_TGZ_ABSOLUTE_PATH__';
          check(canonical(metadata) === canonical(JSON.parse(currentSource)));
        }
      }
      rejects(() => copyConsumerTemplate(workspace, lane, target, artifact));
    }
    check(hash(readFileSync(join(workspace, templateParentPath))) === hash(inputs.parentBytes));
    check(hash(readFileSync(join(workspace, templateAmendmentPath))) === hash(inputs.amendmentBytes));
  });
});
test('T014-TPL02: actual shared structural guard rejects bad lineage, counts, targets, hashes and non-devDependency changes', () => {
  const inputs = templateInputs(), first = inputs.amendment.amendments[0], firstParent = inputs.parent.candidates[0];
  if (!first || !firstParent) throw new Error('T014_TEMPLATE_FIXTURE_MISSING');
  const mutations: ((value: TemplateAmendmentFixture) => void)[] = [
    value => { value.schemaVersion = 2; }, value => { value.parentSha256 = '0'.repeat(64); },
    value => { value.amendments.pop(); }, value => { value.amendments.push(cloneTemplate(first)); },
    value => { value.amendments = [cloneTemplate(first), cloneTemplate(first)]; },
    ...['../package.json', '/package.json', 'fixtures/consumers/core-only/package.json', 'fixtures/consumers/nest-esm/tsconfig.json', 'unknown/package.json']
      .map(targetPath => (value: TemplateAmendmentFixture) => { value.amendments[0] = { ...first, targetPath }; }),
    value => { value.amendments[0] = { ...first, beforeSha256: '0'.repeat(64) }; },
    value => { value.amendments[0] = { ...first, afterSha256: '0'.repeat(64) }; },
    value => { value.amendments[0] = { ...first, sourceUtf8: first.sourceUtf8 + '\n' }; },
  ];
  for (const mutate of mutations) {
    const amendment = cloneTemplate(inputs.amendment); mutate(amendment);
    rejects(() => reconcileTemplateInventory(inputs.parent, amendment));
  }
  rejects(() => reconcileTemplateInventory(inputs.parent, { ...inputs.amendment, extra: true }));
  rejects(() => reconcileTemplateInventory(inputs.parent, { ...inputs.amendment, amendments: [{ ...first, extra: true }, first] }));
  for (const [field, value] of [
    ['dependencies', { '@rls-drizzle/tenancy-internal': 'file:arbitrary.tgz' }],
    ['scripts', { build: 'tsc --skipLibCheck', typecheck: 'true' }],
    ['engines', { node: 'other' }], ['private', false], ['compilerOptions', { skipLibCheck: true }],
    ['devDependencies', { '@types/express': '5.0.7' }],
  ] as const) {
    const metadata = JSON.parse(first.sourceUtf8) as Record<string, unknown>; metadata[field] = value;
    const sourceUtf8 = JSON.stringify(metadata), amendment = cloneTemplate(inputs.amendment);
    amendment.amendments[0] = { ...first, sourceUtf8, afterSha256: hash(sourceUtf8) };
    rejects(() => reconcileTemplateInventory(inputs.parent, amendment));
  }
  for (const mutate of [
    (metadata: { devDependencies: Record<string, string>; dependencies: Record<string, string> }) => { metadata.devDependencies['@types/express'] = '5.0.7'; },
    (metadata: { devDependencies: Record<string, string>; dependencies: Record<string, string> }) => { metadata.devDependencies.extra = '1.0.0'; },
    (metadata: { devDependencies: Record<string, string>; dependencies: Record<string, string> }) => { metadata.dependencies['@types/express'] = '5.0.6'; },
  ]) {
    const metadata = JSON.parse(first.sourceUtf8) as { devDependencies: Record<string, string>; dependencies: Record<string, string> };
    mutate(metadata);
    const sourceUtf8 = JSON.stringify(metadata), amendment = cloneTemplate(inputs.amendment);
    amendment.amendments[0] = { ...first, sourceUtf8, afterSha256: hash(sourceUtf8) };
    rejects(() => reconcileTemplateInventory(inputs.parent, amendment));
  }
  for (const mutate of [
    (value: TemplateParentFixture) => { value.candidates.pop(); },
    (value: TemplateParentFixture) => { value.candidates.push(cloneTemplate(firstParent)); },
    (value: TemplateParentFixture) => { value.candidates[1] = cloneTemplate(firstParent); },
    (value: TemplateParentFixture) => { value.candidates[0] = { ...firstParent, targetPath: 'unknown/package.json' }; },
    (value: TemplateParentFixture) => { value.candidates[0] = { ...firstParent, sourceUtf8: firstParent.sourceUtf8 + '\n' }; },
    (value: TemplateParentFixture) => { value.candidates[0] = { ...firstParent, utf8Bytes: firstParent.utf8Bytes + 1 }; },
  ]) {
    const parent = cloneTemplate(inputs.parent); mutate(parent);
    rejects(() => reconcileTemplateInventory(parent, inputs.amendment));
  }
});
test('T014-TPL03: real pinned copier refuses missing/mutated archives or amendment, links and ANY divergent candidate before writing', () => {
  withTemplateWorkspace((workspace, inputs) => {
    let sequence = 0;
    const rejectCopy = () => {
      const target = join(workspace, 'rejected-' + sequence++);
      rejects(() => copyConsumerTemplate(workspace, 'core-only', target, join(workspace, 'same.tgz')));
      let absent = false;
      try { lstatSync(target); } catch (reason) { absent = reason instanceof Error && 'code' in reason && reason.code === 'ENOENT'; }
      check(absent);
    };
    for (const [name, bytes] of [[templateParentPath, inputs.parentBytes], [templateAmendmentPath, inputs.amendmentBytes]] as const) {
      const file = join(workspace, name);
      try {
        writeFileSync(file, Buffer.concat([bytes, Buffer.from('\n')])); rejectCopy();
        writeFileSync(file, '{'); rejectCopy();
        unlinkSync(file); rejectCopy();
      } finally { writeFileSync(file, bytes, { mode: 0o600 }); }
    }
    const amendmentFile = join(workspace, templateAmendmentPath);
    writeFileSync(amendmentFile, Buffer.alloc(65537, 32)); rejectCopy();
    writeFileSync(amendmentFile, inputs.amendmentBytes);
    const alias = join(workspace, 'owned-amendment.json');
    for (const kind of ['symlink', 'hardlink']) {
      renameSync(amendmentFile, alias);
      try {
        if (kind === 'symlink') symlinkSync(alias, amendmentFile); else linkSync(alias, amendmentFile);
        rejectCopy();
      } finally { unlinkSync(amendmentFile); renameSync(alias, amendmentFile); }
    }
    for (const candidate of inputs.parent.candidates) {
      const filename = join(workspace, candidate.targetPath), current = readFileSync(filename);
      try {
        writeFileSync(filename, candidate.sourceUtf8 + '\n'); rejectCopy();
        if (inputs.amendment.amendments.some(entry => entry.targetPath === candidate.targetPath)) {
          writeFileSync(filename, candidate.sourceUtf8); rejectCopy(); // No fallback to the archived manifest.
        }
      } finally { writeFileSync(filename, current); }
    }
    const first = inputs.parent.candidates[0]; if (!first) throw new Error('T014_TEMPLATE_FIXTURE_MISSING');
    const file = join(workspace, first.targetPath), saved = file + '.owned'; renameSync(file, saved);
    try { symlinkSync(saved, file); rejectCopy(); } finally { unlinkSync(file); renameSync(saved, file); }
    const configFile = join(workspace, 'fixtures/consumers/nest-esm/tsconfig.json'), configBytes = readFileSync(configFile);
    try {
      const config = JSON.parse(configBytes.toString('utf8')) as { compilerOptions: Record<string, unknown> };
      config.compilerOptions.skipLibCheck = true;
      writeFileSync(configFile, JSON.stringify(config)); rejectCopy();
    } finally { writeFileSync(configFile, configBytes); }
  });
});

// ADR0010 fixtures below are REPORT/COMPILER DATA, never native execution claims.
function fourInstalledReportFixture(mode: 'consumer' | 'example' = 'consumer'): ReturnType<typeof fullReportFixture> & { records: Readonly<Record<string, string>> } {
  const fixture = fullReportFixture(mode), base = fixture.report, scope = mode === 'consumer' ? 'nest-esm' : 'example';
  const owner = base.gates.installedG5.find(gate => gate.laneId === scope);
  if (!owner || owner.typecheck.kind !== 'checked' || owner.build.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
  const roots = scope === 'nest-esm' ? ['src/main.ts', 'src/contracts.types.ts'] : ['src/main.ts'];
  const inputs = Object.fromEntries(roots.map(name => [name, name.endsWith('contracts.types.ts') ? '6a0ab652da5c1ea5b2cd7aef1b93b733bc0b9d30945aaaa83c090809efbb2cef' : hash('synthetic main source')]));
  const dependencyFiles = g3DiagnosticData().map(tuple => {
    if (tuple.diagnostic.location.kind !== 'file') throw new Error('T014_FOUR_DATA_INVALID');
    return 'node_modules/' + tuple.diagnostic.location.fileLabel.slice('dependency/'.length);
  });
  const declarationData: Record<string, string> = {
    'node_modules/drizzle-orm/cockroach-core/policies.d.ts': '6ba1f687798b873da1275f44f7a1ee6f040a0cab3a68b1984eb3cffec56ab004',
    'node_modules/drizzle-orm/cockroach-core/roles.d.ts': '59d610e7c49bb527008cba3a4f00d654949557f349c3904e240e6c1707b657cf',
    'node_modules/drizzle-orm/pg-core/policies.d.ts': 'adbdec0762f170c76bd0e9576f71efae58a32082906a318e98e55e03959868e1',
    'node_modules/drizzle-orm/pg-core/roles.d.ts': 'be087003112f00fe86879f7692c3d6b3aa84b9ed4436c981d4b8413f8d382967',
  };
  for (const name of dependencyFiles) { const digest = declarationData[name]; if (!digest) throw new Error('T014_FOUR_DATA_INVALID'); inputs[name] = digest; }
  const nativeGraph = Object.keys(inputs);
  const graphSha = hash(canonical(Object.entries(inputs).sort())), upstream = g3DiagnosticData().map(tuple => tuple.diagnostic);
  inputs['node_modules/@typescript/typescript-' + process.platform + '-' + process.arch + '/lib/tsc'] = fixture.packAuthority.compilerIdentity;
  const changedChecks = new Map<number, CompilerCheck>();
  const change = (check: CompilerCheck, diagnostics: readonly Diagnostic[], exit: number, emitter = false): Extract<CompilerCheck, { kind: 'checked' }> => {
    if (check.kind !== 'checked' || check.source.kind !== 'command' || check.process.kind !== 'started') throw new Error('T014_FOUR_DATA_INVALID');
    const changed: Extract<CompilerCheck, { kind: 'checked' }> = { ...check, process: { ...check.process, nativeExit: exit }, diagnostics,
      options: { ...check.options, noEmitOnError: !emitter }, inputGraphSha256: graphSha };
    changedChecks.set(check.source.ordinal, changed); return changed;
  };
  const typecheck = change(owner.typecheck, upstream, 1), build = change(owner.build, upstream, 2, true);
  if (typecheck.source.kind !== 'command' || build.source.kind !== 'command') throw new Error('T014_FOUR_DATA_INVALID');
  let negatives = owner.negatives;
  if (negatives.kind === 'checked') {
    const n = negatives, c = n.contextual;
    const withUpstream = (check: CompilerCheck) => {
      if (check.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
      const local = check.diagnostics.map(d => d.location.kind === 'file' ? { ...d, location: { ...d.location, fileLabel: 'consumer/src/contracts.types.ts' } } : d);
      return change(check, [...local, ...upstream], 1);
    };
    if (c.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
    negatives = { ...n, baseline: typecheck, removed: withUpstream(n.removed), repaired: withUpstream(n.repaired),
      contextual: { ...c, baseline: typecheck, removed: withUpstream(c.removed), repaired: withUpstream(c.repaired) } };
  }
  const effective = { files: roots, compilerOptions: { ...typecheck.options, rootDir: 'src' } };
  const files = roots.map(name => ({ path: name.slice('src/'.length, -3) + '.js', bytes: 13, sha256: hash('synthetic emitted bytes:' + name) })).sort((a, b) => a.path.localeCompare(b.path));
  const emitted = files.map(file => file.path), stage = '.g5-emission-DATA';
  const diagnosticsText = g3DiagnosticData().map(tuple => {
    const d = tuple.diagnostic; if (d.location.kind !== 'file') throw new Error('T014_FOUR_DATA_INVALID');
    return 'node_modules/' + d.location.fileLabel.slice('dependency/'.length) + '(' + d.location.line + ',' + d.location.column + '): error ' + d.code + ': ' + tuple.message;
  });
  const stdout = [...diagnosticsText, ...emitted.map(name => 'TSFILE: <scope>/' + stage + '/' + name), ...nativeGraph.map(name => '<scope>/' + name)].join('\n') + '\n';
  const nativeName = scope + '-emit-native-' + build.source.ordinal + '.json';
  const nativeBody = canonical({ format: 1, commandOrdinal: build.source.ordinal, nativeExit: 2, stdout, stderr: '' });
  const projection: Omit<InstalledEmissionProof, 'retained'> = { scope, admission: 'EXACT_FOUR_WAIVER' as const, checkerOrdinal: typecheck.source.ordinal, emitterOrdinal: build.source.ordinal,
    inputsBeforeSha256: hash(canonical(inputs)), inputsAfterSha256: hash(canonical(inputs)), graphSha256: graphSha, configSha256: hash(canonical(effective)),
    versions: { typescript: '7.0.2', drizzle: '1.0.0-rc.5', mysql2: '3.24.6' }, emitted, files };
  const proofName = scope + '-emission-' + build.source.ordinal + '.json';
  const body = canonical({ format: 1, runId: base.runId, invocationBindingSha256: base.invocationBindingSha256,
    artifactSha256: observedArtifactSha(base), projection, copiedInputs: Object.fromEntries(Object.entries(inputs).filter(([name]) => name.startsWith('src/'))), inputsBefore: inputs, inputsAfter: inputs, effective,
    emittedEffective: { ...effective, compilerOptions: { ...effective.compilerOptions, noEmit: false, noEmitOnError: false, outDir: stage } }, nativeGraph,
    nativeExit: 2, checkerNativeExit: 1, nativeRecord: { pathLabel: 'retained/' + nativeName, sha256: hash(nativeBody) },
    outputIdentities: Object.fromEntries(files.map((file, i) => [file.path, { dev: '1', ino: String(i + 10), sha256: file.sha256 }])) });
  const emission: InstalledEmissionProof = { ...projection, retained: { pathLabel: 'retained/' + proofName, sha256: hash(body), bytes: Buffer.byteLength(body) } };
  const gates = base.gates.installedG5.map((gate): G5LaneGate => gate.installationScope !== scope ? gate : { ...gate, typecheck, build, emission,
    status: 'EXACT_FOUR_WAIVER', negatives: gate.laneId === 'cli' ? { kind: 'not-run', reason: 'NOT_APPLICABLE' } : negatives });
  const commands = base.commands.map(command => {
    const check = changedChecks.get(command.ordinal); if (!check || check.kind !== 'checked') return command;
    return { ...command, process: check.process, ...(command.id === 'BUILD' ? { sanitizedArgv: ['node', 'fixture-data-only', '--noEmit', 'false', '--outDir', '<owned>/' + stage, '--listFiles', '--listEmittedFiles', '--noEmitOnError', 'false'],
      sanitizedOutputSha256: observationData(hash(stdout + '\n')) } : {}) };
  });
  const retainedArtifacts: RuntimeReport['retainedArtifacts'] = [...base.retainedArtifacts, ...[[proofName, body], [nativeName, nativeBody]].map(([name, source]) => {
    if (name === undefined || source === undefined) throw new Error('T014_FOUR_DATA_INVALID');
    return { kind: 'lane-result' as const, pathLabel: 'retained/' + name, sha256: observationData(hash(source)), bytes: observationData(Buffer.byteLength(source)) };
  })];
  return { ...fixture, records: { [proofName]: body, [nativeName]: nativeBody }, report: { ...base, commands, retainedArtifacts,
    gates: { ...base.gates, installedG5: gates }, lanes: base.lanes.map(lane => lane.installationScope === scope ? { ...lane, compilerExit: observationData(1), diagnostics: upstream } : lane), outcome: 'EXPERIMENTAL_READY_FOR_QA' } };
}
function observedArtifactSha(report: RuntimeReport): string {
  if (report.artifactIdentity.kind !== 'observed') throw new Error('T014_FOUR_DATA_INVALID'); return report.artifactIdentity.value.artifact.sha256;
}
test('ADR0010 admission: actual classifier accepts clean0 or exact4/native1, rejects7, pin options, missing/duplicate/changed tuples', () => {
  const fixture = fourInstalledReportFixture(), gate = fixture.report.gates.installedG5.find(gate => gate.laneId === 'nest-esm');
  if (!gate || gate.typecheck.kind !== 'checked' || gate.build.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
  check(classifyInstalledCompiler(gate.typecheck, 'nest-esm') === 'EXACT_FOUR_WAIVER');
  check(classifyInstalledCompiler(gate.build, 'nest-esm', true) === 'EXACT_FOUR_WAIVER');
  check(classifyInstalledCompiler(gate.typecheck, 'core-only') === 'BLOCKED');
  const core = fixture.report.gates.installedG5.find(gate => gate.laneId === 'core-only');
  if (!core) throw new Error('T014_FOUR_DATA_INVALID'); check(classifyInstalledCompiler(core.typecheck, 'core-only') === 'CLEAN');
  const checkData = gate.typecheck, first = checkData.diagnostics[0]; if (!first || first.location.kind !== 'file') throw new Error('T014_FOUR_DATA_INVALID');
  for (const diagnostics of [g3DiagnosticData(true).map(tuple => tuple.diagnostic), [], checkData.diagnostics.slice(1), [...checkData.diagnostics, first],
    [{ ...first, location: { kind: 'global' as const } }, ...checkData.diagnostics.slice(1)],
    [{ ...first, location: { ...first.location, line: first.location.line + 1 } }, ...checkData.diagnostics.slice(1)],
    [{ ...first, messageSha256: hash('changed undefined diagnostic') }, ...checkData.diagnostics.slice(1)],
    [...checkData.diagnostics, { ...first, code: 'TS7016' as const, location: { ...first.location, fileLabel: 'consumer/src/main.ts' } }]]) {
    check(classifyInstalledCompiler({ ...checkData, diagnostics }, 'nest-esm') === 'BLOCKED');
  }
  for (const options of [{ ...checkData.options, skipLibCheck: true }, { ...checkData.options, exactOptionalPropertyTypes: false }, { ...checkData.options, noEmitOnError: false }]) {
    check(classifyInstalledCompiler({ ...checkData, options }, 'nest-esm') === 'BLOCKED');
  }
  const n = gate.negatives; if (n.kind !== 'checked' || n.contextual.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
  const contextual = n.contextual;
  check(admits(() => installedNegativeLocals(n.removed, n.baseline, 'nest-esm', 23)).length === 23);
  check(admits(() => installedNegativeLocals(n.repaired, n.baseline, 'nest-esm', 23)).length === 23);
  check(admits(() => installedNegativeLocals(contextual.removed, n.baseline, 'nest-esm', 11)).length === 11);
  check(admits(() => installedNegativeLocals(contextual.repaired, n.baseline, 'nest-esm', 11)).length === 11);
  if (n.removed.kind !== 'checked') throw new Error('T014_FOUR_DATA_INVALID');
  const removed = n.removed;
  rejects(() => installedNegativeLocals({ ...removed, diagnostics: removed.diagnostics.slice(1) }, n.baseline, 'nest-esm', 23));
});
test('ADR0010 reports: real independent oracle requires emission proof/ordinals/native2, never waived PASS or strict-ready', () => {
  for (const mode of ['consumer', 'example'] as const) {
    const { report, packAuthority } = fourInstalledReportFixture(mode); admits(() => assertInstalledReport(report, packAuthority));
    rejects(() => assertInstalledReport({ ...report, outcome: 'LOCAL_CANDIDATE_READY_FOR_QA' }, packAuthority));
    for (const mutate of [
      (gate: G5LaneGate): G5LaneGate => ({ ...gate, status: 'PASS' }),
      (gate: G5LaneGate): G5LaneGate => { const { emission: _omitted, ...rest } = gate; void _omitted; return rest; },
      (gate: G5LaneGate): G5LaneGate => gate.emission === undefined ? gate : ({ ...gate, emission: { ...gate.emission, emitterOrdinal: gate.emission.checkerOrdinal } }),
      (gate: G5LaneGate): G5LaneGate => gate.emission === undefined ? gate : ({ ...gate, emission: { ...gate.emission, versions: { ...gate.emission.versions, mysql2: 'wrong' } } }),
      (gate: G5LaneGate): G5LaneGate => gate.build.kind !== 'checked' ? gate : ({ ...gate, build: { ...gate.build, options: { ...gate.build.options, noEmitOnError: true } } }),
    ]) rejects(() => assertInstalledReport({ ...report, gates: { ...report.gates, installedG5: report.gates.installedG5.map(gate => gate.status === 'EXACT_FOUR_WAIVER' ? mutate(gate) : gate) } }, packAuthority));
    rejects(() => assertInstalledReport({ ...report, cleanup: { ...report.cleanup, uncertain: true } }, packAuthority));
    rejects(() => assertInstalledReport({ ...report, lanes: report.lanes.map(lane => lane.id === (mode === 'consumer' ? 'nest-esm' : 'example') ? { ...lane, status: 'FAIL' } : lane) }, packAuthority));
  }
  withTemplateWorkspace((workspace) => {
    const fixture = fourInstalledReportFixture(); admits(() => assertInstalledReport(fixture.report, fixture.packAuthority));
    const retained = join(workspace, 'retained-data'); mkdirSync(retained, { mode: 0o700 });
    for (const [name, body] of Object.entries(fixture.records)) writeFileSync(join(retained, name), body, { flag: 'wx', mode: 0o600 });
    admits(() => checkRetainedEmissions(fixture.report, retained, fixture.packAuthority.compilerIdentity));
    const name = Object.keys(fixture.records).find(name => name.includes('-emission-')); if (!name) throw new Error('T014_FOUR_DATA_INVALID');
    writeFileSync(join(retained, name), '{}'); rejects(() => checkRetainedEmissions(fixture.report, retained, fixture.packAuthority.compilerIdentity));
  });
});
test('ADR0010 emission: real complete inventory/explicit TSFILE parser reject partial, extras, links, escaped paths and stale identity', () => {
  withTemplateWorkspace(workspace => {
    const stage = mkdtempSync(join(workspace, '.g5-emission-')), stat = lstatSync(stage, { bigint: true });
    const owner = { path: stage, dev: String(stat.dev), ino: String(stat.ino) };
    const config = { files: ['src/main.ts', 'src/other.ts'], compilerOptions: { rootDir: 'src', strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, skipLibCheck: false, noEmitOnError: true } };
    const emitted = [join(stage, 'main.js'), join(stage, 'other.js')] as const;
    rejects(() => verifyInstalledEmission(workspace, owner, config, []));
    writeFileSync(emitted[0] ?? '', 'export {};\n'); rejects(() => verifyInstalledEmission(workspace, owner, config, emitted));
    writeFileSync(emitted[1] ?? '', 'export {};\n'); check(admits(() => verifyInstalledEmission(workspace, owner, config, emitted)).length === 2);
    rejects(() => verifyInstalledEmission(workspace, owner, config, [...emitted, ...emitted]));
    rejects(() => verifyInstalledEmission(workspace, owner, config, [join(workspace, 'outside.js'), emitted[1] ?? '']));
    writeFileSync(join(stage, 'extra.js'), ''); rejects(() => verifyInstalledEmission(workspace, owner, config, emitted)); unlinkSync(join(stage, 'extra.js'));
    linkSync(emitted[0] ?? '', join(workspace, 'hard-alias')); rejects(() => verifyInstalledEmission(workspace, owner, config, emitted)); unlinkSync(join(workspace, 'hard-alias'));
    renameSync(emitted[0] ?? '', join(workspace, 'saved.js')); symlinkSync(join(workspace, 'saved.js'), emitted[0] ?? '');
    rejects(() => verifyInstalledEmission(workspace, owner, config, emitted)); unlinkSync(emitted[0] ?? ''); renameSync(join(workspace, 'saved.js'), emitted[0] ?? '');
    const output = 'TSFILE: ' + emitted[0] + '\n' + join(workspace, 'src/main.ts') + '\n';
    check(parseInstalledEmission(output, workspace).emitted.length === 1);
    rejects(() => parseInstalledEmission(output + 'unexpected output\n', workspace));
    rejects(() => parseInstalledEmission(output.slice(0, -1), workspace));
    renameSync(stage, stage + '-old'); mkdirSync(stage, { mode: 0o700 });
    rejects(() => verifyInstalledEmission(workspace, owner, config, emitted));
    const sourceFile = join(workspace, 'fixtures/consumers/nest-esm/src/contracts.types.ts'), original = readFileSync(sourceFile, 'utf8');
    rejects(() => { try { writeFileSync(sourceFile, 'changed negative source\n'); throw new Error('T014_DATA_STOP'); }
      finally { restoreInstalledNegativeSource(sourceFile, original); } });
    check(readFileSync(sourceFile, 'utf8') === original);
  });
});
test('ADR0010 physical pins and second amendment: exact mysql2 dev-only, raw pin, no old-manifest fallback', () => {
  withTemplateWorkspace((workspace, inputs) => {
    const base = reconcileTemplateInventory(inputs.parent, inputs.amendment), amendment = JSON.parse(inputs.mysql2Bytes.toString('utf8')) as TemplateAmendmentFixture;
    const effective = admits(() => applyMysql2TemplateAmendment(base, amendment)); check(effective.length === 11);
    rejects(() => applyMysql2TemplateAmendment(base, { ...amendment, parentSha256: '0'.repeat(64) }));
    rejects(() => applyMysql2TemplateAmendment(base, { ...amendment, amendments: amendment.amendments.slice(1) }));
    const packages: Record<string, unknown> = {};
    for (const [name, version] of [['typescript', '7.0.2'], ['@typescript/typescript-' + process.platform + '-' + process.arch, '7.0.2'], ['drizzle-orm', '1.0.0-rc.5'], ['mysql2', '3.24.6']]) {
      if (!name || !version) throw new Error('T014_FOUR_DATA_INVALID');
      const file = join(workspace, 'node_modules', name, 'package.json'); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, JSON.stringify({ name, version }), { flag: 'wx' });
      packages['node_modules/' + name] = { version };
    }
    writeFileSync(join(workspace, 'package-lock.json'), JSON.stringify({ packages }), { flag: 'wx' });
    const libraryRoot = new URL(import.meta.url.endsWith('.ts') ? '../../../node_modules/drizzle-orm/' : '../../../../node_modules/drizzle-orm/', import.meta.url);
    for (const name of ['cockroach-core/policies.d.ts', 'cockroach-core/roles.d.ts', 'pg-core/policies.d.ts', 'pg-core/roles.d.ts']) {
      const file = join(workspace, 'node_modules/drizzle-orm', name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, readFileSync(new URL(name, libraryRoot)), { flag: 'wx' });
    }
    const native = join(workspace, 'node_modules/@typescript/typescript-' + process.platform + '-' + process.arch, 'lib/tsc');
    mkdirSync(dirname(native), { recursive: true }); writeFileSync(native, 'native compiler fixture bytes', { flag: 'wx' });
    check(verifyInstalledCompilerPins(workspace, 'nest-esm', hash('native compiler fixture bytes')).mysql2 === '3.24.6');
    rejects(() => verifyInstalledCompilerPins(workspace, 'nest-esm', hash('wrong compiler bytes')));
    writeFileSync(join(workspace, 'node_modules/mysql2/package.json'), JSON.stringify({ version: 'wrong' })); rejects(() => verifyInstalledCompilerPins(workspace, 'nest-esm', hash('native compiler fixture bytes')));
    const amendmentFile = join(workspace, mysql2AmendmentPath); writeFileSync(amendmentFile, inputs.mysql2Bytes.toString('utf8') + '\n');
    rejects(() => copyConsumerTemplate(workspace, 'nest-esm', join(workspace, 'must-not-copy'), join(workspace, 'data.tgz')));
  });
});

// CLI readiness data/ports only; all framing and signal decisions use real helpers.
function cliStartupData(): Buffer {
  const fields = ['user', 'fixture_app', 'database', 'fixture', 'application_name', 'rls-drizzle-doctor',
    'replication', 'false', 'statement_timeout', '5000', 'lock_timeout', '2000',
    'idle_in_transaction_session_timeout', '5000', 'options', '-c default_transaction_read_only=on -c client_encoding=UTF8', 'client_encoding', 'UTF8'];
  const body = Buffer.from(fields.join('\0') + '\0\0'), header = Buffer.alloc(8);
  header.writeUInt32BE(body.length + 8, 0); header.writeUInt32BE(196608, 4); return Buffer.concat([header, body]);
}
function cliWitnessConnection(port: number) {
  const socket = createConnection({ host: '127.0.0.1', port });
  const closed = new Promise<void>(resolve => { socket.once('close', () => resolve()); });
  socket.on('error', () => {});
  const connected = new Promise<void>((resolve, reject) => {
    const failed = () => reject(new Error('T014_OWNED_TCP_CONNECT_FAILED'));
    socket.once('error', failed); socket.once('connect', () => { socket.removeListener('error', failed); resolve(); });
  });
  void connected.catch(() => {}); return { socket, closed, connected };
}
test('CLI readiness: bounded real parser accepts fragmented canonical startup only, never SSL/extra/invalid/overflow', () => {
  const frame = cliStartupData(), parse = createCliStartupParser();
  for (let i = 0; i < frame.length; i++) check(parse(frame.subarray(i, i + 1)) === (i === frame.length - 1));
  rejects(() => parse(frame));
  const wrongProtocol = Buffer.from(frame); wrongProtocol.writeUInt32BE(80877103, 4);
  const wrongUser = Buffer.from(frame); wrongUser[13] = 88;
  const oversized = Buffer.alloc(4); oversized.writeUInt32BE(1025);
  for (const invalid of [wrongProtocol, wrongUser, oversized, Buffer.alloc(1025), Buffer.concat([frame, Buffer.from([0])])]) rejects(() => createCliStartupParser()(invalid));
  check(!createCliStartupParser()(frame.subarray(0, -1)));
});
test('CLI readiness: real inert loopback witness gates a single PID after a complete frame and closes owned sockets/listener', async () => {
  const witness = await createCliCancelWitness(), connection = cliWitnessConnection(witness.port), calls: number[] = [];
  const gate = createCliInterruptGate(witness, pid => { calls.push(pid); return true; }); gate.spawn(41001);
  try {
    await connection.connected;
    const frame = cliStartupData(); connection.socket.write(frame.subarray(0, 7));
    check(calls.length === 0 && gate.delivery().kind === 'not-observed');
    connection.socket.write(frame.subarray(7)); await witness.ready;
    check(await gate.done === 'delivered');
    const delivery = gate.delivery(); check(delivery.kind === 'observed' && delivery.value.afterReadiness && delivery.value.afterSpawn
      && delivery.value.readinessKind === 'postgres-startup' && delivery.value.targetPid === 41001 && delivery.value.delivered);
    gate.spawn(41002); check(calls.length === 1 && calls[0] === 41001);
  } finally {
    gate.stop(); const closing = witness.close(); connection.socket.destroy(); await Promise.all([closing, connection.closed]);
  }
  const refused = cliWitnessConnection(witness.port); await assert.rejects(refused.connected); await refused.closed;
});
test('CLI readiness: invalid/overflow/multiple connections fail closed with no signal and cleanup all owned endpoints', async () => {
  for (const mode of ['invalid', 'overflow', 'multiple'] as const) {
    const witness = await createCliCancelWitness(), connections = [cliWitnessConnection(witness.port)], calls: number[] = [];
    const gate = createCliInterruptGate(witness, pid => { calls.push(pid); return true; }); gate.spawn(41003);
    try {
      const first = connections[0]; if (!first) throw new Error('T014_TCP_DATA_INVALID'); await first.connected;
      if (mode === 'multiple') { const other = cliWitnessConnection(witness.port); connections.push(other); await other.connected.catch(() => {}); }
      else first.socket.write(mode === 'overflow' ? Buffer.alloc(1025) : Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]));
      await assert.rejects(witness.ready); check(await gate.done === 'failed'); check(calls.length === 0 && gate.delivery().kind === 'not-observed');
    } finally {
      gate.stop(); const closing = assert.rejects(witness.close()); for (const item of connections) item.socket.destroy();
      await Promise.all([closing, ...connections.map(item => item.closed)]);
    }
  }
});
test('CLI readiness: real interrupt gate never sends eagerly, after exit/abort/deadline, or to a second PID', async () => {
  for (const stop of ['exit', 'abort', 'deadline'] as const) {
    let ready: () => void = () => {}; const pending = new Promise<void>(resolve => { ready = resolve; });
    const calls: number[] = [], gate = createCliInterruptGate({ kind: 'postgres-startup', ready: pending }, pid => { calls.push(pid); return true; });
    gate.spawn(41004); check(calls.length === 0); gate.stop(); ready(); await pending;
    check(await gate.done === 'closed' && calls.length === 0 && gate.delivery().kind === 'not-observed'); void stop;
  }
  let ready: () => void = () => {}; const pending = new Promise<void>(resolve => { ready = resolve; });
  const calls: number[] = [], gate = createCliInterruptGate({ kind: 'postgres-startup', ready: pending }, pid => { calls.push(pid); return true; });
  gate.spawn(41005); gate.spawn(41006); ready(); check(await gate.done === 'failed' && calls.length === 0);
});
test('CLI report oracles: cancel requires explicit readiness and matching PID; doctor requires exact inventory plus four catalog checks', () => {
  const { report, packAuthority } = fullReportFixture(); admits(() => assertInstalledReport(report, packAuthority));
  const cancel = report.commands.find(command => command.caseId === 'K-CANCEL');
  if (!cancel || cancel.signalDelivery.kind !== 'observed') throw new Error('T014_CANCEL_DATA_INVALID');
  const delivery = cancel.signalDelivery.value, { afterReadiness: _omit, ...withoutReadiness } = delivery; void _omit;
  for (const value of [withoutReadiness, { ...delivery, afterReadiness: false }, { ...delivery, readinessKind: 'spawn' },
    { ...delivery, afterSpawn: false }, { ...delivery, delivered: false }, { ...delivery, targetPid: delivery.targetPid + 1 }, { ...delivery, signal: 'SIGTERM' }]) {
    rejects(() => assertInstalledReport({ ...report, commands: report.commands.map(command => command === cancel ? { ...command, signalDelivery: { kind: 'observed', value } } : command) }, packAuthority));
  }
  rejects(() => assertInstalledReport({ ...report, commands: report.commands.map(command => command === cancel ? { ...command, signalDelivery: fixtureNotApplicable } : command) }, packAuthority));
  const lane = report.lanes.find(lane => lane.id === 'cli'); if (!lane) throw new Error('T014_CLI_DATA_INVALID');
  for (const id of ['K-BASELINE', 'K-CONTEXT-V2'] as const) {
    const result = lane.caseResults.find(result => result.caseId === id);
    if (!result || result.caseId !== id || result.observations.kind !== 'observed') throw new Error('T014_CLI_DATA_INVALID');
    const facts = result.observations.value;
    for (const checksExecuted of [facts.checksExecuted.slice(1), [...facts.checksExecuted, facts.checksExecuted[0]],
      [...facts.checksExecuted, 'extra'], [id === 'K-BASELINE' ? 'inventory-v2' : 'inventory-v1', ...facts.checksExecuted.slice(1)]]) {
      rejects(() => assertInstalledCase({ ...result, observations: observationData({ ...facts, checksExecuted }) }));
    }
  }
  const drift = lane.caseResults.find(result => result.caseId === 'K-DRIFT');
  if (!drift || drift.caseId !== 'K-DRIFT' || drift.observations.kind !== 'observed' || drift.observations.value.process.kind !== 'started') throw new Error('T014_CLI_DATA_INVALID');
  const facts = drift.observations.value;
  rejects(() => assertInstalledCase({ ...drift, observations: observationData({ ...facts, process: { ...facts.process, nativeExit: 4 } }) }));
  rejects(() => assertInstalledCase({ ...drift, observations: observationData({ ...facts, reportStatus: observationData('unsupported') }) }));
  rejects(() => assertInstalledCase({ ...drift, observations: observationData({ ...facts, process: { ...facts.process, nativeExit: 4 }, reportStatus: observationData('unsupported'), findings: ['SURFACE_UNSUPPORTED'] }) }));
});
