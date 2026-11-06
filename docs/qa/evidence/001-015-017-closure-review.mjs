import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseCompiler, classify, declaredHashes, requireThat } from '../../../packages/tenancy/scripts/type-diagnostics.mjs';

// Focal QA only: literal README compilation and isolated website validation.
const root = process.cwd();
const base = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
const node = '/Users/satanare/.nvm/versions/node/v26.13.0/bin/node';
const npmCli = '/Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js';
const output = path.join(root, 'docs/qa/evidence/001-015-017-closure-review.json');
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const fileHash = file => hash(fs.readFileSync(file));
const record = file => ({ path: file, bytes: fs.statSync(file).size, sha256: fileHash(file) });
if (process.argv[2] === '--reconcile-only') {
  const evidence = json(output);
  requireThat(evidence.cleanup.removed && evidence.snippetCompilation.localDiagnostics.length === 0 && evidence.website.typecheck.exit === 0 && evidence.website.build.exit === 0,'Focal evidence incomplete');
  const bound = [
    ['docs/qa/evidence/014-cli-final-validation.json','c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788'],
    ['docs/qa/evidence/017-external-postgres-validation-r2.json','5645f5fd5a075e9fec789441c68e336f6a24e04c25a01e28ee170c141e604af0'],
    ['docs/qa/evidence/015-context-suite-fixes-review.json','befac4a6b0a5ec30f4c529bf1656130632e3a2de743c8558a5d44cf5f6d7926d'],
    ['docs/qa/evidence/016-doctor-golden-fixes-review.json','08d49ec2e40944ed2b3556821c3124c38aa685b83a712916303e4ea8c8a9f223'],
  ];
  evidence.reusedEvidence = bound.map(([p,h])=>{ requireThat(fileHash(path.join(root,p)) === h,`Historical evidence changed: ${p}`); return {path:p,sha256:h}; });
  const prior = json(path.join(root,bound[0][0]));
  const buildPath = prior.build009.receipt.path;
  requireThat(fileHash(buildPath) === prior.freshArtifact.currentProof.buildReceiptSha256,'Build receipt hash mismatch');
  const build = json(buildPath);
  const authority = json(evidence.authority.path);
  requireThat(JSON.stringify(build.files) === JSON.stringify(authority.buildFiles),'Build output and PACK authority differ');
  evidence.combinedSourceManifest = Object.entries(build.inputs).filter(([p])=>p.startsWith(path.join(root,'packages/tenancy/src')+path.sep)).map(([p,h])=>({path:path.relative(root,p),sha256:h,currentSha256:fileHash(p),matches:fileHash(p)===h}));
  requireThat(evidence.combinedSourceManifest.length === 29 && evidence.combinedSourceManifest.every(r=>r.matches),'Source changed since combined build');
  const q8File = '/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/rls-context-qa015-q8-93g2a8_w/checked-typecheck.original.json';
  requireThat(fileHash(q8File) === '461505b85b74127b18c8f6d33468b318d0a33d6bb8bc1c7066836613f50e6232','Q8 immutable checker record differs');
  const q8 = json(q8File);
  evidence.runtime015SourceReuse = {raw:record(q8File),sourceManifest:Object.entries(q8.inputs).filter(([p])=>p.startsWith(q8.identity.root+'/packages/tenancy/src/') && !p.includes('/src/cli/')).map(([p,h])=>{const relative=path.relative(q8.identity.root,p);return {path:relative,sha256:h,currentSha256:fileHash(path.join(root,relative)),matches:fileHash(path.join(root,relative))===h};})};
  requireThat(evidence.runtime015SourceReuse.sourceManifest.length === 16 && evidence.runtime015SourceReuse.sourceManifest.every(r=>r.matches),'Runtime015 product-source delta not covered');
  const q7File = path.join(root,'docs/qa/evidence/016-doctor-golden-fixes-raw.json');
  requireThat(fileHash(q7File) === '1281945cae9a74f99209cb0235805cabe431f602e4e28caecb154037529bf569','Q7 raw differs');
  const q7 = json(q7File);
  evidence.doctor016SourceReuse = {raw:record(q7File),sourceManifest:Object.entries(q7.admission.provenance.before).filter(([p])=>p.startsWith('packages/tenancy/src/') || p.startsWith('packages/tenancy/tests/')).map(([p,h])=>({path:p,sha256:h,currentSha256:fileHash(path.join(root,p)),matches:fileHash(path.join(root,p))===h}))};
  requireThat(evidence.doctor016SourceReuse.sourceManifest.every(r=>r.matches),'Doctor016 code or fixtures changed since Q7');
  evidence.buildToPack = {buildReceipt:record(buildPath),outputs:Object.keys(build.files).length,all58OutputHashesEqualAuthority:true,sourceToArtifact:'29 source hashes identical to combined build inputs; build receipt files equal pack authority buildFiles; 59 installed tar members verified before/after',noCrossDigestApproval:true};
  evidence.currentDocuments = ['docs/stories/001-docusaurus.md','docs/stories/015-context-runtime.md','docs/stories/016-context-doctor.md','docs/stories/017-context-delivery.md','README.md','docs/architecture.md','docs/security.md','docs/compatibility.md','docs/planning/cli-contract.md','docs/decisions/0010-mysql2-and-undefined-type-admission.md'].map(p=>({...record(path.join(root,p)),path:p}));
  evidence.storyVerdicts = {
    '001': {verdict:'PASS',closureEligible:true,ac:[1,2,3,4],proof:'6/6 website tests reused from focal run, native0 typecheck/build on physically copied current website; HTML pt-BR and absent demo routes; 04/11 audit0 historical only',statusTransition:'Ready for Review -> Review -> Done by coordinator'},
    '015': {verdict:'CONCERNS_EXPERIMENTAL_CLOSURE_ELIGIBLE',closureEligible:true,ac:[1,2,3,4,5,6,7,8],proof:'Q8 unchanged 16 product sources plus combined build29/988 and installed88 plus external017 faults16; no blanket extension of Q8 scope',conditions:['Reconcile story Docs/handoff and QA tasks/File List with this independent acceptance and combined digest.','Record ADR0010 four-error admission instead of applying superseded seven-error/no-mysql restrictions.'],statusTransition:'InProgress -> Review -> Done by coordinator'},
    '016': {verdict:'CONCERNS_SCOPED_CLOSURE_ELIGIBLE',closureEligible:true,ac:[1,2,3,4,5,6,7],proof:'Q3 capture, unchanged Q7 full source/tests/resources closure and 450 units/61 fixtures; combined988 and installed CLI12/lane with conservative unknown and native5 cancellation',limits:['No new full PG wiretrace or custom-function execution counter.','No new deterministic connected-after-auth V2 cancellation test; unchanged main/inventory-cleanup boundary retains legacy013 connected signal evidence, installed014 demonstrates real native5 after postgres-startup.','No universal SQL/build/TLS or full RLS certification.'],conditions:['Reconcile story tasks/File List and current CLI docs; retain these exact limits, parser2-16 versus matcher2/3 and closed Alpine/Debian identities.'],statusTransition:'InProgress -> Review -> Done by coordinator'},
    '017': {verdict:'CONCERNS_EXPERIMENTAL_CLOSURE_ELIGIBLE',closureEligible:true,acReadyToMark:[1,2,3,4,5,7,8],acPendingEditorial:[6],proof:'Same tgz08d0 installed consumer/example88, negatives23+11, native1 exact4, external16/18 oracles/four faults and literal README compile with zero local diagnostics',conditions:['AC6 can be checked only after current docs stop claiming installed setter tests/snippet compilation are absent and reconcile CLI pending status.','Preserve hash-pinned example template README as historical; do not rewrite template just for status.','Superseded AC3/7 zero-G5/seven-error text must point explicitly to accepted ADR0010; do not call this strict TSC/G5 PASS.','Update task checklist and File List with actual final evidence; no new public name/license/release authorization.'],statusTransition:'InProgress -> Review -> Done by coordinator after specified editorial reconciliation'}
  };
  evidence.acTrace = {
    '001': ['AC1: website/config TypeScript + pt-BR + isolated manifest/lock and native typecheck/build0.','AC2: intro.mdx conservative development status; no unimplemented API/guarantee.','AC3: only intro doc and HTML no blog/tutorial routes; empty scaffold directories are not demo pages.','AC4: installed physical dependencies, test6/6/typecheck0/build0 and website README commands; audit0 remains dated04/11, no fresh audit claim.'],
    '015': ['AC1: Q8 bootstrap/config/type tests and combined988 unchanged config.ts; fixed budgets/mutations/strict inference preserved.','AC2: Q8 authorizer/spy/cross-org/profile tests plus installed I-CONTEXT spoofing/authorization oracles; application membership only.','AC3: Q8 descriptor/snapshot/canary/type tests and real acquire barrier; no raw principal resolution in metadata/errors.','AC4: Q8 required/optional/null/undefined/array allow/deny and real identity-only/LOCAL tests; installed EMPTY_DENY acquire0/work0.','AC5: Q8 complete preflight/real setter ACKs plus same-tgz external native-second/native-last/ack-second/ack-last work0 rollback1 commit0 replacement clean.','AC6: unchanged pg-owned lifecycle/ALS/savepoint graph, Q8 unit/root/nested tests and installed rollback/reuse; existing011 native lifecycle approvals stay delimited; COMMIT uncertainty not waived.','AC7: Q8 Nest sync/async/legacy+typed contexts/registry/type probes, installed DI/HTTP and negatives23+11; README literal public root/drizzle/nest declarations compile with zero local diagnostics.','AC8: real Q8 four fixtures, A/B CRUD/upsert/raw/prepared/relations/same PID LOCAL/reuse/concurrency, combined installed lanes and external role/faults/oracles; cleanup exact IDs attested by respective native runs.'],
    '016': ['AC1: Q3 two actual sessions per exact Alpine/Debian lane, capturebf7b, Q7 replays and unchanged identity source; no wildcard build.','AC2: V1 organizational subset retains explicit gap; M2 five protected tables include identity-only, not shared.','AC3: strict V2 parser and inventory-v2 units in Q7 and combined988; installed inventoryV1/V2 schema checks/exits; budgets and immutable V1 parser.','AC4: Q3 39 signatures x two sessions/lane, Q7 positive baselines and mutation/counterproof guards with zero-deparse unit witnesses; unchanged captured dependencies/identity/templates, allOf4-16 unsupported.','AC5: unchanged catalog eligibility before pg_get_expr; READ ONLY/catalog-only boundary preserved; Q7 grants/roles/metadata/shadow/custom negatives and installed unknown; not a new complete PG SQL trace or function-execution counter.','AC6: Q7 real CLI outcomes0/1/3/4 and representative installed0-5 including real SIGINT/native5; main+cleanup boundaries unchanged; no unsupported-to-conformant promotion or exposed DSN.','AC7: Q7 61 real fixtures (37 legacy+24 V2, two parent tests=63), adversarial cases and owned cleanup122 exact-ID checks; installed CLI and legacy013 connected signal boundary supply exit/lifecycle evidence, no claim of a new connected V2 cancellation injection.'],
    '017': ['AC1: hashes reconcile Q8 runtime and Q7 doctor to all29 combined-build sources, output58 -> pack authority -> digest08d0; ownership remains coordinator.','AC2: original native-conditioned build receiptc5be and PackAuthority416f, tar54322 bytes/59 members/hash/SRI/bin modes; newly installed all59 bytes/modes verified unchanged before/after.','AC3: original consumer core0, Nest/example exact4 checker1/emitter2 plus23+11 negatives under ADR0010; new literal README strict compilation native1/exact4/zero locals in external physical sandbox; not zero-diagnostic strict PASS.','AC4: original installed I-CONTEXT17+HTTP9/lane plus same-digest external16 cases/18 oracles/four second/last native+ACK faults; separate healthy reuse, LOCAL rollback and discard/replacement evidence, no universal failure coverage.','AC5: original same-bin CLI12/lane V1/V2/known Debian/identity/eq/memberOf/allOf/unknown/drift/native5, no new CLI support inferred from external server.','AC6: executable example + literal README type validation done; current docs still have stale setter/snippet/CLI status lines: explicit editorial condition, SQL DDL remains illustrative/unexecuted.','AC7: QA014 original combined988/69/88 and evidence per digest reused; admission is four exact TS2420 native1/emitter2 per ADR0010, G4 has no waiver; focal work is not a rerun of integrated gates.','AC8: original workers CLOSED/native0, owned fixtures/processes/temps absence plus external DB/role/admin/groups clean; focal install/site copies removed with dev/ino+group guards; no status edits or publication.']
  };
  evidence.editorialConditions = [
    {path:'README.md',anchors:['Uso e limites / Snippets inline','Contexto tipado — guia017','Estado atual / não fecha017'],change:'Replace uncompiled-snippet claim with this exact fence hash/compile-only native1 exact4 zero locals; link closure verdict and preserve SQL illustrative and experimental limitations.'},
    {path:'docs/architecture.md',anchors:['Evolução015–017 / Segundo/último setter'],change:'Point to external017 r2 four faults and this closure; do not claim coverage of all failure modes.'},
    {path:'docs/security.md',anchors:['Contexto015–017 / Falha determinística','Evidência aceita e pendências / AUTHORED_PENDING_QA','014 / G5 não herda waiver'],change:'Separate historical authorship from executed014/r2, retain detailed boundaries and active ADR0010 exact-four admission.'},
    {path:'docs/compatibility.md',anchors:['Contexto015–017 / Falha instalada','Distribuição014 / snippets inline'],change:'Reconcile the already-executed r2 setter lane and focal literal compilation; preserve historic snapshots as historic, no support expansion.'},
    {path:'docs/planning/cli-contract.md',anchors:['Evolução016/017: AUTHORED_PENDING_QA','Comandos instalados futuros','Autoria instalada I2'],change:'Add dated current evidence/closed build identities and link QA014/Q7 while leaving historical I2 narrative labelled; do not reclassify no-trace/counter limitations as executed.'},
    {path:'docs/stories/{015,016,017} + coordinator ledger',anchors:['status','AC/checklists','File List','seven/no-mysql/G5-no-waiver snapshot'],change:'Record this independent closure and sequential Review->Done only after precise editorial reconciliation; keep historic Q8/Q7/QA14 snapshots and ADR0010 supersession explicit.'}
  ];
  evidence.verdict = 'INDEPENDENT_CLOSURE_ELIGIBLE_WITH_EXPERIMENTAL_AND_EDITORIAL_NOTES';
  evidence.noNewProductBlockers = true;
  evidence.accounting = {rounds:1,newInstalledSnippetCompilations:1,newWebsiteTests:1,newWebsiteTypecheckAttempts:2,newWebsiteSuccessfulTypechecks:1,newWebsiteBuilds:1,normalInstalls:1,libraryTypecheckTestBuildPackAuditReruns:0,externalDatabaseCalls:0,subagents:0,promptRework:0,ownInstrumentationFailures:[{reason:'Optional README in authority incorrectly treated as required; initial preflight stopped before install/compiler/site.',repeated:'npm identity/tar read-only preflight only'},{reason:'Dereferenced .bin symlinks in copied website broke tsc entrypoint; false product label in raw superseded.',repeated:'website typecheck only; snippet/install/site tests reused, build first execution'}]};
  evidence.documentation = {newConsultation:{via:'grounded-docs',url:'https://www.typescriptlang.org/tsconfig/',compilerVersionActuallyUsed:'7.0.2',note:'No indexed TypeScript; official reference fetched; strict/EOPT/skipLibCheck/NodeNext/noEmit compatibility checked by installed showConfig and compiler.'},reused:'Node26/pg8.23.1/Nest12.3.3/Drizzle1.0.0-rc.5 previous task docs/declarations; no new external runtime API implemented.'};
  evidence.collector = record(path.join(root,'docs/qa/evidence/001-015-017-closure-review.mjs'));
  evidence.reconciledAt = new Date().toISOString();
  fs.writeFileSync(output,JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify({output,sha256:fileHash(output),source29:evidence.combinedSourceManifest.length,runtime16:evidence.runtime015SourceReuse.sourceManifest.length,doctorRows:evidence.doctor016SourceReuse.sourceManifest.length,verdict:evidence.verdict}));
  process.exit(0);
}
const result = { schemaVersion: 1, review: '001/015/016/017 independent closure', startedAt: new Date().toISOString(), executions: [], findings: [], memoryConsulted: true, noStatusEdits: true, rootGatesBuildPackAudit: 0, databaseConnections: 0, subagents: 0 };
const siteOnly = process.argv[2] === '--site-copy-remediation';
const previous = fs.existsSync(output) ? json(output) : null;
if (previous) result.priorInstrumentationAttempt = { classification: 'falha própria', reason: siteOnly ? 'Dereferenced .bin symlinks changed entrypoint resolution in QA copy only; not a website product finding. Reuse successful snippet compilation and 6 website tests; execute only website typecheck/build.' : 'Authority includes optional README member absent in the already-approved 59-member tar; no product gate/install/compiler/site ran', raw: previous };
if (siteOnly) for (const key of ['artifactBefore','artifactAfter','tarMembers','authority','readme','readmeAfterSha256','consumer','installedBefore','installedAfter','compilerIdentity','snippetCompilation']) result[key] = previous[key];
const owned = fs.mkdtempSync(path.join(base, '001-015-017-closure-'));
const owner = fs.lstatSync(owned);
result.owned = { path: owned, dev: owner.dev, ino: owner.ino };
let env;
let counter = 0;
function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const file = path.join(directory, entry.name);
    requireThat(!entry.isSymbolicLink(), `Unexpected symlink: ${file}`);
    return entry.isDirectory() ? files(file) : [file];
  });
}
function sourceSite() {
  const site = path.join(root, 'website');
  return Object.fromEntries(fs.readdirSync(site).filter(n => !['node_modules', '.docusaurus', 'build', '.git'].includes(n)).sort().flatMap(n => {
    const f = path.join(site,n); return fs.statSync(f).isDirectory() ? files(f) : [f];
  }).map(f => [path.relative(site,f), fileHash(f)]));
}
function same(actual, expected, reason) { requireThat(JSON.stringify(actual) === JSON.stringify(expected), reason); }
try {
  requireThat(process.execPath === node && process.version === 'v26.13.0', 'Wrong QA runtime');
  for (const name of ['home','cache','tmp']) fs.mkdirSync(path.join(owned,name));
  for (const name of ['user.npmrc','global.npmrc']) fs.writeFileSync(path.join(owned,name), '');
  env = { PATH: `${path.dirname(node)}:/usr/bin:/bin:/usr/sbin:/sbin`, HOME: path.join(owned,'home'), TMPDIR: path.join(owned,'tmp'), LANG: 'en_US.UTF-8', TZ: 'UTC', CI: 'true', npm_config_userconfig: path.join(owned,'user.npmrc'), npm_config_globalconfig: path.join(owned,'global.npmrc'), npm_config_cache: path.join(owned,'cache'), npm_config_registry: 'https://registry.npmjs.org/', npm_config_engine_strict: 'true', npm_config_audit: 'false', npm_config_fund: 'false', npm_config_update_notifier: 'false', DOCUSAURUS_TELEMETRY_DISABLED: '1' };
  result.environment = { node: process.version, execPath: process.execPath, npm: '11.20.0', keys: Object.keys(env).sort(), inheritedSecrets: false };
  // Reuse the original process-group supervisor byte-for-byte, not its gate entrypoint.
  const supervisorSource = fs.readFileSync(path.join(root,'packages/tenancy/scripts/run-tests.mjs'),'utf8');
  const body = supervisorSource.slice(supervisorSource.indexOf('const canceledExit'), supervisorSource.indexOf('\nfunction receiptRevoker'));
  const supervisorFile = path.join(owned,'supervisor.mjs');
  fs.writeFileSync(supervisorFile, `import {spawn} from 'node:child_process';\nimport {constants} from 'node:os';\nconst requireThat = (c,m) => {if(!c)throw new Error(m)};\n${body}\n`);
  result.supervisor = { source: 'packages/tenancy/scripts/run-tests.mjs', sourceSha256: hash(supervisorSource), exactBodySha256: hash(body), adaptation: 'Node imports and local assertion only; original body unchanged' };
  const { superviseRuntime } = await import(pathToFileURL(supervisorFile).href);
  const driver = path.join(owned,'driver.cjs');
  fs.writeFileSync(driver, `const fs=require('node:fs'),{spawnSync}=require('node:child_process');\nconst spec=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));\nconst r=spawnSync(spec.argv[0],spec.argv.slice(1),{cwd:spec.cwd,env:process.env,encoding:'utf8',maxBuffer:32*1024*1024});\nfs.writeFileSync(spec.output,JSON.stringify({argv:spec.argv,cwd:spec.cwd,exit:r.status,signal:r.signal,error:r.error?.message??null,stdout:r.stdout??'',stderr:r.stderr??''}));\nprocess.exitCode=r.status??1;\n`);
  async function run(name, argv, cwd, timeoutMs = 120000) {
    const commandOutput = path.join(owned,`command-${++counter}.json`);
    const spec = path.join(owned,`spec-${counter}.json`);
    fs.writeFileSync(spec,JSON.stringify({argv,cwd,output:commandOutput}));
    const oldEnv = { ...process.env };
    for (const k of Object.keys(process.env)) delete process.env[k];
    Object.assign(process.env,env);
    let supervision;
    const start = new Date().toISOString();
    try { supervision = await superviseRuntime(node,[driver,spec],{cwd:owned,timeoutMs}); }
    finally { for (const k of Object.keys(process.env)) delete process.env[k]; Object.assign(process.env,oldEnv); }
    const native = fs.existsSync(commandOutput) ? json(commandOutput) : null;
    const item = { name,start,end:new Date().toISOString(),supervision,native };
    result.executions.push(item);
    requireThat(supervision.groupEmpty && !supervision.escalated && !supervision.stopReason && native && native.error === null && native.signal === null, `Command failed supervision: ${name}`);
    return native;
  }
  if (!siteOnly) {
  const npmVersion = await run('npm identity',[node,npmCli,'--version'],owned);
  requireThat(npmVersion.exit === 0 && npmVersion.stdout === '11.20.0\n','Wrong npm identity');
  const priorPath = path.join(root,'docs/qa/evidence/014-cli-final-validation.json');
  requireThat(fileHash(priorPath) === 'c44870e1fc3be483d4bb6ce9b7cdd3bbcb44fd27a91333ebc1f2faa2077fa788','QA014 digest changed');
  const prior = json(priorPath);
  const artifact = prior.freshArtifact.archive.path;
  const authorityPath = path.join(root,'docs/qa/evidence/014-cli-final-consumerResources-014-run-6ke6Qr-candidate-authority.json');
  requireThat(fileHash(authorityPath) === prior.freshArtifact.currentProof.packAuthoritySha256,'Authority mismatch');
  const authority = json(authorityPath);
  const requiredMembers = authority.expectedMembers.filter(m => m.required);
  function artifactIdentity() {
    const bytes = fs.readFileSync(artifact);
    return { ...record(artifact), sha512: crypto.createHash('sha512').update(bytes).digest('hex'), sri: `sha512-${crypto.createHash('sha512').update(bytes).digest('base64')}` };
  }
  result.artifactBefore = artifactIdentity();
  requireThat(result.artifactBefore.sha256 === prior.freshArtifact.artifact.sha256 && result.artifactBefore.sha512 === prior.freshArtifact.artifact.sha512 && result.artifactBefore.sri === prior.freshArtifact.artifact.sri && result.artifactBefore.bytes === 54322,'Artifact identity mismatch');
  const tarBefore = await run('tar member inspection before',['/usr/bin/tar','-tzf',artifact],owned);
  requireThat(tarBefore.exit === 0,'Tar listing failed');
  const tarMembers = tarBefore.stdout.trim().split('\n').sort();
  same(tarMembers,requiredMembers.map(m => m.path).sort(),'Tar member identity mismatch');
  requireThat(tarMembers.length === 59,'Wrong tar count');
  result.tarMembers = tarMembers;
  result.authority = record(authorityPath);
  const readme = fs.readFileSync(path.join(root,'README.md'),'utf8');
  const fence = /^```ts\n([\s\S]*?)^```$/gm;
  const matches = [...readme.matchAll(fence)];
  requireThat(matches.length === 1,'Ambiguous README TS fence');
  const snippet = matches[0][1];
  const line = readme.slice(0,matches[0].index).split('\n').length;
  requireThat(line === 92 && snippet.endsWith('\n'),'README literal boundary changed');
  result.readme = { ...record(path.join(root,'README.md')), fenceStart:line, fenceEnd:line+snippet.split('\n').length, snippetSha256:hash(snippet), snippetBytes:Buffer.byteLength(snippet), literalSnippet:snippet, transformed:false, runtimeExecuted:false, sqlExecuted:false };
  const consumer = path.join(owned,'consumer'); fs.mkdirSync(consumer);
  fs.copyFileSync(artifact,path.join(consumer,'candidate.tgz'));
  const manifest = { name:'qa-readme-literal',version:'0.0.0',private:true,type:'module',engines:{node:'26.13.0'}, dependencies:{'@rls-drizzle/tenancy-internal':'file:./candidate.tgz','@nestjs/common':'12.3.3','@nestjs/core':'12.3.3','reflect-metadata':'0.2.2',rxjs:'7.8.2','drizzle-orm':'1.0.0-rc.5',pg:'8.23.1'}, devDependencies:{'@types/pg':'8.23.1','@types/node':'26.6.6',mysql2:'3.24.6',typescript:'7.0.2'} };
  fs.writeFileSync(path.join(consumer,'package.json'),JSON.stringify(manifest,null,2)+'\n');
  fs.writeFileSync(path.join(consumer,'readme-literal.ts'),snippet);
  const config = {compilerOptions:{target:'ES2024',module:'NodeNext',moduleResolution:'NodeNext',strict:true,exactOptionalPropertyTypes:true,skipLibCheck:false,noUncheckedIndexedAccess:true,noEmit:true,noEmitOnError:true,noErrorTruncation:true},files:['readme-literal.ts']};
  fs.writeFileSync(path.join(consumer,'tsconfig.json'),JSON.stringify(config,null,2)+'\n');
  result.consumer = { path:consumer,manifest,config,configSha256:fileHash(path.join(consumer,'tsconfig.json')) };
  const install = await run('README sandbox normal install engine-strict',[node,npmCli,'install','--engine-strict','--no-audit','--no-fund','--registry=https://registry.npmjs.org/'],consumer,240000);
  requireThat(install.exit === 0,'README dependency installation failed');
  const nm = path.join(consumer,'node_modules');
  const pkg = path.join(nm,'@rls-drizzle/tenancy-internal');
  const verifyInstalled = () => {
    const installed = files(pkg).map(f => path.relative(pkg,f)).sort();
    same(installed,requiredMembers.map(m => m.path.replace(/^package\//,'')).sort(),'Installed package member mismatch');
    for (const member of requiredMembers) {
      const file = path.join(pkg,member.path.replace(/^package\//,''));
      const stat = fs.lstatSync(file);
      requireThat(fileHash(file) === member.sha256 && stat.size === member.bytes && (stat.mode & 0o777) === member.mode,'Installed bytes or mode mismatch');
    }
    return { files:installed.length, allBytesHashesModesMatch:true, rootRealpath:fs.realpathSync(pkg), exports:json(path.join(pkg,'package.json')).exports };
  };
  result.installedBefore = verifyInstalled();
  const lock = json(path.join(consumer,'package-lock.json'));
  result.consumer.lock = {sha256:fileHash(path.join(consumer,'package-lock.json')),package:lock.packages['node_modules/@rls-drizzle/tenancy-internal'],pins:Object.fromEntries(Object.keys({...manifest.dependencies,...manifest.devDependencies}).map(name => [name,{installed:json(path.join(nm,name,'package.json')).version,...lock.packages[`node_modules/${name}`]}]))};
  const drizzleRoot = fs.realpathSync(path.join(nm,'drizzle-orm'));
  requireThat(drizzleRoot === path.join(nm,'drizzle-orm'),'Drizzle resolution escaped sandbox');
  for (const [f,h] of Object.entries(declaredHashes)) requireThat(fileHash(path.join(drizzleRoot,f)) === h,`Drizzle declaration changed: ${f}`);
  for (const [name,version] of Object.entries({...manifest.dependencies,...manifest.devDependencies})) if (name !== '@rls-drizzle/tenancy-internal') requireThat(json(path.join(nm,name,'package.json')).version === version,`Dependency version mismatch: ${name}`);
  requireThat(lock.packages['node_modules/@rls-drizzle/tenancy-internal'].integrity === result.artifactBefore.sri,'Installed tarball SRI mismatch');
  const cli = path.join(nm,'typescript/bin/tsc');
  const native = path.join(nm,`@typescript/typescript-${process.platform}-${process.arch}/lib/tsc`);
  const version = await run('README compiler identity',[node,cli,'--version'],consumer);
  requireThat(version.exit === 0 && version.stdout === 'Version 7.0.2\n','Wrong compiler identity');
  result.compilerIdentity = {cli,native,nativeSha256:fileHash(native),version:version.stdout,drizzleRoot,drizzleVersion:json(path.join(drizzleRoot,'package.json')).version};
  requireThat(result.compilerIdentity.nativeSha256 === authority.compilerIdentity,'Compiler binary differs from QA014');
  const showConfig = await run('README effective config',[node,cli,'-p','tsconfig.json','--showConfig'],consumer);
  requireThat(showConfig.exit === 0,'showConfig failed');
  result.consumer.effectiveConfig = JSON.parse(showConfig.stdout);
  const compilation = await run('README literal strict noEmit',[node,cli,'-p','tsconfig.json','--pretty','false','--locale','en','--listFiles'],consumer);
  const parsed = parseCompiler(compilation);
  const classification = classify(compilation,{version:'1.0.0-rc.5',drizzleRoot});
  const graph = parsed.graph;
  requireThat(graph.every(f => f.startsWith(consumer+path.sep)),'Compiler graph escaped sandbox');
  const importedPublicDeclarations = ['index.d.ts','drizzle/index.d.ts','nest/index.d.ts'].map(f => path.join(pkg,'dist',f));
  requireThat(importedPublicDeclarations.every(f => graph.includes(f)),'Public API declarations missing from graph');
  result.snippetCompilation = {nativeExit:compilation.exit,admission:classification.admission,accepted:classification.accepted,unexpected:classification.unexpected,localDiagnostics:parsed.diagnostics.filter(d => d.file === path.join(consumer,'readme-literal.ts')),graph:graph.map(f=>({path:path.relative(consumer,f),sha256:fileHash(f)})),emitted:parsed.emitted,publicDeclarations:importedPublicDeclarations.map(f => path.relative(consumer,f)),isTscPass:compilation.exit === 0};
  result.installedAfter = verifyInstalled();
  requireThat(fileHash(path.join(consumer,'readme-literal.ts')) === hash(snippet),'Snippet changed during compilation');
  if (classification.admission === 'BLOCKED') result.findings.push({id:'CLOSURE-README-TS',impact:'Snippet compiler diagnostics outside ADR0010',diagnostics:classification.unexpected});
  }
  // No reusable hash-bound website gate exists. Validate one physical copy only.
  result.website = {reason:'001 narrative 04/11 has no immutable source-bound raw; first independent current-tree validation',sourceBefore:sourceSite()};
  const site = path.join(owned,'website'); fs.mkdirSync(site);
  for (const name of Object.keys(result.website.sourceBefore)) {
    fs.mkdirSync(path.dirname(path.join(site,name)),{recursive:true}); fs.copyFileSync(path.join(root,'website',name),path.join(site,name));
  }
  fs.cpSync(path.join(root,'website/node_modules'),path.join(site,'node_modules'),{recursive:true,verbatimSymlinks:true});
  function validateLinks(directory) {
    let count = 0;
    for (const entry of fs.readdirSync(directory,{withFileTypes:true})) {
      const file = path.join(directory,entry.name);
      if (entry.isSymbolicLink()) { requireThat(fs.realpathSync(file).startsWith(path.join(site,'node_modules')+path.sep),'Website symlink escapes physical copy'); count++; }
      else if (entry.isDirectory()) count += validateLinks(file);
    }
    return count;
  }
  result.website.internalSymlinks = validateLinks(path.join(site,'node_modules'));
  result.website.versions = Object.fromEntries(['@docusaurus/core','typescript','react','react-dom'].map(n=>[n,json(path.join(site,'node_modules',n,'package.json')).version]));
  if (siteOnly) result.website.testReused = {result:previous.website.test,rawAttempt:'priorInstrumentationAttempt.raw',reason:'6/6 passed on byte-identical source/dependencies; .bin fix does not affect npm test entrypoint'};
  for (const script of (siteOnly ? ['typecheck','build'] : ['test','typecheck','build'])) {
    const command = await run(`001 website ${script}`,[node,npmCli,'run',script],site,240000);
    result.website[script] = {exit:command.exit,stdoutSha256:hash(command.stdout),stderrSha256:hash(command.stderr)};
    if (command.exit !== 0) { result.findings.push({id:`CLOSURE-001-${script.toUpperCase()}`,impact:'Current website gate failed',nativeExit:command.exit}); break; }
  }
  if (result.website.build?.exit === 0) {
    const html = fs.readFileSync(path.join(site,'build/index.html'),'utf8');
    result.website.html = {sha256:hash(html),ptBR:/<html[^>]*lang="pt-BR"/.test(html),project:html.includes('RLS Drizzle'),noBlogTutorialRoutes:!files(path.join(site,'build')).some(f=>/\/(blog|tutorial-basics|tutorial-extras)\//.test(f))};
    requireThat(result.website.html.ptBR && result.website.html.project && result.website.html.noBlogTutorialRoutes,'Site HTML smoke failed');
  }
  result.website.sourceAfter = sourceSite(); same(result.website.sourceAfter,result.website.sourceBefore,'Website checkout changed');
  if (!siteOnly) {
  const tarAfter = await run('tar member inspection after',['/usr/bin/tar','-tzf',artifact],owned);
  same(tarAfter.stdout.trim().split('\n').sort(),tarMembers,'Tar members changed');
  result.artifactAfter = artifactIdentity(); same(result.artifactAfter,result.artifactBefore,'Artifact changed');
  result.readmeAfterSha256 = fileHash(path.join(root,'README.md'));
  requireThat(result.readmeAfterSha256 === result.readme.sha256,'README changed during focal lane');
  }
} catch (error) {
  result.instrumentationOrBlock = {message:error.message,stack:error.stack};
  process.exitCode = 1;
} finally {
  const absentGroups = result.executions.map(e => {
    let exists = false; try { process.kill(-e.supervision.pgid,0); exists = true; } catch(error) { if(error.code !== 'ESRCH') throw error; }
    return {pgid:e.supervision.pgid,absent:!exists};
  });
  const current = fs.lstatSync(owned);
  const identityMatches = !current.isSymbolicLink() && current.isDirectory() && current.dev === owner.dev && current.ino === owner.ino;
  if (identityMatches && absentGroups.every(g=>g.absent)) fs.rmSync(owned,{recursive:true});
  result.cleanup = {identityMatches,groups:absentGroups,removed:!fs.existsSync(owned),checkedAt:new Date().toISOString(),resourcesOutsideOwnedCreated:false};
  result.completedAt = new Date().toISOString();
  result.collector = record(path.join(root,'docs/qa/evidence/001-015-017-closure-review.mjs'));
  fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({evidence:output,findings:result.findings,block:result.instrumentationOrBlock?.message,snippet:result.snippetCompilation && {nativeExit:result.snippetCompilation.nativeExit,admission:result.snippetCompilation.admission,locals:result.snippetCompilation.localDiagnostics.length},website:result.website && {test:result.website.test?.exit,typecheck:result.website.typecheck?.exit,build:result.website.build?.exit},cleanup:result.cleanup}));
}
