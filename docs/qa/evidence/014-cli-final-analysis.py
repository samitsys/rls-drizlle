"""Final QA-D over original consumer/example raw only; no runtime or audit repetition."""
import collections
import hashlib
import json
import os
from pathlib import Path

ROOT = Path('/Users/satanare/dev/rls-drizzle')
RAW = ROOT / 'docs/qa/evidence'
prior = json.loads((RAW/'014-negative-codes-cleanup-validation.json').read_text())
reader = RAW/'014-negative-codes-analysis.py'
assert hashlib.sha256(reader.read_bytes()).hexdigest() == prior['analysisCollector']['sha256']
source = reader.read_text().replace('014-negative-codes-cleanup-validation.json','014-cli-final-validation.json')
source = source.replace("report['outcome'] == 'UNCERTAIN'", "report['outcome'] == 'EXPERIMENTAL_READY_FOR_QA'")
source = source.replace('== 58\n','== 69\n').replace('== 977\n','== 988\n')
source = source.replace("E['gates']['typecheck']['exit'] == E['gates']['consumer']['exit'] == 1", "E['gates']['typecheck']['exit'] == 1 and E['gates']['consumer']['exit'] == 0")
source = source.replace('014-four-f05-validation.json','014-worker-pool-drain-validation.json')
# Exact installed native tuples/23+11/source restoration/emission/TAR/preimages reader.
exec(compile(source[:source.index("worker = next(c for c in report['commands']")],'<same014-final-native-proof-tar-reader>','exec'),globals())
consumer = report
consumer_files = dict(files)
def records(label):
    return {Path(f['originalPath']).name:f for row in E[label] for f in row['retained']}
example_files = records('exampleResources')
def checked_read(mapping,name):
    r = mapping[name]['archived']; b = Path(r['path']).read_bytes()
    assert H(b) == r['sha256'] and len(b) == r['bytes']
    return json.loads(b)
example = checked_read(example_files,'example-wrapper-final.json')
assert example['outcome'] == 'EXPERIMENTAL_READY_FOR_QA' and E['gates']['example']['exit'] == 0
assert example['artifactIdentity']['value'] == identity
assert not any(c['id'] in ['PACK','LIBRARY_BUILD','LIBRARY_TYPES'] for c in example['commands'])
assert sum(c['id']=='PACK' for c in consumer['commands']) == 1
assert E['freezeAfterConsumer']['stable'] and E['freezeAfterExample']['stable']
assert H(Path(E['sameArtifactForExample']['path']).read_bytes()) == artifact['sha256']
assert Path(E['sameArtifactForExample']['path']).is_absolute()
assert E['sameArtifactForExample']['sha256'] == artifact['sha256']
example_gate = next(g for g in example['gates']['installedG5'] if g['laneId']=='example')
assert example_gate['status'] == 'EXACT_FOUR_WAIVER'
assert example_gate['typecheck']['process']['nativeExit'] == 1 and example_gate['build']['process']['nativeExit'] == 2
assert example_gate['typecheck']['diagnostics'] == nest['typecheck']['diagnostics'] == example_gate['build']['diagnostics']
proof = checked_read(example_files,'example-emission-6.json')
assert proof['inputsBefore'] == proof['inputsAfter'] and proof['checkerNativeExit'] == 1 and proof['nativeExit'] == 2
emitted = checked_read(example_files,'example-emit-native-6.json')
diagnostics,graph,outputs = parse_native(emitted)
assert len(diagnostics) == 4 and len(outputs) == len(proof['projection']['files']) > 0
assert sorted(key(project(d)) for d in diagnostics) == sorted(key(d) for d in nest['typecheck']['diagnostics'])
assert proof['projection']['graphSha256'] == example_gate['build']['inputGraphSha256']

lanes = []; groups = set(r['pgid'] for r in E['executions'])|set(r['pgid'] for r in E['runtimeResults'])
pids = set(); fixture_ids = []; workers = []; cancellations = []
for mode,r,mapping in [('consumer',consumer,consumer_files),('example',example,example_files)]:
    cleanup = r['cleanup']; supervisor = r['supervisor']['value']
    assert cleanup['cleanupCodes'] == [] and cleanup['primaryPresent'] is False and cleanup['primaryCode'] is None
    assert not cleanup['uncertain'] and not cleanup['deadlineHit'] and cleanup['cancelledSignal'] is None
    assert all(cleanup[field] == {'kind':'observed','value':True} for field in ['closeAcknowledged','fixtureRemoved','transientRemoved','processGroupEmpty'])
    assert supervisor['childExit'] == 0 and supervisor['childSignal'] is None
    assert supervisor['groupEmpty'] and not supervisor['escalated'] and not supervisor['deadlineHit']
    groups.add(supervisor['pgid']['value']); pids.add(supervisor['pid']['value'])
    assert len(cleanup['fixtureResources']) == 5
    for f in cleanup['fixtureResources']:
        assert f['oracleVerified'] and f['ownershipChecked']
        assert f['containerAbsent'] == f['networkAbsent'] == {'kind':'observed','value':True}
        fixture_ids.append({'mode':mode,**f})
    for cmd in r['commands']:
        assert cmd['process']['kind']=='started' and cmd['process']['closed']
        assert cmd['process']['signal'] is None and not cmd['process']['deadlineHit'] and not cmd['process']['outputLimitHit'] and not cmd['process']['spawnFailed']
        pids.add(cmd['process']['pid']['value'])
    worker = next(c for c in r['commands'] if c['id']=='WORKER')
    assert worker['process']['nativeExit'] == 0 and worker['sanitizedOutputSha256'] == {'kind':'observed','value':H(b'')}
    workers.append({'mode':mode,**worker})
    for lane in r['lanes']:
        assert lane['status']=='PASS' and all(c['outcome']=='PASS' for c in lane['caseResults'])
        counts = lane['children']; assert counts['activeAtEnd']==counts['streamsOpenAtEnd']==0
        assert counts['spawned']==counts['closed'] and not counts['forcedTermination']
        lanes.append({'mode':mode,'id':lane['id'],'caseCount':len(lane['caseResults']),'children':counts})
    installed = next(l for l in r['lanes'] if l['id'] in ['nest-esm','example'])
    cases = {c['caseId']:c for c in installed['caseResults']}
    assert len(cases)==31 and sum(k.startswith('I-') for k in cases)==7 and sum(k.startswith('H-') for k in cases)==20
    assert cases['O-FINAL20']['observations']['value']['validatedRowCount']=={'kind':'observed','value':20}
    context = cases['I-CONTEXT']['observations']['value']
    assert context['oracleBefore'] and context['oracleAfter'] and len(context['scenarios'])==17 and len(context['http'])==9
    abort = cases['H-ABORT']['observations']['value']; assert abort['requestClosed'] and abort['socketClosed'] and abort['followup']['status']['value']==200
    cli = next(l for l in r['lanes'] if l['id']=='cli'); assert len(cli['caseResults'])==12
    cli_cases = {c['caseId']:c for c in cli['caseResults']}
    cancel = next(c for c in r['commands'] if c['caseId']=='K-CANCEL')
    assert cancel['sanitizedArgv'][0]=='tenancy-internal' and cancel['process']['nativeExit']==5
    delivery = cancel['signalDelivery']['value']
    assert delivery=={'signal':'SIGINT','delivered':True,'targetPid':cancel['process']['pid']['value'],'afterSpawn':True,'afterReadiness':True,'readinessKind':'postgres-startup'}
    cancel_facts = cli_cases['K-CANCEL']['observations']['value']
    assert cancel_facts['jsonParsed'] and cancel_facts['reportStatus']['value']=='cancelled' and 'CANCELLED' in cancel_facts['findings']
    assert cancel_facts['process']==cancel['process']
    for case_id,prefix in [('K-BASELINE','inventory-v1'),('K-CONTEXT-V2','inventory-v2')]:
        facts = cli_cases[case_id]['observations']['value']
        assert facts['process']['nativeExit']==0 and facts['reportStatus']['value']=='conformant' and facts['findings']==[]
        assert sorted(facts['checksExecuted'])==sorted([prefix,'catalog-roles','catalog-tables','catalog-policies','catalog-grants'])
    drift = cli_cases['K-DRIFT']['observations']['value']
    assert drift['process']['nativeExit']==1 and drift['reportStatus']['value']=='findings' and 'CATALOG_DRIFT' in drift['findings']
    cancellations.append({'mode':mode,'command':cancel,'case':cli_cases['K-CANCEL']})
    for name in mapping:
        if name.startswith('command-') and name.endswith('-drain.json'):
            d=checked_read(mapping,name)
            assert not d['forced'] and d['closed'] and not d['observationFailed'] and d['remainingPids']==[] and d['descendantsEmpty']['value']

audits = []; graph_inventory = {}; license_inventory = []
canonical = lambda v: json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()
for mode,mapping in [('consumer',consumer_files),('example',example_files)]:
    for name in sorted(mapping):
        if name.startswith('audit-') and name.endswith('-observation.json'):
            value=checked_read(mapping,name); body=json.loads(value['sanitizedStdoutUtf8'])
            assert value['nativeExit']==0 and body['metadata']['vulnerabilities']['total']==0
            assert H((value['sanitizedStdoutUtf8']+'\n'+value['sanitizedStderrUtf8']).encode())==value['sanitizedOutputSha256']['value']
            audits.append({'mode':mode,'graphSha256':value['graphSha256'],'nativeExit':0,'vulnerabilities':body['metadata']['vulnerabilities'],'raw':mapping[name]['archived']})
        elif '-graph-' in name:
            value=checked_read(mapping,name); lock=value['lock']; assert H(lock['utf8'].encode())==lock['sha256']
            packages=json.loads(lock['utf8'])['packages']; assert H(canonical(packages))==lock['graphSha256']
            existing=graph_inventory.get(lock['graphSha256'])
            if existing:
                assert existing['scope']==value['installationScope']; continue
            graph_inventory[lock['graphSha256']]={'scope':value['installationScope'],'graphSha256':lock['graphSha256'],'physicalEntriesIncludingRoot':len(value['physicalPackages']),'raw':mapping[name]['archived']}
            external={location:entry for location,entry in packages.items() if location.startswith('node_modules/') and not entry.get('link') and not entry.get('resolved','').startswith('file:')}
            counts=collections.Counter(str(entry.get('license','NOT_DECLARED')) for entry in external.values())
            provenance=collections.Counter('registry-integrity' if entry.get('integrity') and entry.get('resolved','').startswith('https://registry.npmjs.org/') else 'OTHER_OR_MISSING' for entry in external.values())
            license_inventory.append({'scope':value['installationScope'],'lockExternalEntriesIncludingOffHost':len(external),'declaredLicenseCounts':dict(counts),'resolutionCounts':dict(provenance),'declarationOnlyNotTextOrLegalApproval':True,'source':mapping[name]['archived']})
assert len(audits)==len(graph_inventory)==4
assert len({a['graphSha256'] for a in audits})==4
assert {g['scope'] for g in graph_inventory.values()}=={'library','core-only','nest-esm','example'}
assert sum(c['id']=='AUDIT' for c in consumer['commands']+example['commands'])==4
assert any(item['pathLabel'].startswith('source-candidate/audit-') for item in example['retainedArtifacts'])
assert len(fixture_ids)==10 and len({r['containerId']['value'] for r in fixture_ids})==10
for group in sorted(groups):
    try: os.killpg(group,0)
    except ProcessLookupError: pass
    else: raise AssertionError('Own group present; no foreign sweep')
for pid in sorted(pids):
    try: os.kill(pid,0)
    except ProcessLookupError: pass
    else: raise AssertionError('Recorded PID present/reused; no adoption')
retentions=[]
for label in ['consumerResources','exampleResources']:
    for row in E[label]:
        p=Path(row['path']); s=p.lstat(); assert not p.is_symlink() and (s.st_dev,s.st_ino)==(row['dev'],row['ino'])
        assert sorted(f.name for f in p.iterdir())==['retained']
        assert len(list((p/'retained').iterdir()))==len(row['retained'])
        retentions.append({'path':str(p),'dev':s.st_dev,'ino':s.st_ino,'files':len(row['retained']),'onlyRetained':True})
assert sorted(r['files'] for r in retentions)==[29,60]
assert E['cleanup']['collectorTmpAbsent'] and not os.path.lexists(E['cleanup']['ownedTmp'])
assert not os.path.lexists(ROOT/'packages/tenancy/.checked-lease') and not list((ROOT/'packages/tenancy').glob('.checked-staging-*'))
assert E['newUnitResidualNames']==[]
for row in E['deltaReview']['priorCF0fSources']:
    expected=E['deltaReview']['afterSha256'] if row['path']==E['deltaReview']['path'] else row['afterSha256']
    assert H((ROOT/row['path']).read_bytes())==expected
for receipt_file in ['.checked-test-receipt.json','.checked-build-receipt.json']:
    r=json.loads((ROOT/'packages/tenancy'/receipt_file).read_text())
    for name,digest in r['inputs'].items(): assert H(Path(name).read_bytes())==digest
    target='.test-dist' if 'test' in receipt_file else 'dist'
    for name,digest in r['files'].items(): assert H((ROOT/'packages/tenancy'/target/name).read_bytes())==digest

E['verdict']='QA_D_EXPERIMENTAL_LOCAL_CANDIDATE_VALIDATED_WITH_NOTES'
E['stop']='Original fresh consumer and same-proof example both EXPERIMENTAL_READY_FOR_QA/native0. All installed program/HTTP/CLI/oracles/cleanup pass; four exact upstream errors remain experimental. Final local QA-D accepted with documentation/license notes, not publication/type support or story status change.'
E['findings']=[{'id':'F014-CR-01','status':'RESOLVED','evidence':'R05 one-item inverse matches;69/69 focal and988/988 full pass.'},{'id':'F014-PD-01','status':'RESOLVED_INSTALLED_CONSUMER_AND_EXAMPLE','evidence':'Both real installed bins deliver owned SIGINT after postgres-startup and produce native5/cancelled/CANCELLED; doctor checks/drift and final cleanup pass.'}]
E['installedAnalysis']={'consumerOutcome':consumer['outcome'],'exampleOutcome':example['outcome'],'reports':[consumer_files['consumer-wrapper-final.json']['archived'],example_files['example-wrapper-final.json']['archived']],
    'lanes':lanes,'totalCasePass':sum(l['caseCount'] for l in lanes),'workers':workers,'cancellations':cancellations,'negatives':negatives,'sourceRestored':restored,'exampleEmission':example_files['example-emission-6.json']['archived'],
    'strictG3Pass':False,'strictG5Pass':False,'sameArtifactAndEntireIdentity':True,'programCasesPerRuntime':7,'httpCasesPerRuntime':20,'contextScenariosPerRuntime':17,'contextHttpPerRuntime':9,'finalOracleRowsPerRuntime':20}
E['freshArtifact']={'artifact':artifact,'archive':packed,'buildOutputs':58,'members':59,'maps':0,'binMode':'0755','freshPackCommandCount':1,'samePublishedDigestMeasured':True,'oldAttestationReused':False,
    'currentProof':{k:identity[k] for k in ['inputsSha256','buildReceiptSha256','packAuthoritySha256','contentManifestSha256']},'exampleSource':E['sameArtifactForExample'],'noLibraryRebuildOrRepackBetweenLanes':True,'allSealsStable':True}
E['qaD']={'status':'ACCEPTED_EXPERIMENTAL_LOCAL_SCOPE_WITH_NOTES','consumerAndExampleComplete':True,'graphs':list(graph_inventory.values()),'audits':audits,'licenseDeclarations':license_inventory,'auditQueries':4,'duplicateGraphQueries':0,
    'advisoryTriage':'All four actual queries succeed with zero reported vulnerabilities. No advisory returned for per-advisory reachability triage; not universal vulnerability absence or a VEX claim.',
    'licenseProvenanceNotes':'Reuse LIC014/LTR014 source/text/LicenseRef gaps for exact Drizzle/oxlint/TypeScript pins. Current retained locks/graphs preserve direct/transitive version/resolved/SRI and declared license deltas including mysql2. No legal PASS; private UNLICENSED/name release decisions remain human, not runtime blockers.',
    'documentationNotes':['Installed example main.ts compiles under exact-four conditional emission and executes against same tgz. README inline snippets were not separately extracted/compiled/executed; do not claim this.', 'Root README/example README/compatibility/story/corpus contain historical pending/zero-G5 statements and need documentary reconciliation to this evidence/ADR0010. No source/pin/claim changes made in this restricted QA.', 'Package README is absent and tarball contains only59 admitted files; local private docs live at repository paths. This is not a publishing/documentation-completeness approval.'],
    'notGranted':['TSC/G3/G5 strict PASS','stable/general compatibility','publication/legal approval','full story/doc/corpus closure','RLS protection for untested surfaces']}
E['ownProductDatabasesAllocated']=10
E['finalCleanup']={'completeOwnedScope':True,'fixtureResources':fixture_ids,'containersRemovedAndAbsent':10,'networksRemovedAndAbsent':10,'originalOwnershipOracleChecks':True,
    'ownGroups':[{'pgid':g,'absent':True} for g in sorted(groups)],'recordedPidsAbsent':sorted(pids),'noForcedTerminationOrEscalation':True,'bothWorkerClosedAcks':True,
    'listenerSocketEvidence':'Native worker0/CLOSED covers app/pool close assertions; H-ABORT proves request/socket close and followup200 in both lanes. Witness.close awaited by original installedCli; its failure would make lane/cleanup non-success. Focal/full loopback tests also pass close/refused reconnect. No separate live TCP sweep or global-zero claim.',
    'leaseControlTransientMarkerAbsent':True,'stagingAbsent':True,'collectorTmp':E['cleanup'],'retentions':retentions,'test67Build58ReceiptsRetained':True,'otherRunsTouched':False,'globalZeroResiduesClaimed':False}
E['notReached']=[]
E['notRun']=['Standalone extraction/compilation/execution of README inline snippets','documentation/corpus/status rewrites','publication/PR/push/legal sign-off']
E['criterionReached']='Complete same-artifact experimental installed consumer+example and delimited QA-D; stop, no further product jobs or resource acquisition.'
E['failureClassification']={'productRetries':0,'ownInstrumentationFailures':0,'promptRework':0,'repeatedFocalReason':'finding: principal corrected one stale R05 fixture datum after the preceding focal failure; prior failure remains authoring fixture error, not RLS or waiver change'}
E['analysisCollector']={'path':str(Path(__file__)),'sha256':H(Path(__file__).read_bytes()),'productCalls':0}
OUT.write_text(json.dumps(E,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'verdict':E['verdict'],'focal':69,'full':988,'casePass':E['installedAnalysis']['totalCasePass'],'auditQueries':4,'pgFixturesAbsent':10,'reportSha256':H(OUT.read_bytes())},indent=2))
