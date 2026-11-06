# QA014 AC5 — Evidência supply chain do root

**ROOT_AUDIT_EVIDENCE_ACCEPTED_SCOPED — 05/11/2026.** Primeira revisão independente
do raw root, sem findings novos. Aceita somente a parcela **SEC014-01/root** desta
consulta; não conclui AC5/QA-D, candidato, licenças, G5 ou publicação.
Frente registrada: `local-candidate-root-supply-review`; revisor não é o autor do
audit/inventário. Nenhum novo comando audit foi executado.

## Evidência e bindings conferidos

- Input: `docs/implementation/014-root-audit.md` e
  `docs/implementation/evidence/014-root-audit.json`, SHA-256
  **`651f1b4e80c55ffbd9c528afcce136a557c961b44bee1cc324832cc863592a9c`**.
- Argv capturado: `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node`
  `/Users/satanare/.nvm/versions/node/v26.13.0/lib/node_modules/npm/bin/npm-cli.js`
  `audit --json`; cwd `/Users/satanare/dev/rls-drizzle`. Witnesses das identities:
  **Node26.13.0/npm11.20.0**, ambos exit0; nenhuma execução nova para conferi-los.
- UTC **20:44:57.144323 →20:44:58.181153**, duração1.036830s; native0,
  timeout false, uma consulta, fetch retries0. Falha própria A1 do seletor público
  ocorreu antes da aquisição/TMP/npm, não foi retry de audit nem finding do produto.
- Stdout363 bytes, SHA `19f393d8f8f19fa15e44338f7b40a353f24cfa90fa5da3821108d01252f9cbbf`;
  stderr0 bytes. Bytes/hashes e igualdade entre JSON parseado e raw conferidos;
  parseError null, sem truncamento. JSONv2, `vulnerabilities:{}` e todas as
  severidades/total de vulnerabilities0. **Não é erro de consulta tratado como clean.**
- POST200/505ms do endpoint público `/-/npm/v1/security/advisories/bulk` é testemunho
  projetado do log próprio, identificado por tamanho/hash; não captura independente
  de rede. Log completo não é deliverable. Ambiente allowlist sem credenciais,
  proxies, NODE_OPTIONS/NODE_PATH/PG herdados; HOME/cache/TMP/configs owned vazios,
  registry explícito, omit vazio. `.npmrc` público pinado; sem token/dump secreto
  no raw retido. Nenhum segredo foi necessário para esta revisão.

| Binding antes = depois, também comparado aos bytes atuais | SHA-256 |
| --- | --- |
| `package.json` | `e86e731de67509cb4a6e9293e90fa73d6970618cc5d59a5a60750c95fcd4f3c1` |
| `packages/tenancy/package.json` | `879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a` |
| `package-lock.json` | `9d6fc2add05cb14ecfa91003de637ede54e39669e23a8b1571a34c80535d05a3` |
| `node_modules/.package-lock.json` | `2bde9310c5238d66ed46dd911bf64209fb775092cc97360b5c1e7da435db1e92` |

Grafo declarativo reconstituído em RAM dos manifests/lock, na ordem/serialização
documentada: **`ed28dc1c8d9c3fa951dd9083cbe42d95138353c1ec9e0d28a89a8a3b7d1436ea`**,
igual aos bindings before/after. Binding físico9810 entradas
`fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` aceito como
**witness capturado**, antes=depois; nenhum novo scan físico ou leitura por pacote.

Sínteses do inventário e triagem reutilizadas; JSONs de referência conferidos por
hash: baseline22 `fecb4c19…dd404f8`, delta104 **`d3d5ac86dfe4c3d6ee030a3ce845ddd0b9c8c553f499220e0acb186bbb54413f`**,
triagem legal `bb4405ff…0131c9`. Composição126 instaladas +37 opcionais off-host
=163 externas no lock, sem reinventariar textos/licenças. Metadata npm preservada
literalmente: **prod3/dev163/optional40/peer0/peerOptional0/total165**; categorias
não foram somadas nem tratadas como contagem física. Flags DEV não eliminam papéis
runtime dos peers no consumidor; grafo declarado não prova reachability.

## Parcelas aceitas e pendências

- **SEC root aceita:** consulta bem-sucedida sem advisories reportados **nesse
  snapshot, nessa resposta e nesse instante**. Sem advisory retornado para triagem
  individual; nenhuma severidade reduzida, false positive presumido ou risk waiver.
  Não significa ausência universal de vulnerabilidades, cobertura completa ou VEX.
- **Futuro instalado:** grafos distintos core/Nest/exemplo, mesmo tgz identificado,
  audit/relevância do candidato e G5 continuam pendentes. Este clean não é herdado
  por outro grafo/artefato e não resolve findings de código/gates. QA-D não realizado.
- **Licenças/publicação:** LIC014/LTR014 e gaps Drizzle RC.5/oxlint1.91.0/TypeScript7.0.2
  permanecem, incluindo texto/source não comprovados, lookup404 e `AND LicenseRef`
  não resolvido. Sem reabrir cada texto, baixar tarballs ou conceder legal PASS.
  Pins e `private:true`/`UNLICENSED` conservados; decisão humana de publicação intacta.

## Witnesses de cleanup, execuções e parada

Capturas registram wait do grupo próprio, listas vazias após wait e antes da
remoção, raw preservado antes do cleanup e remoção do TMP
`014-root-audit-5b33_okv` por **device16777233/inode109918805/uid501**, coincidindo
com a criação. Ausência confirmada na mesma execução às20:48:30.956074UTC;
remainingOwnedResources0, sem sinalização/remoção alheia. **Não reinspecionados
PIDs/PGIDs ou TMP antigos agora**; podem ter sido reutilizados.

Revisão: leituras das sínteses/novo raw; Python stdlib para hashes, JSON, tempos e
binding declarativo; este único MD e selo final. Motivo novo: primeira evidência
root, não repetição por formato/metadados. Sem falha de instrumentação nesta revisão,
autofix, subagente, novo audit/OS probe/rede/registry/install/pack/DB ou gates.
Sem DevWIP, outputs/receipts, código ou escrita de story/ledger/plano/status.
**Cleanup próprio0 por não alocação**: nenhum TMP/child de produto/pool/socket/DB/
container/network criado; sem inspeção de recursos alheios.

Grounded-docs dispensado: análise interna sem código/API externa nova; contexto
CLI11 já consultado na tarefa reutilizado, nenhuma consulta externa nesta frente.
**STOP: um MD, reutilizável por hash no QA-D; sem nova frente ou comando.**

Memória consultada: **sim, por reuso** de651f/inventário22+104/triagem legal e limites
dos QAs anteriores; sem chamada remota, página ou handoff novo.
