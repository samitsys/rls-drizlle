"""Same sanitized report only; no Node/product imports, connection, SQL or retry."""
import hashlib
import json
import os
from pathlib import Path
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parents[3]
RAW=ROOT/'docs/qa/evidence'
QA=RAW/'017-external-postgres-validation.json'
RUN=RAW/'017-external-postgres-qa-run.json'
H=lambda data:hashlib.sha256(data).hexdigest()
e=json.loads(QA.read_text());r=json.loads(RUN.read_text())
assert H(RUN.read_bytes())==e['runnerReport']['sha256']
assert H((RAW/'017-external-postgres-qa-supervise.mjs').read_bytes())==e['qaCollector']['sha256']
assert len(e['executions'])==3 and e['productRunStarts']==1
assert all(x['nativeExit']==0 and x['signal'] is None and not x['launchFailed'] and x['stdoutBytes']==x['stderrBytes']==0 for x in e['executions'][:2])
assert e['runtime']['childExit']==e['runtime']['exit']==1 and e['runtime']['childSignal'] is None
assert e['runtime']['groupEmpty'] and not e['runtime']['escalated'] and e['runtime']['stopReason'] is None
assert r['stage']=='CREATE_DB' and r['outcome']=='FAILED' and r['primary']=={'stage':'CREATE_DB','code':'PRIVATE_TEST_FAILURE','sqlstate':None}
assert r['install']['nativeExit']==0 and r['install']['signal'] is None
assert not any(r['install'][k] for k in ['deadline','forced','spawnFailed','protocolFailed'])
assert r['worker'] is None and len(r['cases'])==16
assert all(x['outcome']=='NOT_OBSERVED' and x['facts']=={} and x['independentOracle'] is False for x in r['cases'])
assert r['oracleChecks']==0 and r['catalogValidated'] is False
owned=r['owned'];assert owned['dbAttempted'] and not owned['dbAck'] and not owned['dbMarked'] and owned['dbOid'] is None
assert not owned['roleAttempted'] and not owned['roleAck'] and not owned['roleMarked'] and owned['roleOid'] is None
assert r['server']['version']==180006
assert r['cleanup']['dbAbsent'] is True and r['cleanup']['adminClosed'] and r['cleanup']['tmpAbsent'] and r['cleanup']['childrenAbsent']
assert r['cleanup']['runtimeSessionsAbsent'] is None and r['cleanup']['roleAbsent'] is None
assert not r['cleanup']['forced'] and r['cleanup']['codes']==[]
assert r['cleanup']['outerGroupAbsent']=='OUTER_OBSERVER_REQUIRED'
assert e['cleanup']['wrapperTmpAbsent']
base=Path('/private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode')
assert r['temporary']['basename'].startswith('rls017-')
assert not os.path.lexists(base/r['temporary']['basename'])
assert not os.path.lexists(e['cleanup']['wrapperTmp']['path'])
for pid in [e['runtime']['pid'],r['install']['pid']]:
    try:os.kill(pid,0)
    except ProcessLookupError:pass
    else:raise AssertionError('Previously owned PID present/reused; no adoption')
try:os.killpg(e['runtime']['pgid'],0)
except ProcessLookupError:pass
else:raise AssertionError('Original009 owned group present')
for item in e['sourceManifest']:
    p=ROOT/item['path'];assert p.stat().st_size==item['bytes'] and H(p.read_bytes())==item['sha256']
artifact=Path(e['artifact']['path']);assert H(artifact.read_bytes())==e['artifact']['sha256']==r['artifactSha256']
assert hashlib.sha512(artifact.read_bytes()).hexdigest()==r['artifactSha512']
e['status']='COMPLETE_NON_SUCCESS_WITH_OWNED_CLEANUP'
e['verdict']='BLOCKED_EXTERNAL_PROVISION_CREATE_DB'
e['findings']=[{
 'id':'F017-EPG-01','severity':'HIGH','status':'OPEN','scope':'New private external provisioning runner, not an installed library/RLS failure',
 'stage':'CREATE_DB','source':{'path':'docs/qa/evidence/017-external-postgres-runner.mjs','line':207},
 'observed':'Normal isolated install and pre-DDL archive/installed59-byte/mode checks completed; PG18.6 maintenance identity and absent test names verified. CREATE_DB attempt did not obtain ACK/OID/marker; native runner1, worker not started,16 cases NOT_OBSERVED.',
 'primary':r['primary'],
 'causeLimit':'Report cannot distinguish the exact PostgreSQL rejection or another local failure on this pre-ACK path: primary sqlstate is null and no message was retained. Do not infer permissions, OWNER CURRENT_USER semantics, templates, active transactions, connection failure or a core defect without evidence.',
 'diagnosticGap':{'sourceLine':306,'detail':'Only a small SQLSTATE allowlist is retained; all other codes and non-pg errors project to null. This prevents exact cause attribution for the observed CREATE_DB failure.'},
 'remediation':'Author/coordinator: preserve a bounded allowlisted native error/stage discriminator for this CREATE_DB boundary, identify and correct only that provisioning cause, then seek a new dispatch for any further execution. Do not log messages/SQL/URI/credentials, weaken ownership or retest unchanged scripts here.'
}]
e['caseSummary']={'passed':0,'failed':0,'notObserved':16,'faultsExecuted':0,'independentDatasetOracles':0,'workerStarts':0,'roleCreatesAttempted':0,'dbCreatesAttempted':1,'dbCreateAcknowledgements':0}
e['installationEvidence']={'normalEngineStrictInstallExit':0,'npmOutputBytesDiscarded':r['install']['outputBytes'],
 'installed59Checks':'Original runner reached CREATE_DB only after installed() validated59 artifact members/modes/exports/pins/lockSRI; install/lock unchanged in code before DDL',
 'installedLockSha256':r['installedLockSha256'],'artifactAfterRunSha256':H(artifact.read_bytes()),'artifactAfterRunSha512':r['artifactSha512'],
 'postWorkerInstalled59Check':'NOT_REACHED: worker never started; TMP removed, no reinstall/readmission fabricated','newTscOrG3G5Pass':False}
e['cleanupReview']={'completeOwnedAttemptScope':True,'databaseName':owned['dbName'],'databaseCreateAttempted':True,'databaseCreateAck':False,'databaseOid':None,
 'databaseAbsentByOriginalMaintenanceCatalogCheck':True,'roleName':owned['roleName'],'roleCreateAttempted':False,'roleOid':None,'rolePostCleanupAbsenceObserved':False,
 'roleAbsenceLimit':'Role absent in original precondition and no CREATE ROLE reached; post-cleanup roleAbsent remains null. Not rewritten as observed true; no role adopted or dropped.',
 'runtimeSessionsLimit':'No worker/runtime login was started; runtimeSessionsAbsent remains null, not a fabricated query observation.',
 'ownedDbOrRoleDropIssued':False,'unknownObjectAdopted':False,'forcedTermination':False,'adminClosedByOriginalClientEnd':True,
 'runnerTmp':r['temporary'],'runnerTmpAbsent':True,'wrapperTmp':e['cleanup']['wrapperTmp'],'wrapperTmpAbsent':True,
 'original009Outer':e['runtime'],'outerGroupAbsentIndependentlyRechecked':True,'runnerAndInstallPidsAbsent':True,
 'additionalDbQueriesOrRecovery':0,'globalAbsenceClaimed':False}
e['failureClassification']={'runtimeRetries':0,'newFullGates':0,'ownInstrumentationFailures':0,'promptRework':0,'continuation':'Interrupted empty tool call before runtime; one authorized invocation only',
 'qaAssertion':'Supervisor wrapper asserted runner exit0 and correctly rejected observed native1. This is an expected failure gate, not a separate product diagnosis.'}
e['limits']=['No installed runtime/RLS/fault validation occurred; no story017 closure or new support claim','Prior014/c448/988 and ADR0010 four-error type waiver unchanged; no TSC/G3/G5 PASS',
 'Original .env was read only by runner into parent RAM; no credential/URI/SQL/error message/cause/stack/stdio payload persisted by QA',
 'No retry/diagnostic SQL/core debugging/root install/build/pack/audit/ExternalConsumer/remote/publish/push/PR/source changes']
e['analysisOnly']={'path':str(Path(__file__)),'sha256':H(Path(__file__).read_bytes()),'productCalls':0}
e['completedReviewAt']=datetime.now(timezone.utc).isoformat()
QA.write_text(json.dumps(e,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'verdict':e['verdict'],'syntaxExits':[0,0],'runnerNativeExit':1,'casesNotObserved':16,'workerStarted':False,'attemptedDatabaseAbsent':True,'roleCreateAttempted':False,'outerGroupAbsent':True,'qaSha256':H(QA.read_bytes()),'runnerReportSha256':H(RUN.read_bytes())},indent=2))
