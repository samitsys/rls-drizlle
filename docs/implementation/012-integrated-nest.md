# 012 — integração Nest aplicada, instalação e freeze autoral

**AUTHOR_FREEZE_READY_FOR_QA.** Oito fontes FINAL aplicadas byte a byte; uma
instalação normal concluída. **Zero gates de autoria.** Não é QA, conclusão dos
ACs, suporte Nest comprovado, G5, pacote consumidor ou autorização de publicação.
Story/ledger/plano não foram escritos; o coordenador mantém esse ownership.

## Inputs e preservação

- Story observada **InProgress**, frente `nest-integrated-apply-install` já despachada.
- Fontes: `evidence/012-pg-owned-staged-migration.json`, SHA-256
  `2fe5732e8f5acc26999ea5a5129680e82fdd2eebbd447c122098e404dd904a1a`.
- Manifesto dos oito candidates, **igual antes/depois do apply**:
  `b8477d67a87be11bea4d8015c143afedf24e7de983011ebb9e8952a24c09c058`.
- Review estático independente: `docs/qa/evidence/012-014-pg-owned-staged-review.json`,
  `55b75c78881ed6e055154fce1f50230c65462684dd39c98c396a7441791de8e6`.
- Produção/testes011 **atuais**, quatorze fontes:
  `0f400f31c62bd480c398a37a96b1ab9143f7b52385c5b52c7a315c563f428299`.
  Conferidos contra QA-B FINAL
  `docs/qa/evidence/011-pg-owned-availability-signals-validation.json`,
  `69888c85156c61616414c835a1fc43bbb2994c59b948a8cddd19cae16cfd72a4`.
  **Não** usados os seis snapshots antigos011 embutidos no staged012.

Os oito targets estavam ausentes, inclusive symlinks; ancestrais existentes eram
diretórios reais. Baselines dos três manifests/lock conferidos antes de escrever.
Os oito arquivos foram criados com `functions.patch`; bytes/hashes conferidos
contra `sourceUtf8`. Os65 arquivos originais protegidos permaneceram intactos:
core/root/barrels, fontes011, CLI013, scripts009, helpers010 e configs rigorosos.
Nenhum README/architecture/security/compatibility/website/consumidor externo foi alterado.

## Dependências e menor delta de manifesto

Registry consultado entre **2026-11-05T16:32:15Z e16:32:20Z**. Os endpoints
`latest` de common/core/platform-express retornaram **12.3.3**, sem prerelease ou
versão superveniente. Metadata original, UTC, engines, peers, dist/tarball/SRI e
headers estão no JSON. `@nestjs/core` declara Node `>=20`; common/platform-express
não declaram engines nessa metadata. Isso não é uma matriz de suporte integrada.

| Dependência instalada | Versão exata | Uso neste incremento |
| --- | --- | --- |
| `@nestjs/common`, `@nestjs/core` | `12.3.3` | Peers opcionais + DEV |
| `reflect-metadata` | `0.2.2` | Peer opcional + DEV |
| `rxjs` | `7.8.2` | Peer opcional + DEV |
| `@nestjs/platform-express` | `12.3.3` | DEV de testes HTTP, não peer obrigatório |
| `@types/express` | `5.0.6` | DEV de testes HTTP |
| `typescript` / `@types/node` | `7.0.2` / `26.6.6` | Tooling existente, intacto |
| `drizzle-orm` | `1.0.0-rc.5` | Pin prerelease existente, intacto |
| `pg` / `@types/pg` | `8.23.1` | Pins existentes, intactos |

`packages/tenancy/package.json` recebe somente `/nest`, quatro peers opcionais
com `peerDependenciesMeta.optional:true` e seis DEV exatas. Root/core/tooling não
ganham imports Nest; imports Nest ficam no subpath e nas fixtures. A raiz
`package.json` permanece **byte-idêntica**. Exports `.`/`./drizzle`, scripts,
nome, versão, `private`, `UNLICENSED`, engines e `files` foram preservados.
Não há register/forFeature/isGlobal/useClass/useExisting ou nova API nesta aplicação.

Entrypoint novo:

```json
"./nest": {
  "types": "./dist/nest/index.d.ts",
  "import": "./dist/nest/index.js"
}
```

## Única instalação real

Node absoluto `/workspace/operator/.nvm/versions/node/v26.13.0/bin/node` retornou
`v26.13.0`; npm do mesmo PATH retornou `11.20.0`. HOME/cache/TMP e user/global
npm configs eram próprios, novos e vazios. Ambiente por allowlist, sem tokens,
`.env`, PG*/DATABASE_URL/NODE_OPTIONS/preload herdados; `.npmrc` original preservado.

```text
cwd: /workspace/operator/dev/rls-drizzle
argv: /workspace/operator/.nvm/versions/node/v26.13.0/bin/npm install --engine-strict --foreground-scripts --no-audit --no-fund
UTC: 2026-11-05T16:41:48.978454Z → 2026-11-05T16:41:53.930843Z
PID/PGID: 23302/23302
exit: 0
stdout: added 104 packages in 4s
stderr: vazio
```

Scripts normais habilitados; sem force/ignore-scripts/override/patch/shim,
drivers ou adapters adicionais. `--no-audit` evita ampliar o recorte da instalação;
nenhum audit replay/audit fix foi executado. Não houve segundo install/npm ci.
104 entradas novas no lock; **zero removidas e zero entradas de pacotes anteriores
alteradas**. Só metadata do workspace `packages/tenancy` mudou entre entradas
preexistentes. Transitivos completos estão no lock e no delta arquivado. SRI/URLs
das onze dependências necessárias coincidem entre registry e lock; manifests
físicos instalados também foram lidos. Metadata de signatures/provenance é fonte
retida, não verificação criptográfica independente de provenance.

## Freeze para admissão independente

| Item | SHA-256 |
| --- | --- |
| `package.json` após, igual baseline | `299852bdf276d870f8ce3027e1002c7dd3128bee016547f62eff58954dbddcae` |
| `packages/tenancy/package.json` após | `19dd78ba6dc55467f859e63bcf6ffc26180bb9ce909ee06de6f5ee54028cc354` |
| `package-lock.json` após | `bfe591e19cae0e16917cb7f1c8b369b1ef5d56e5e8e3f7db3f859790666774cf` |
| Inputs src/tests/scripts/configs/manifests/lock,74 paths | `e8636d5e2b728138f93b1433aea46cb2dc302c7a22bb3d3aa4eb37459bb47c2a` |
| Dependências físicas,9810 entradas | `fccf2a3cd0604d036efb135a54104f79040d3118a001465dea2d42a3ecbf4ab3` |
| **Freeze combinado** | **`6965b40721caaac5e112c661023932277fe42e882d66844814c6868c255471ed`** |

Receitas: SHA-256 de JSON UTF-8 compacto, `ensure_ascii=False`, separadores
vírgula/dois-pontos e sem newline. Inputs são pares `[path,sha256(bytes)]`, ordenados,
de todos os arquivos em `packages/tenancy/{src,tests,scripts}`, configs do pacote,
manifests/lock, `tsconfig.base.json`, `.npmrc` e `.nvmrc`. Inventário físico usa
`os.walk(...,followlinks=False)` em node_modules raiz/workspace: arquivo
`[path,"file",bytes,sha256]`, symlink `[path,"symlink",readlink]`, sort final.
Freeze combinado hasheia o objeto com chaves, nessa ordem,
`sourceInputSha256` e `physicalDependencySha256`. Listas integrais e fonte do
coletor estão no JSON. Reports e outputs gerados não integram esse digest.

Os21 negativos012 conservam bytes, IDs e ordem:
`nest-not-root`, `metadata`, `inject-arity`, `callback`, `return`, `null`,
`missing-inject`, `useClass`, `useExisting`, `useClass-undefined`,
`unknown-selector`, `setting-required`, `relation`, `column`, `value`, `no-access`,
`principal-only`, `generic-result`, `native-callback`, `no-pool`, `no-bypass`.
Os16 oracles009 também estão byte-preservados. Essas são verificações de bytes,
**não execução de negativos nem prova de inferência/ausência de TS2578**.

Outputs preexistentes `dist/` e `.test-dist/` permaneceram byte-idênticos e não
foram importados. **Nenhum receipt novo foi criado.** Outputs/receipts antigos
não são admissão para este grafo; QA deve emitir/verificar pelo pipeline009 intacto.

## ACs e limites

| AC | Estado nesta autoria |
| --- | --- |
| 1 | `AUTHOR_FREEZE_READY_FOR_QA`: instalação/entrypoint/optional peers aplicados; build e consumo externo `NOT_RUN`. |
| 2–3 | `NOT_RUN`: produção e testes DI revisados aplicados, sem execução; desenho existente preservado. |
| 4–5 | `NOT_RUN`: fonte HTTP/PG com26 casos, erros/concorrência/abort/close aplicada; não26 resultados. |
| 6 | `NOT_RUN`: freeze/raw completos para QA; tipos/emissão/runtime e QA-C pendentes. |

G3 mantém somente a exceção exata7/native1; **nunca TSC PASS**. G4 da011 foi
reutilizado por hash, sem rerun501/SQL21/handoff2/native10/signals4. G4/G5 sem
waiver; DI29/probe28/feedback1497e814 antigos não são PASS da API pg-owned nova.
Sem autoaprovação, transição de status, commit/push/PR/publicação ou pack/consumer014.

## Execuções, falhas próprias e cleanup

| Execução | Motivo / resultado |
| --- | --- |
| Leituras/estado Git e inspeção de schemas/hashes | Reconciliar despacho, ACs, inputs FINAL e baselines; não reinvestigar referência/arquitetura. |
| Snapshot baseline + Node/npm identity | Conferir ausência/symlinks e proteger arquivos; identities exit0. |
| Registry,14 GETs | Reconferir latest estável3 e metadata dos11 pins; somente leitura. |
| Patches + conferência de bytes | Aplicar8 exatos e delta mínimo de manifesto; fontes/originais conferidos. |
| Install, uma vez | Dependências faltantes na primeira integração real; exit0, aguardado, grupo próprio ausente. |
| Leitores pós-install | Conferir current011, lock delta, negativos e versões; nenhuma execução de produto. |
| Selagem inicial | Exit1: `ValueError`, formatador tratou path de log npm owned fora do checkout como relativo ao root. **Falha própria**, não finding. |
| Correção do coletor + selagem | Somente formatação de path/metadata; exit0, mesmos logs originais, sem repetir install ou gates. |
| Readback dos records | Conferência documental/hash e ausência do TMP; não novo gate. |

Lookup inicial da evidência011 tentou diretório sem `evidence/`; corrigido por glob
e hash, sem executar produto. `/workspace/operator/RTK.md` e arquivos
devLoadAlwaysFiles/fallback de standards/stack/source-tree estão ausentes;
limitação registrada, não requisito inventado. Sem retrabalho de prompt.

Antes do cleanup, raw install/stdout/stderr/debug logs, fontes UTF-8, registry,
manifests/locks before/after completos e inventários foram retidos no JSON.
O grupo npm23302 estava vazio depois de `wait` e novamente na selagem.
Somente `012-integrated-nest-esr18ica` foi removido por ownership exato, com
**ausência confirmada na mesma execução**. Nenhum Pool/app/socket/DB/Docker de
produto foi alocado. Node_modules raiz permanece instalado para QA. Não houve
sinalização de processo/grupo compartilhado nem resíduos owned.

## Próximo passo

QA independente deve conferir este freeze, executar **uma rodada** dos gates
lint/typecheck/test e a admissão/emissão009 inalterada, então DI e HTTP/PostgreSQL
reais com oracles/cleanup próprios. Novos diagnósticos ou rejeição do pipeline são
blocker concreto, nunca motivo para relaxar flags/editar scripts. QA-C012+013 e
G5 continuam independentes;014 aguarda012 Done e despacho próprio.

Evidência autocontida: [`evidence/012-integrated-nest.json`](evidence/012-integrated-nest.json),
SHA-256 `fe97d4fcd5941af5c252d7adccb409e6e6d6c8f18b2a0144d99f445128fcba5e`.

**Memória consultada: sim** — briefing/handoff list/query read-only e contexto do
coordenador, FINAL01169888, staged0122fe573/review55b75, desenho DI e closure1497
reutilizados; nenhum handoff de sessão ativa foi consumido nem memória rotineira escrita.
