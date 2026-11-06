/** Independent QA: original009 supervisor only, closed env, two syntax checks, one run. */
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
const WORKER=RAW+'/017-external-postgres-worker.mjs';
const REPORT=RAW+'/017-external-postgres-qa-run.json';
const QA=RAW+'/017-external-postgres-validation.json';
const H=b=>createHash('sha256').update(b).digest('hex');
const file=p=>{const s=fs.lstatSync(p);assert(s.isFile()&&!s.isSymbolicLink());return {path:p,bytes:s.size,sha256:H(fs.readFileSync(p))};};
assert.equal(process.version,'v26.13.0');assert.equal(fs.realpathSync(process.execPath),NODE);assert.equal(process.cwd(),ROOT);
assert(!fs.existsSync(REPORT)&&!fs.existsSync(QA));
const fd=fs.openSync(QA,fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_WRONLY|fs.constants.O_NOFOLLOW,0o600);
const initial=fs.fstatSync(fd);
const evidence={schemaVersion:1,story:'017',front:'external-postgres-installed-tests-qa',
 startedAt:new Date().toISOString(),status:'STATIC_REVIEW_ACCEPTED_PENDING_SYNTAX_RUNTIME',
 review:{authorSha256:'5b30d3d2529b0891e6c17503bbce731af9f7dc3f445b14ef36aaddcc62b1352a',
  completeRunnerWorkerRead:true,scope:'New two-script installed lane only; no core/M4/014 re-review',
  boundaries:['Absence then CREATE ACK/OID/admin-owner/comment/server binding; no adoption by prefix',
   'Admin maintenance/new DB provision and fixed oracles only; runtime login IPC only',
   'Actual installed public imports and fixed59-file artifact; no ORM patch',
   'Native22012 and real-setter ACK faults at2/3 with work0/rollback ACK/discard/replacement',
   'Closed IPC/facts/independent oracle before CONTINUE; fail closed on worker stdio',
   'Cleanup only acknowledged/marked objects; uncertain DDL remains non-success']},
 memory:{consulted:true,reused:['017 source fault contract233–317','c448','M4','ADR0010','prior preflight']},
 documentation:{reused:['Node26 util/fs/child_process/IPC/zlib','pg8.23.1/pg-pool3.14.0','PostgreSQL18 CREATE/DROP/roles/RLS/activity/ownership'],newExternalApi:false},
 continuation:{previousInterruptedTool:'Empty patch invocation interrupted before syntax/runtime',priorQaRuntimeStarts:0,classification:'continuity/interruption, not product finding or prompt rework'},
 executions:[],productRunStarts:0,newFullGates:0,newBuildPackAudit:0,sourceEdited:false,rootLeaseUsed:false,
 cleanup:{wrapperTmpAbsent:false},failures:[]};
const save=()=>{const s=fs.lstatSync(QA);assert(s.dev===initial.dev&&s.ino===initial.ino&&!s.isSymbolicLink());const b=Buffer.from(JSON.stringify(evidence,null,2)+'\n');fs.ftruncateSync(fd,0);assert.equal(fs.writeSync(fd,b,0,b.length,0),b.length);fs.fsyncSync(fd);};
const projectRuntime=r=>r&&({pid:r.pid,pgid:r.pgid,childExit:r.childExit,childSignal:r.childSignal,
 spawnFailed:r.spawnError!==null,stopReason:r.stopReason,canceledSignal:r.canceledSignal,
 escalated:r.escalated,groupEmpty:r.groupEmpty,exit:r.exit??null});
let temp,identity,runtime;
const cancel={signal:undefined,stop:undefined,request(signal){this.signal??=signal;this.stop?.(signal);}};
const interrupt=()=>cancel.request('SIGINT'),terminate=()=>cancel.request('SIGTERM');
process.on('SIGINT',interrupt);process.on('SIGTERM',terminate);
try{
 const authorPath=ROOT+'/docs/implementation/017-external-postgres-tests.json';
 assert.equal(H(fs.readFileSync(authorPath)),evidence.review.authorSha256);
 const author=JSON.parse(fs.readFileSync(authorPath,'utf8'));
 for(const row of author.sourceManifest){const observed=file(ROOT+'/'+row.path);assert.equal(observed.sha256,row.sha256);assert.equal(observed.bytes,row.bytes);}
 evidence.sourceManifest=author.sourceManifest;
 const artifact=file(ROOT+'/'+author.artifact.path);assert.equal(artifact.sha256,author.artifact.sha256);assert.equal(artifact.bytes,54322);
 assert.equal(createHash('sha512').update(fs.readFileSync(artifact.path)).digest('hex'),author.artifact.sha512);
 evidence.artifact=artifact;evidence.qaCollector=file(RAW+'/017-external-postgres-qa-supervise.mjs');
 temp=fs.mkdtempSync(BASE+'/017-external-postgres-qa-');identity=fs.lstatSync(temp);
 evidence.cleanup.wrapperTmp={path:temp,dev:identity.dev,ino:identity.ino};
 for(const name of ['home','cache','tmp'])fs.mkdirSync(path.join(temp,name),{mode:0o700});
 for(const name of ['user.npmrc','global.npmrc'])fs.writeFileSync(path.join(temp,name),'',{flag:'wx',mode:0o600});
 const environment={PATH:path.dirname(NODE)+':/usr/bin:/bin:/usr/sbin:/sbin',HOME:temp+'/home',TMPDIR:temp+'/tmp',LANG:'C',LC_ALL:'C',TZ:'UTC',
  npm_config_userconfig:temp+'/user.npmrc',npm_config_globalconfig:temp+'/global.npmrc',npm_config_cache:temp+'/cache',npm_config_update_notifier:'false',RLS017_ALLOW_EXTERNAL_CREATE:'1'};
 evidence.environmentKeys=Object.keys(environment);evidence.noInheritedCredentials=true;
 for(const key of Object.keys(process.env))delete process.env[key];Object.assign(process.env,environment);save();
 for(const script of [RUN,WORKER]){
  const start=new Date().toISOString();const result=spawnSync(NODE,['--check',script],{cwd:ROOT,env:environment,encoding:'buffer',timeout:10000,maxBuffer:1048576,stdio:['ignore','pipe','pipe']});
  evidence.executions.push({kind:'SYNTAX_ONLY',script:path.basename(script),nativeExit:result.status,signal:result.signal,
   launchFailed:Boolean(result.error),stdoutBytes:result.stdout?.length??0,stderrBytes:result.stderr?.length??0,stdio:'DISCARDED_NO_RAW_OR_HASH',startedAt:start,endedAt:new Date().toISOString(),reason:'Fast feedback for new scripts without evaluation/DB'});save();
  assert.equal(result.status,0);assert.equal(result.signal,null);assert(!result.error);
 }
 assert(!fs.existsSync(REPORT));evidence.status='SINGLE_INSTALLED_RUN_ACTIVE';evidence.productRunStarts++;assert.equal(evidence.productRunStarts,1);save();
 const start=new Date().toISOString();
 runtime=await superviseRuntime(NODE,[RUN,'--report',REPORT],{cwd:ROOT,timeoutMs:240000},cancel);
 evidence.runtime=projectRuntime(runtime);
 evidence.executions.push({kind:'ORIGINAL009_SUPERVISED_RUN',nativeExit:runtime.childExit,signal:runtime.childSignal,
  startedAt:start,endedAt:new Date().toISOString(),timeoutMs:240000,reason:'Single newly authorized external PG18 installed fault lane; not full product QA'});save();
 assert(runtime.groupEmpty);assert.equal(runtime.spawnError,null);
 assert(fs.existsSync(REPORT));const report=JSON.parse(fs.readFileSync(REPORT,'utf8'));
 evidence.runnerReport=file(REPORT);
 const ids=['ROLE','OUTSIDE','IDENTITY','ORGANIZATION','ACCOUNTS_A','ACCOUNTS_B','HEALTHY_REUSE','CROSS_WRITE','CRUD_ROLLBACK','EMPTY_DENY','CONCURRENT','native-second','native-last','ack-second','ack-last','CLEAN_FINAL'];
 assert.deepEqual(report.cases.map(c=>c.id),ids);
 evidence.runtimeProjection={outcome:report.outcome,stage:report.stage,cases:report.cases.map(c=>({id:c.id,outcome:c.outcome,independentOracle:c.independentOracle})),oracleChecks:report.oracleChecks,
  workerNativeExit:report.worker?.nativeExit??null,workerSignal:report.worker?.signal??null,closedAcknowledged:report.worker?.closedAcknowledged===true,
  cleanup:report.cleanup,owned:report.owned,temporary:report.temporary};save();
 assert.equal(runtime.exit,0);assert.equal(runtime.childExit,0);assert.equal(runtime.childSignal,null);assert(!runtime.escalated&&runtime.stopReason===null);
 assert.equal(report.outcome,'PASS');assert(report.catalogValidated&&report.credentialPrinted===false);
 assert.equal(report.artifactSha256,artifact.sha256);assert.equal(report.cases.length,16);
 assert(report.cases.every(c=>c.outcome==='PASS'&&c.independentOracle));assert.equal(report.oracleChecks,18);
 assert(report.worker.closedAcknowledged&&report.worker.nativeExit===0&&report.worker.signal===null&&!report.worker.forced&&!report.worker.deadline&&!report.worker.protocolFailed&&!report.worker.spawnFailed&&report.worker.outputBytes===0);
 assert(report.install.nativeExit===0&&!report.install.forced&&!report.install.deadline&&!report.install.protocolFailed&&!report.install.spawnFailed);
 assert(report.cleanup.runtimeSessionsAbsent&&report.cleanup.dbAbsent&&report.cleanup.roleAbsent&&report.cleanup.adminClosed&&report.cleanup.tmpAbsent&&report.cleanup.childrenAbsent&&!report.cleanup.forced&&report.cleanup.codes.length===0);
 assert.equal(report.cleanup.outerGroupAbsent,'OUTER_OBSERVER_REQUIRED');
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
 evidence.limits=['JS installed runtime lane only, not new TSC/G3/G5 PASS','Does not close story017 or general compatibility','ACK seam modifies reply after actual SET; not a spontaneous PostgreSQL bad ACK claim','Admin only provision/oracle; original .env/database/userdata not modified'];
}catch(error){
 if(error.runtime&&!runtime)evidence.runtime=projectRuntime(error.runtime);
 evidence.failures.push({code:'QA_CHECK_OR_RUNTIME_FAILED',name:error instanceof assert.AssertionError?'AssertionError':'PRIVATE_FAILURE'});
 evidence.verdict='FAILED_OR_INCONCLUSIVE_REQUIRES_SAME_RAW_REVIEW';evidence.status='NON_SUCCESS';process.exitCode=1;
 if(fs.existsSync(REPORT)){evidence.runnerReport=file(REPORT);}
}finally{
 process.off('SIGINT',interrupt);process.off('SIGTERM',terminate);
 if(temp){
  const groupEmpty=evidence.runtime?.groupEmpty??(evidence.productRunStarts===0);
  if(groupEmpty){const s=fs.lstatSync(temp);assert(!s.isSymbolicLink()&&s.dev===identity.dev&&s.ino===identity.ino&&path.dirname(temp)===BASE);fs.rmSync(temp,{recursive:true});evidence.cleanup.wrapperTmpAbsent=!fs.existsSync(temp);}
  else evidence.cleanup.wrapperTmpRetained=true;
 }
 evidence.endedAt=new Date().toISOString();save();fs.closeSync(fd);
}
