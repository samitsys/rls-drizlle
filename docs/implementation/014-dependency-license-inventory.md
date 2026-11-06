# 014 — Inventário inicial de dependências e licenças

Data: 2026-11-04. Papel: DevOps/auditor supply chain, despacho manual.
**Somente inventário da instalação atual; não é QA, aprovação jurídica, candidate014
ou conclusão do AC5.** A [story014](../stories/014-local-package-candidate.md) permanece
Draft; pré-requisitos, tarball, consumer e decisão QA-D continuam fora desta entrega.
Vínculo: AC5 e etapa11 do [plano](../planning/integrated-execution-waves.md).

## Escopo, fontes e preservação

- Lidos `AGENTS.md`, README, constitution, story014, plano, ADR0002/0004 e manifests.
  O `RTK.md` herdado não existe no path indicado; não foi presumido seu conteúdo.
- Inventariados somente `package.json`, `package-lock.json`,
  `packages/tenancy/package.json` e pacotes físicos em `node_modules/` **da raiz**.
  O hidden lock `node_modules/.package-lock.json` foi usado para reconciliação.
  Namespaces e eventuais `node_modules` aninhados são enumerados sem seguir links.
  O único link encontrado foi conferido por `readlink`/`realpath`, sem percorrer source.
- `website/`, dependências do framework `.aiox-core/`, fontes/outputs009 e CLI em
  escrita não foram escaneados. Nenhum manifest, lock, configuração, story ou README
  foi alterado. Não há Git no ambiente informado; nenhum comando Git foi executado.
- Fonte primária de versão/resolution/integrity/licença declarada: lock v3 local;
  comparação com manifests e arquivos instalados. Datas de observação UTC estão no
  [JSON](evidence/014-dependency-license-inventory.json). Datas de publicação e geração
  do lock são desconhecidas, não deduzidas de mtime nem consultadas no registry.
- Node efetivo **26.13.0**, npm CLI efetivo **11.20.0**, host `darwin/arm64`.
  TypeScript **7.0.2** é versão de manifest; o compilador não foi executado aqui.
  Usado Node absoluto, não o Node24 padrão do worker.

SHA-256 antes/depois, iguais na verificação final:

| Input | SHA-256 |
| --- | --- |
| `package.json` | `299852bdf276d870f8ce3027e1002c7dd3128bee016547f62eff58954dbddcae` |
| `package-lock.json` | `09e874d8ef0f6f618f78dac8ed7c49d66a626ca5590f60076dc466d11502b68a` |
| `packages/tenancy/package.json` | `65bd4d0e4388742fd83b945648d9e92940f4162cb59bfbd89affad05109ae33d` |
| `node_modules/.package-lock.json` | `f4dc38989594868c4c3bdecbb2ded888a2c7ca7c1f267b90dfae2a7cf9eda060` |

## Resultado quantitativo

| Categoria | Quantidade / interpretação |
| --- | --- |
| Entradas totais do lock | 62 = raiz + workspace + link + 59 externos |
| Pacotes externos instalados | 22, todos conciliados com lock e hidden lock |
| Externos diretos distintos | 6; 3 tooling raiz + 3 peers/dev do workspace |
| Transitivos externos instalados | 16; não confundir com somente runtime |
| Dependências opcionais instaladas | 3: binding oxlint arm64, compiler TypeScript arm64, `pg-cloudflare` |
| Entradas externas do lock ausentes | 37 opcionais: 18 oxlint + 19 TypeScript, todas fora do OS/CPU do host |
| Peers required | 4 arestas: 3 do workspace + `pg-pool → pg`; todos presentes |
| Peers optional presentes | 2: `drizzle-orm → pg` e `@types/pg` |
| Peers optional ausentes | 51 arestas: 48 Drizzle + 2 oxlint + 1 pg; não são as 37 entradas anteriores |
| Licenças declaradas instaladas | MIT 17, Apache-2.0 3, ISC 2; unknown no campo: 0 |
| Licenças declaradas no lock externo inteiro | MIT 35, Apache-2.0 22, ISC 2 |
| Arquivos nomeados de licença/notice | 21 em 18 pacotes; inclui 2 NOTICEs e 1 licença vendorizada |
| Licenças embutidas em README | 2 pacotes adicionais: `pg-types` e `pgpass` |
| Sem texto de licença identificado | 2: Drizzle e binding oxlint arm64; finding aberto |

Não houve pacote físico extra, required ausente, versão/nome/licença divergente,
divergência semântica de declarações ou de version/resolved/integrity no hidden lock.
O workspace não contém `node_modules` próprio nesta observação.
As contagens são instâncias npm por path, não número de componentes incorporados
a binários/notices. A presença física não prova uso runtime nem compatibilidade.

## Contratos diretos e grafo

| Owner / contrato | Pin | Natureza | Licença declarada |
| --- | --- | --- | --- |
| Raiz dev `@types/node` | 26.6.6 | tooling/types; também reutilizado por `@types/pg` | MIT |
| Raiz dev `oxlint` | 1.91.0 | lint tooling | MIT |
| Raiz dev `typescript` | 7.0.2 | compiler tooling | Apache-2.0 |
| Workspace peer required + dev `@types/pg` | 8.23.1 | contrato de tipos para consumer; não JS runtime | MIT |
| Workspace peer required + dev `drizzle-orm` | 1.0.0-rc.5 | integração runtime, prerelease autorizado | Apache-2.0 |
| Workspace peer required + dev `pg` | 8.23.1 | driver runtime | MIT |

O workspace não declara `dependencies` nem peers opcionais. Seus três peers são
required: Drizzle marcá-los optional no **próprio** manifest não torna os peers do
produto opcionais. Todos os 59 externos têm `dev:true` no lock desta instalação;
isso não apaga as obrigações do runtime do futuro consumer.

Closure declarada de `pg`: `pg`, `pg-cloudflare` (optional instalado),
`pg-connection-string`, `pg-pool`, `pg-protocol`, `pg-types`, `pgpass`, `pg-int8`,
`postgres-array`, `postgres-bytea`, `postgres-date`, `postgres-interval`, `split2`,
`xtend`. `pg-pool` exige o peer `pg >=8.0`, presente em 8.23.1.
`@types/pg` também alcança `@types/node`, `pg-protocol` e `pg-types`;
`@types/node → undici-types` completa a closure de tipos. Componentes compartilhados
não são contados duas vezes. Os outros dois transitivos tooling são os bindings
nativos arm64. Isso é análise de declarações, não prova de advisory reachability.

O JSON preserva cada pin efetivo, integrity original e `resolved` reconstruível por
template **conferido contra todas as 59 entradas**. Preserva os 22 hashes de
manifests instalados, 23 hashes de arquivos de evidência e as arestas de peers/PG.
`lockRows` usa colunas explícitas para evitar confundir ausência com versão válida.
As 37 plataformas ausentes têm só licença declarada no lock, não texto inspecionado.
Os 51 peers ausentes não têm versão resolvida, integrity ou licença local: não são
pacotes instalados nem aprovados. Em particular, ausência de `mysql2` não é PASS de
tipos nem motivo para instalá-lo; esta entrega não reexecuta G3/waivers.

O link `node_modules/@rls-drizzle/tenancy-internal → ../../packages/tenancy` é
workspace **interno**, não release ou provenance de registry. Raiz e workspace
permanecem `0.0.0`, `private:true`, `UNLICENSED`.

## Findings e pendências, sem waiver implícito

| ID / classificação | Evidência e encaminhamento |
| --- | --- |
| LIC014-01 — lacuna de evidência legal | `drizzle-orm@1.0.0-rc.5` declara Apache-2.0 e `@oxlint/binding-darwin-arm64@1.91.0` declara MIT; scan recursivo não identificou LICENSE/NOTICE/COPYING/etc. e seus READMEs não contêm licença. Não baixar texto alheio nem assumir que licença do parent resolve o payload. Triagem de proveniência/obrigações permanece aberta. |
| LIC014-02 — ambiguidade de termos no tooling | Os NOTICEs idênticos de TypeScript e seu binário incluem MIT, Unicode/W3C/WHATWG, BSD e expressões `BSD-3-Clause AND LicenseRef-scancode-google-patent-license-golang`. Mapeamento SPDX/alcance/obrigações não foi aprovado. A menção genérica a LGPL no preâmbulo não prova componente LGPL instalado. `vendor/vscode-jsonrpc/License.txt` traz MIT, hash próprio. |
| LIC014-03 — limite de evidência | Plataformas/peers ausentes precisam de delta se forem usados. Sem texto físico ou expressão compreendida, nunca registrar legal PASS. |
| REL014-01 — decisão humana de release | **README já informa nome/escopo/licença pendentes**. São decisões do pacote novo, distintas das licenças das dependências. Bloqueiam publicação, não eventual tgz experimental privado; nenhum tgz foi criado. Não copiar MIT da referência. |
| TECH014-01 — delta obrigatório | Nest, reflect-metadata e rxjs não estão instalados; versões reconfirmadas pelo coordenador no registry não são installed nem support claim. Instalação futura, tarball e consumer terão inventário/delta próprios. |
| SEC014-01 — advisories pendentes do candidato | Não repetir `npm audit` por inércia. Nenhuma consulta de rede nova, nem inferência de ausência de vulnerabilidades a partir de audit009A. Triagem de advisories/relevância/reachability do candidato continua pendente no AC5. |

Não há aprovação jurídica, escolha de licença, exceção de risco, atualização de
policy ou supported version matrix. Os identifiers simples MIT/ISC/Apache-2.0 nos
campos superiores não constituem parser genérico de SPDX nem resumem todos os
termos incorporados dos NOTICEs. Os índices de componentes do JSON não prometem
completude jurídica ou convertem componentes Go/vendorizados em pacotes npm extras.

## Execuções, reprodução e limites

Todas as leituras/hashes abaixo são locais, cwd raiz. Registro E0–E6 no JSON:

- E0, exit0: descoberta dos paths `node`/`npm` e disponibilidade do Node26 absoluto;
  o Node24 padrão não foi usado no inventário.

1. E1, exit0: Node26 inline com `fs/path/crypto`, baseline e scan recursivo dos
   arquivos de licença nomeados. Motivo novo: inventário inicial instalado.
2. E2, exit0: Node26 absoluto + npm CLI absoluto `--version`, stdout `11.20.0`.
3. E3, exit0: enumeração física independente/hidden lock/peers/opcionais, sem
   `npm ls` desnecessário. A comparação preliminar `JSON.stringify` assinalou quatro
   diferenças **order-or-value**, não findings semânticos confirmados.
4. E4, exit0, **falha própria de instrumentação**: comparação dos objetos por
   `util.isDeepStrictEqual` eliminou a ambiguidade de ordem de E3; zero diferenças
   semânticas. Conferiu template de resolution e as 37 ausências OS/CPU. Nenhuma
   dependência foi alterada para obter esse resultado.
5. E5: read/grep bem-sucedidos (sem processo/exit de shell), **finding**: verificação
   dos READMEs/NOTICEs distinguindo licença embutida de texto ausente/ambíguo.
6. E6, exit0 às `2026-11-04T22:24:59.229Z`: reprodução read-only abaixo,
   `INVENTORY_REPRODUCED_INPUTS_UNCHANGED`: 59 locked, 22 installed, 37 off-host,
   23 arquivos de evidência, hashes antes/depois iguais. Não é gate de código.

Reprodução: executar o JavaScript abaixo com
`/Users/satanare/.nvm/versions/node/v26.13.0/bin/node --input-type=module`
via stdin, na raiz. Usa somente módulos builtin; não importa código de dependências,
não escreve arquivos e não acessa configuração npm, rede, source ou outputs WIP.
Falha se a evidência ou instalação tiver mudado; nesse caso produzir delta, não
alterar dependências para casar com o snapshot.

```js
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const read = p => JSON.parse(fs.readFileSync(p));
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert.equal(process.version, 'v26.13.0');
const e = read('docs/implementation/evidence/014-dependency-license-inventory.json');
const before = e.inputs.map(x => [x.path, sha(x.path)]);
for (const x of e.inputs) {
  assert.equal(sha(x.path), x.beforeSha256, x.path);
  assert.equal(sha(x.path), x.afterSha256, x.path);
}
const lock = read('package-lock.json'), hidden = read('node_modules/.package-lock.json');
const physical = [], links = [], unexpected = [];
function pkg(p) {
  const s = fs.lstatSync(p);
  if (s.isSymbolicLink()) {
    links.push([p, fs.readlinkSync(p), path.relative(process.cwd(), fs.realpathSync(p))]);
    return;
  }
  if (!s.isDirectory() || !fs.existsSync(p + '/package.json')) { unexpected.push(p); return; }
  physical.push(p);
  if (fs.existsSync(p + '/node_modules')) modules(p + '/node_modules');
}
function modules(d) {
  for (const s of fs.readdirSync(d, {withFileTypes:true})) {
    if (s.name.startsWith('.')) continue;
    const p = path.posix.join(d, s.name);
    if (s.name.startsWith('@') && s.isDirectory()) {
      for (const n of fs.readdirSync(p)) pkg(path.posix.join(p, n));
    } else pkg(p);
  }
}
modules('node_modules');
assert.deepEqual(unexpected, []);
assert.deepEqual(links, [[e.internal.link.path, e.internal.link.target, e.internal.link.realRelative]]);
assert.deepEqual(physical.sort(), e.installedRows.map(x => 'node_modules/' + x[0]).sort());
const external = Object.entries(lock.packages).filter(([p,v]) => p.startsWith('node_modules/') && !v.link);
assert.equal(external.length, 59);
assert.equal(Object.keys(lock.packages).length, 62);
assert.deepEqual(external.map(([p]) => p).sort(), e.lockRows.map(x => 'node_modules/' + x[0]).sort());
assert.deepEqual(Object.entries(hidden.packages).filter(([p,v]) => p.startsWith('node_modules/') && !v.link).map(([p]) => p).sort(), physical);
let offHost = 0;
for (const [n,v,i,l,o,present] of e.lockRows) {
  const p = 'node_modules/' + n, item = lock.packages[p];
  assert.deepEqual([item.version,item.integrity,item.license,item.optional === true,physical.includes(p)], [v,i,l,o,present], p);
  assert.equal(item.dev, true);
  assert.equal(item.resolved, `https://registry.npmjs.org/${n}/-/${n.split('/').at(-1)}-${v}.tgz`);
  if (!present) {
    assert.equal(item.optional, true);
    assert.ok((item.os && !item.os.includes(process.platform)) || (item.cpu && !item.cpu.includes(process.arch)));
    offHost++; continue;
  }
  const m = read(p + '/package.json'), h = hidden.packages[p];
  assert.deepEqual([m.name,m.version,m.license], [n,v,l]);
  for (const k of ['version','resolved','integrity']) assert.equal(h[k], item[k]);
  for (const k of ['dependencies','optionalDependencies','peerDependencies','peerDependenciesMeta']) assert.deepEqual(m[k] ?? {}, item[k] ?? {});
}
assert.equal(offHost, 37);
const namedPattern = /^(licen[cs]e|copying|copyright|notice|third[-_ ]?party(?:notices|licenses)?)(?:[._ -]|$)/i;
function namedFiles(d, out = []) {
  for (const n of fs.readdirSync(d, {withFileTypes:true})) {
    if (n.isSymbolicLink() || ['node_modules','.git'].includes(n.name)) continue;
    const p = path.posix.join(d,n.name);
    if (n.isDirectory()) namedFiles(p,out);
    else if (n.isFile() && namedPattern.test(n.name)) out.push(p);
  }
  return out;
}
const required = [], optionalPresent = {}, optionalAbsent = {};
for (const [n,hash,files,readmes] of e.installedRows) {
  const p = 'node_modules/' + n, m = read(p + '/package.json');
  assert.equal(sha(p + '/package.json'), hash);
  assert.deepEqual(namedFiles(p).sort(), files.map(f => p + '/' + f).sort());
  assert.deepEqual(m.dependencies ?? {}, e.dependencyEdges[n] ?? {});
  const opts = Object.entries(m.optionalDependencies ?? {});
  for (const [name,range] of opts) {
    assert.equal(lock.packages['node_modules/' + name].optional, true);
    if (physical.includes('node_modules/' + name)) assert.equal(e.installedOptionalDependencies[n]?.[name], range);
  }
  for (const r of readmes) assert.ok(/license/i.test(fs.readFileSync(p + '/' + r, 'utf8')));
}
for (const p of ['packages/tenancy',...physical]) {
  const m = read(p + '/package.json');
  for (const [name,range] of Object.entries(m.peerDependencies ?? {})) {
    const exists = physical.includes('node_modules/' + name);
    if (m.peerDependenciesMeta?.[name]?.optional === true) {
      const target = exists ? optionalPresent : optionalAbsent;
      (target[m.name] ??= {})[name] = exists ? {range,version:read('node_modules/' + name + '/package.json').version} : range;
      if (!exists) assert.equal(lock.packages['node_modules/' + name], undefined);
    } else {
      assert.ok(exists);
      required.push([m.name,name,range,read('node_modules/' + name + '/package.json').version]);
    }
  }
}
assert.deepEqual(required.sort(), e.requiredPeerRows.toSorted());
assert.deepEqual(optionalPresent, e.optionalPeersInstalled);
assert.deepEqual(optionalAbsent, e.optionalPeersAbsent);
for (const [p,hash,bytes] of e.licenseFileRows) {
  assert.equal(sha(p), hash, p); assert.equal(fs.statSync(p).size, bytes, p);
}
for (const [p,key] of [['package.json','root'],['packages/tenancy/package.json','workspace']]) {
  const m = read(p);
  for (const k of ['name','version','private','license']) assert.equal(m[k], e.internal[key][k]);
}
assert.equal(fs.existsSync('packages/tenancy/node_modules'), false);
for (const p of ['node_modules/@nestjs','node_modules/reflect-metadata','node_modules/rxjs']) assert.equal(fs.existsSync(p), false);
assert.deepEqual(e.inputs.map(x => [x.path, sha(x.path)]), before);
console.log(JSON.stringify({result:'INVENTORY_REPRODUCED_INPUTS_UNCHANGED',observedAt:new Date().toISOString(),node:process.version,externalLocked:59,installedExternal:physical.length,offHostOptional:offHost,licenseEvidenceFiles:e.licenseFileRows.length,inputs:before}));
```

## Entrega e parada

Criados somente este relatório e seu JSON. Sem install/ci/audit/fix, testes,
lint/typecheck/build, pack, QA, alteração de status, push/publish/PR/tag, spawn ou
mudança de policy. Não foram criados temporários, serviços, subprocessos duradouros,
sockets, containers, redes ou bancos; nada próprio para remover. Os dois documentos
são os únicos outputs retidos. Alterações concorrentes de outros owners não foram
lidas como implementação aprovada nem revertidas.

Referência documental anterior de gates, **não reexecutada nem integrada**: o plano
registra `008-gates.json` SHA-256
`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`, input manifest
`f118c026bc96df6d4124f8eda1ad8a35777214b3cb444cd8cd9e0f22b6adfa89`.
Não consultar outputs009 em escrita nem declarar gate global atual com essa referência.

Memória consultada: **sim**, briefing/handoff-list/query explícitos de
`Nortrez/rls-drizzle` e resumo do coordenador. Reaproveitados instalação/pins009A,
lock conhecido, ausência de Nest e limites do despacho; sem consumir handoffs alheios,
redescobrir a instalação, escrever página durável/global ou criar handoff de sessão
do coordenador. Parada após inventário inicial, pendências preservadas.
