/** Independent r2 collector derived from validated r1; original009 is the sole supervisor. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {superviseRuntime} from '../../../packages/tenancy/scripts/run-tests.mjs';

const ROOT='/Users/satanare/dev/rls-drizzle';
const BASE='/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode';
const NODE='/Users/satanare/.nvm/versions/node/v26.13.0/bin/node';
const RAW=ROOT+'/docs/qa/evidence';
const RUN=RAW+'/017-external-postgres-runner.mjs';
const REPORT=RAW+'/017-external-postgres-qa-run-r2.json';
const QA=RAW+'/017-external-postgres-validation-r2.json';
const H=b=>createHash('sha256').update(b).digest('hex');
const file=p=>{const s=fs.lstatSync(p);assert(s.isFile()&&!s.isSymbolicLink());return {path:p,bytes:s.size,sha256:H(fs.readFileSync(p))};};
const expect=(p,sha,bytes)=>{const r=file(p);assert.equal(r.sha256,sha);if(bytes!==undefined)assert.equal(r.bytes,bytes);return r;};
const absent=p=>{try{fs.lstatSync(p);return false;}catch(e){if(e.code==='ENOENT')return true;throw e;}};
assert.equal(process.version,'v26.13.0');assert.equal(fs.realpathSync(process.execPath),NODE);assert.equal(process.cwd(),ROOT);
assert(absent(REPORT)&&absent(QA));
const fd=fs.openSync(QA,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_WRONLY|fs.constants.O_NOFOLLOW,0o600);
const initial=fs.fstatSync(fd);
const evidence={schemaVersion:1,story:'017',front:'external-postgres-provision-fix-qa-r2',startedAt:new Date().toISOString(),status:'PRE_RUN',
 review:{authorSha256:'5b30d3d2529b0891e6c17503bbce731af9f7dc3f445b14ef36aaddcc62b1352a',
  deltaLines:4,scope:'Only provision delta against archived v1; prior independent full runner/worker review reused',
  changes:['Remove invalid OWNER CURRENT_USER; PostgreSQL18 default owner is executor','Capture root pg DatabaseError constructor','Classify bounded PG/assertion/JS errors and allow42601/25001/0A000 with bounded numeric position'],
  unchanged:['ACK/OID/admin-owner/comment/server binding','Worker/public installed imports/fault contract','Ownership-gated cleanup; no adoption by prefix'],
  snapshotRunner:{bytes:37762,sha256:'7fbcea6839833662e852466f2e9539ff389c5f153dfc8c3aa29d5f6e480461e8',method:'Python tarfile read in RAM, no extraction; all12 historical manifest rows checked before collector creation'}},
 reason:'Finding F017-EPG-01 corrected after focal diagnostic42601/position57; new dispatch, not unchanged retry',
 installationReason:'Prior owned sandbox removed; normal isolated install required for installed lane',
 memory:{consulted:true,reused:['prior017 review/preflight/fault contract233–317','014/c448/M4/ADR0010']},
 documentation:{reused:['PostgreSQL18 CREATE default ownership and cleanup/RLS','pg8.23.1/pg-pool3.14.0','Node26 util/fs/IPC/child_process/zlib'],newExternalApi:false},
 executions:[],productRunStarts:0,newFullGates:0,newBuildPackAudit:0,sourceEdited:false,cleanup:{wrapperTmpAbsent:false},failures:[]};
const save=()=>{const s=fs.lstatSync(QA);assert(s.dev===initial.dev&&s.ino===initial.ino&&!s.isSymbolicLink());const b=Buffer.from(JSON.stringify(evidence,null,2)+'\n');fs.ftruncateSync(fd,0);assert.equal(fs.writeSync(fd,b,0,b.length,0),b.length);fs.fsyncSync(fd);};
const project=r=>r&&({pid:r.pid,pgid:r.pgid,childExit:r.childExit,childSignal:r.childSignal,spawnFailed:r.spawnError!==null,stopReason:r.stopReason,canceledSignal:r.canceledSignal,escalated:r.escalated,groupEmpty:r.groupEmpty,exit:r.exit??null});
let temp,identity,runtime,checkpoint='INTEGRITY';
const cancel={signal:undefined,stop:undefined,request(signal){this.signal??=signal;this.stop?.(signal);}};
const interrupt=()=>cancel.request('SIGINT'),terminate=()=>cancel.request('SIGTERM');
process.on('SIGINT',interrupt);process.on('SIGTERM',terminate);
try{
 const authorPath=ROOT+'/docs/implementation/017-external-postgres-tests.json';expect(authorPath,evidence.review.authorSha256);
 const author=JSON.parse(fs.readFileSync(authorPath,'utf8'));
 evidence.snapshot=expect(RAW+'/017-external-postgres-provision-v1.tgz','f255bfcb2792217d0247317afdb77729cd6cdf14d0b24dfffccdbea00388f602');
 evidence.diagnostic=expect(RAW+'/017-external-postgres-create-diagnostic.json','1cd86c9a0e267231fcfb40796866f4fa2dde46c0cf7bc3c2b4d7fa9e744b05a4');
 for(const row of author.sourceManifest){
  if(row.path==='docs/qa/evidence/017-external-postgres-runner.mjs'){
   assert.equal(row.sha256,evidence.review.snapshotRunner.sha256);assert.equal(row.bytes,37762);
  }else expect(ROOT+'/'+row.path,row.sha256,row.bytes);
 }
 evidence.historicalSourceManifest=author.sourceManifest;
 evidence.currentRunner=expect(RUN,'cb4b248a0086500d224b9987427d36bd9d60d449b2221f802f59ef4b88df4bd1',38086);
 evidence.originalSupervisor=expect(ROOT+'/packages/tenancy/scripts/run-tests.mjs','59e5d50aed02a6fc2b9c59dab23d562283c108a10f550f5f12bcc0776ebd33b9');
 const prior=JSON.parse(fs.readFileSync(RAW+'/017-external-postgres-validation.json','utf8'));
 expect(RAW+'/017-external-postgres-validation.json','6f7c27579e9f50cc73338496347cf02078fcc5d0f4b4877366eef2b81887580f');
 const workerSyntax=prior.executions.find(x=>x.kind==='SYNTAX_ONLY'&&x.script==='017-external-postgres-worker.mjs');assert(workerSyntax&&workerSyntax.nativeExit===0&&workerSyntax.signal===null&&!workerSyntax.launchFailed);
 evidence.reusedWorkerSyntax={source:'017-external-postgres-validation.json',nativeExit:0,sha256:'7df2a9892cc661be4f341a949354e09b7ac4a2086988c932bfe108ce782dc39c',rerun:false};
 const artifact=expect(ROOT+'/'+author.artifact.path,author.artifact.sha256,54322);
 assert.equal(createHash('sha512').update(fs.readFileSync(artifact.path)).digest('hex'),author.artifact.sha512);
 evidence.artifact=artifact;evidence.qaCollector=file(RAW+'/017-external-postgres-qa-supervise-r2.mjs');
 temp=fs.mkdtempSync(BASE+'/017-external-postgres-qa-r2-');identity=fs.lstatSync(temp);
 evidence.cleanup.wrapperTmp={path:temp,dev:identity.dev,ino:identity.ino};
 for(const name of ['home','cache','tmp'])fs.mkdirSync(path.join(temp,name),{mode:0o700});
 for(const name of ['user.npmrc','global.npmrc'])fs.writeFileSync(path.join(temp,name),'',{flag:'wx',mode:0o600});
 const environment={PATH:path.dirname(NODE)+':/usr/bin:/bin:/usr/sbin:/sbin',HOME:temp+'/home',TMPDIR:temp+'/tmp',LANG:'C',LC_ALL:'C',TZ:'UTC',npm_config_userconfig:temp+'/user.npmrc',npm_config_globalconfig:temp+'/global.npmrc',npm_config_cache:temp+'/cache',npm_config_update_notifier:'false',RLS017_ALLOW_EXTERNAL_CREATE:'1'};
 evidence.environmentKeys=Object.keys(environment);evidence.noInheritedCredentials=true;
 for(const key of Object.keys(process.env))delete process.env[key];Object.assign(process.env,environment);save();
 checkpoint='RUNNER_SYNTAX';
 const syntaxStart=new Date().toISOString();const result=spawnSync(NODE,['--check',RUN],{cwd:ROOT,env:environment,encoding:'buffer',timeout:10000,maxBuffer:1048576,stdio:['ignore','pipe','pipe']});
 evidence.executions.push({kind:'SYNTAX_ONLY',script:path.basename(RUN),nativeExit:result.status,signal:result.signal,launchFailed:Boolean(result.error),stdoutBytes:result.stdout?.length??0,stderrBytes:result.stderr?.length??0,stdio:'DISCARDED_NO_RAW_OR_HASH',startedAt:syntaxStart,endedAt:new Date().toISOString(),reason:'Four-line runner change; unchanged worker syntax0 reused'});save();
 assert.equal(result.status,0);assert.equal(result.signal,null);assert(!result.error);
 checkpoint='SUPERVISED_R2';assert(absent(REPORT));evidence.status='SINGLE_INSTALLED_RUN_ACTIVE';evidence.productRunStarts++;assert.equal(evidence.productRunStarts,1);save();
 const start=new Date().toISOString();runtime=await superviseRuntime(NODE,[RUN,'--report',REPORT],{cwd:ROOT,timeoutMs:240000},cancel);
 evidence.runtime=project(runtime);evidence.executions.push({kind:'ORIGINAL009_SUPERVISED_RUN',nativeExit:runtime.childExit,signal:runtime.childSignal,startedAt:start,endedAt:new Date().toISOString(),timeoutMs:240000,reason:evidence.reason,installationReason:evidence.installationReason});save();
 assert(runtime.groupEmpty);assert.equal(runtime.spawnError,null);assert(!absent(REPORT));
 const report=JSON.parse(fs.readFileSync(REPORT,'utf8'));evidence.runnerReport=file(REPORT);
 evidence.runtimeProjection={outcome:report.outcome,stage:report.stage,oracleChecks:report.oracleChecks,cleanup:report.cleanup,owned:report.owned,temporary:report.temporary};save();
 checkpoint='NATIVE_EXITS';assert.equal(runtime.exit,0);assert.equal(runtime.childExit,0);assert.equal(runtime.childSignal,null);assert(!runtime.escalated&&runtime.stopReason===null);
 checkpoint='CASES_ORACLES';
 const ids=['ROLE','OUTSIDE','IDENTITY','ORGANIZATION','ACCOUNTS_A','ACCOUNTS_B','HEALTHY_REUSE','CROSS_WRITE','CRUD_ROLLBACK','EMPTY_DENY','CONCURRENT','native-second','native-last','ack-second','ack-last','CLEAN_FINAL'];assert.deepEqual(report.cases.map(c=>c.id),ids);
 assert.equal(report.outcome,'PASS');assert(report.catalogValidated&&report.credentialPrinted===false);assert.equal(report.artifactSha256,artifact.sha256);
 assert(report.cases.every(c=>c.outcome==='PASS'&&c.independentOracle));assert.equal(report.oracleChecks,18);
 checkpoint='WORKER_INSTALL_CLEANUP';
 assert(report.worker.closedAcknowledged&&report.worker.nativeExit===0&&report.worker.signal===null&&!report.worker.forced&&!report.worker.deadline&&!report.worker.protocolFailed&&!report.worker.spawnFailed&&report.worker.outputBytes===0);
 assert(report.install.nativeExit===0&&!report.install.forced&&!report.install.deadline&&!report.install.protocolFailed&&!report.install.spawnFailed);
 assert(report.cleanup.runtimeSessionsAbsent&&report.cleanup.dbAbsent&&report.cleanup.roleAbsent&&report.cleanup.adminClosed&&report.cleanup.tmpAbsent&&report.cleanup.childrenAbsent&&!report.cleanup.forced&&report.cleanup.codes.length===0);assert.equal(report.cleanup.outerGroupAbsent,'OUTER_OBSERVER_REQUIRED');
 checkpoint='ROLE_FAULT_FACTS';
 const r=report.cases.find(c=>c.id==='ROLE').facts;assert(r.oid===report.owned.roleOid&&r.same&&!r.rolsuper&&!r.rolbypassrls&&!r.rolcreatedb&&!r.rolcreaterole&&!r.rolinherit&&!r.rolreplication&&r.memberships===0&&!r.owns);
 for(const id of ['native-second','native-last','ack-second','ack-last']){
  const f=report.cases.find(c=>c.id===id).facts;const native=id.startsWith('native'),target=id.endsWith('second')?2:3;
  assert(f.target===target&&f.native===native&&f.works===0&&f.called===target&&f.confirmed===(native?target-1:target));
  assert.equal(f.sqlstate,native?'22012':null);assert.equal(f.code,native?null:'TENANT_TRANSACTION_COMMAND_UNCONFIRMED');
  assert.deepEqual(f.preflights,[0,1,2]);assert.deepEqual(f.setterKeys,[0,1,2].slice(0,target));assert.equal(f.firstSetterIndex,4);
  assert(f.rollback===1&&f.rollbackAck===1&&f.commit===0&&f.removed===1&&f.clientEnded===1&&f.before!==f.after&&f.clean);
 }
 const reuse=report.cases.find(c=>c.id==='HEALTHY_REUSE').facts;assert(reuse.pids.length===5&&new Set(reuse.pids).size===1&&reuse.units===3&&reuse.rollback===1&&reuse.absent===3);
 assert.deepEqual(report.cases.find(c=>c.id==='CROSS_WRITE').facts,{sqlstate:'42501',causeDepth:1,inserted:0});
 assert.deepEqual(report.cases.find(c=>c.id==='EMPTY_DENY').facts,{acquired:0,works:0,code:'CONTEXT_EMPTY_DENIED'});
 evidence.verdict='INSTALLED_EXTERNAL_PG18_FAULT_LANE_VALIDATED';evidence.status='COMPLETE';
 evidence.limits=['JS installed runtime lane only; not TSC/G3/G5 PASS','No whole-story017 closure or universal support claim','ACK seam changes reply after actual SET; not spontaneous PostgreSQL bad ACK','Original env/database/userdata and historical evidence unchanged'];
}catch(error){
 if(error.runtime&&!runtime)evidence.runtime=project(error.runtime);
 evidence.failures.push({code:'QA_CHECK_OR_RUNTIME_FAILED',checkpoint,name:error instanceof assert.AssertionError?'AssertionError':'PRIVATE_FAILURE'});
 evidence.verdict='FAILED_OR_INCONCLUSIVE_REQUIRES_SAME_RAW_REVIEW';evidence.status='NON_SUCCESS';process.exitCode=1;
 if(!absent(REPORT))evidence.runnerReport=file(REPORT);
}finally{
 process.off('SIGINT',interrupt);process.off('SIGTERM',terminate);
 if(temp){const empty=evidence.runtime?.groupEmpty??(evidence.productRunStarts===0);
  if(empty){const s=fs.lstatSync(temp);assert(!s.isSymbolicLink()&&s.dev===identity.dev&&s.ino===identity.ino&&path.dirname(temp)===BASE);fs.rmSync(temp,{recursive:true});evidence.cleanup.wrapperTmpAbsent=absent(temp);}else evidence.cleanup.wrapperTmpRetained=true;
 }
 evidence.endedAt=new Date().toISOString();save();fs.closeSync(fd);
}
