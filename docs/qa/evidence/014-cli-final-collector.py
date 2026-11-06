"""R05 single data item only; previous CF0f review reused, original fresh complete chain."""
import hashlib
import json
from pathlib import Path

ROOT = Path('/Users/satanare/dev/rls-drizzle')
focal_qa = ROOT / 'docs/qa/evidence/014-cli-readiness-oracles-validation.json'
assert hashlib.sha256(focal_qa.read_bytes()).hexdigest() == 'c2aee0c0577a2db6f9ee448df3dc5e79230316c6a8d64051af7f9e68a5107576'
FOCAL = json.loads(focal_qa.read_text())
reuse = ROOT / 'docs/qa/evidence/014-cli-readiness-collector.py'
assert hashlib.sha256(reuse.read_bytes()).hexdigest() == FOCAL['collector']['sha256']
loader = reuse.read_text()
exec(compile(loader[:loader.rindex('exec(compile(source,')], '<reuse014-cli-readiness-collector-builder>', 'exec'), globals())
source = source.replace('014-cli-readiness-oracles-validation.json','014-cli-final-validation.json')
source = source.replace("PREFIX = '014-cli-readiness-'", "PREFIX = '014-cli-final-'")
source = source.replace("'local-candidate-cli-readiness-oracles-validation'", "'local-candidate-cli-final-validation'")
source = source.replace("'98e5', 'cf0f'", "'98e5', 'cf0f', 'c2aee'")
source = source.replace("'CF0f three-source A/B/C delta only; original bin readiness plus exact checks and closed drift fixture; previous core/worker reviews reused, one fresh chain and same artifact/proof example'", "'One R05 positive-fixture inventory-v1 item only after focal finding; CF0f review and five new passing groups reused; fresh focal then never-reached full/consumer/example chain'")
start = source.index('reviewed_deltas = []')
end = source.index('# No second global physical-dependency hash scan.',start)
setup = '''unit = ROOT / 'packages/tenancy/tests/package-content.test.ts'; unit_bytes = unit.read_bytes()
assert H(unit_bytes) == 'c3f5abae9a86207ca46bd6ae0336daaa934bd19cd49532cf763590f096f93f59'
text = unit_bytes.decode(); i = text.index("test('T014-R05:"); j = text.index('// F014-T2 batch:',i)
section = text[i:j]
new = "checksExecuted: ['inventory-v1', 'catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants']"
old = "checksExecuted: ['catalog-roles', 'catalog-tables', 'catalog-policies', 'catalog-grants']"
assert section.count(new) == 1
previous = text[:i] + section.replace(new,old,1) + text[j:]
assert H(previous.encode()) == '0429fc5a2312d77ea352033454f93f8ab4b104f85975459f562a1c872ebe5b0b'
for row in FOCAL['deltaReview']['sources']:
    if row['path'] != str(unit.relative_to(ROOT)): assert H((ROOT/row['path']).read_bytes()) == row['afterSha256']
diff = ''.join(difflib.unified_diff(previous.splitlines(True),text.splitlines(True),fromfile='before/'+str(unit.relative_to(ROOT)),tofile='after/'+str(unit.relative_to(ROOT))))
E['deltaReview'] = {'prior':file_record(focal_qa,False),'scope':'Only inventory-v1 added to T014-R05 positive data; all asserts/negatives/scopes/native exits/redaction unchanged',
    'path':str(unit.relative_to(ROOT)),'beforeSha256':H(previous.encode()),'afterSha256':H(unit_bytes),'independentInverse':True,'diffUtf8':diff,'diffSha256':H(diff.encode()),
    'priorCF0fSources':FOCAL['deltaReview']['sources'],'priorCF0fReviewReused':True,'priorNewGroupsPassed':5,'acceptedScoped':True,'noPublicApiChange':True}
E['docs']['sameTaskReused'] += ['Node26 net/server/socket/signals','pg8.23.1 startup and pooling','pg-protocol1.16.1 pinned serializer source']
'''
source = source[:start]+setup+source[end:]
needle = "reviewed.update({row['path']: row['afterSha256'] for row in CLI['sourceManifest']})"
assert source.count(needle) == 1
source = source.replace(needle,needle+"\nreviewed[str(unit.relative_to(ROOT))] = H(unit_bytes)")
exec(compile(source,'<reuse014-one-item-final-acquisition>','exec'),globals())
