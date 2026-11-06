# QA independente — Story 008

**Verdict: PASS documental (DOCS ONLY).** AC1–5 atendidos, sem findings acionáveis.
Transição: **InReview → Done**. Revisor: **@qa Quinn**, execução distinta do autor da
story e da atualização documental. Data: **04/11/2026 UTC**.

Este PASS não aprova tecnicamente G3, a RC integrada, suporte, release ou RLS.
O usuário já autorizou aceitar os três erros; não se exige autorização substituta.
Somente esse impedimento ao avanço integrado foi removido. Demais verificações G3
seguem **PENDING e obrigatórias**; **G4/G5 sem waiver**.

## Rastreabilidade e decisão

| AC | Verificação independente | Resultado |
| --- | --- | --- |
| 1 | ADR 0005 registra fala humana, data, pin exato e três tuplas; confronto com diagnóstico, stdout e declaração instalada de 006. | Atendido |
| 2 | AGENTS/README/compatibilidade/arquitetura e duas pontes liberam avanço apesar dos três, sem G3 integral PASS, suporte ou isolamento; demais verificações obrigatórias. | Atendido |
| 3 | FAIL/exit 1 preservado; próximo type gate deve separar aceitos, demais erros e exit nativo. strict=true/skipLibCheck=false e invariantes intactos. | Atendido |
| 4 | Diff mínimo conferido; ADR 0004 idêntico ao anterior retirando só a nota; corpos históricos dos planos byte a byte iguais; 445 arquivos protegidos íntegros. | Atendido |
| 5 | 85 links/1 anchor, fences/whitespace, hashes/proveniência, cópia física/tooling/env e logs dos quatro gates auditados; 32 inputs pertinentes coincidem com checkout atual. | Atendido |

## Fronteira dos diagnósticos

Pin conferido nos snapshots de versões e no manifest instalado:
**`drizzle-orm@1.0.0-rc.5`**. Paths relativos a `node_modules/drizzle-orm/`:

| Path:linha:coluna | Código | Mensagem literal |
| --- | --- | --- |
| `singlestore/driver.d.ts:8:47` | TS2307 | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts:9:60` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts:9:79` | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

Nos cinco comandos `original-root`, `original-minimal`, `original-driver`,
`adapted-v2-native` e `adapted-v2-candidate`, comparei **todos** os diagnósticos
extraídos da saída bruta com as tuplas JSON: três upstream/zero locais, **exit 1**.
Conferi também os showConfig e os hashes/linhas/colunas dos imports nas declarações.
Foram validados **640 conteúdos com SHA256** nas categorias de snapshots de 006
que preservam conteúdo, incluindo fontes, documentos, manifests e declarações;
nenhum desses scripts foi executado.

O waiver não se estende a TS2307 em outro path/posição/mensagem, outro diagnóstico,
outra versão ou aos 70 erros da **0.45.4**. Originais incompatíveis continuam com
11/19 locais; import inexistente possui TS2307 local; negativos adaptados preservam
6/1/9 rejeições locais. Nada disso virou erro aceito. Não há autorização para
mysql2/outro driver, patch, shim, supressão, `any`/casts que apaguem inferência,
downgrade, relaxamento do compiler ou versão/range/dist-tag flutuante.

Inserção explícita de `tenant_id`, autorização, transação/client único, setter
parametrizado LOCAL, roles sem superuser/BYPASSRLS, policies e testes PostgreSQL
permanecem exigidos. Não foram dispensados nem implementados nesta story.

## Preservação e consistência

- Baseline 008: **454 arquivos**, dos quais **445 protegidos** conferem com o checkout.
  Os oito paths documentais editáveis e a story 007 concorrente são separados.
- Os sete documentos compartilhados conferem com os hashes finais do executor;
  diff reconstruído e seu SHA256 conferidos. ADRs 0002/0003, source/testes,
  manifests/locks/configs e artefatos 006/007 da baseline não foram reescritos.
- As pontes iniciais distinguem política atual de baseline histórica. Retirada só
  a nota nova, ADR 0004 recupera exatamente seu hash anterior. Regras de inserção,
  transação e role RLS seguem no corpo preservado da arquitetura.
- A conclusão/lifecycle/review da 007 são trabalho externo concorrente registrado,
  não falha de preservação da 008. Não editei nem reclassifiquei 006/007.
- Os **85 links locais, incluindo um anchor**, correspondem à lista integral do
  verificador preservado e resolvem localmente; nove documentos sem fences abertas
  nem trailing whitespace. Não houve acesso HTTP.

## Gates raiz: atribuição auditada, não RC integrada

Reutilizei somente a execução nova do executor após conferir os registros completos,
logs brutos, hashes e todos os inputs pertinentes atuais. **Não alego nova execução
dos gates por QA.** A instrumentação própria executou apenas verificações read-only.

- **453 inputs** da cópia física conferem integralmente com o manifest registrado;
  os quatro manifests before/after source/copy coincidem. **694 entries** de tooling
  conferem com source/copy atuais e manifests históricos. Arquivos regulares têm
  inodes distintos entre origem/cópia; diretórios-base não são symlinks.
- Os três symlinks relativos (`.bin/oxlint`, `.bin/tsc`, workspace) resolvem dentro
  da cópia. Nenhuma resolução de workspace aponta para o checkout compartilhado.
- **32 inputs pertinentes** conferem entre checkout atual, cópia e registro. A lista
  cobre manifests/lock/configs, todos os source/testes/scripts do pacote e os
  documentos/corpus/evidências lidos pelos testes. As divergências posteriores da
  cópia são somente registros das stories 007/008, não inputs desses gates.
- Runtime observado: Node **v26.13.0** absoluto, darwin/arm64; npm **11.20.0** e
  TypeScript **7.0.2**. Env explícito, HOME/TMPDIR/cache/configs isolados; user/global
  configs distintos e vazios; configuração efetiva engine-strict=true e
  ignore-scripts=false. Extra `__CF_USER_TEXT_ENCODING` preservado, sem atribuir
  origem/impacto. Três showConfig confirmam strict=true/skipLibCheck=false.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: **exit 0**, saídas
  e argv/cwd/UTC conferidos. Scripts reais forwarding/workspace, pretest/cleanup,
  compilação, descoberta e runner foram inspecionados. **179 tests/179 pass/zero
  fail, skip, cancelled e todo** no stdout preservado.

São gates do **core independente**, incluindo testes do harness/corpus privado,
não execução PostgreSQL real, SQL/Nest/HTTP/RLS ou consumer integrado RC.
Nenhum teste SQL/consumer adicional é requisito de conclusão desta story DOCS ONLY.

## Evidências, digests e limites

Auditoria própria: `python3 /private/var/folders/s7/vv74r1ld3nx9fxbtrr9kc08c0000gn/T/opencode/008-qa-independent-audit.py`,
cwd `/Users/satanare/dev/rls-drizzle`, **19:07:43.122778–19:07:44.350459 UTC**, exit 0,
stderr vazio. Contagens/resultados/digests em
[008-waiver-verification.json](evidence/008-waiver-verification.json).
Duas tentativas preparatórias próprias falharam por ordem de agregação do diff;
somente a instrumentação temporária foi corrigida, sem editar evidências.

| Artefato/manifest | SHA256 |
| --- | --- |
| Story recebida InReview | `155528a4d0000f8358591127c6702cbfdeee93c418314e030dcf454c054d5c23` |
| ADR 0005 | `0c84c95bbf86736a2b94fe19fb404586dae5dfb13c35dd457c44e9e4c3dfea62` |
| Evidência documental executor | `23c2aa7178ad7b5853035332a7327ad3b3cca1529a15464bb6475899f93e42c0` |
| Evidência gates executor | `499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3` |
| 32 inputs pertinentes | `3f4fc463f146bf55f560e755e13f4aca22eeb102dea21e4f8850e3e9a294f4af` |
| 453 inputs copiados | `f118c026bc96df6d4124f8eda1ad8a35777214b3cb444cd8cd9e0f22b6adfa89` |
| Tooling 694 entries | `148da6d4c130bc1a91a86b82fcb42ed04908c89f9bc5bd2d8126f0f189316a96` |

SHA256 dos **bytes finais da story**, após todas as edições de QA, fica em
`reviewed_revision` do [gate](gates/008-g3-types-waiver.yml), sem autorreferência.
Hashes acima e da evidência própria identificam snapshots no instante declarado.
Logs/manifests completos do executor permanecem no TMP documentado na story;
auditorias futuras dependem de preservá-lo ou repetir gates isolados.

CodeRabbit não executado: Git ausente e integração/configuração de review não
disponível; não equivale a análise limpa. `/Users/satanare/RTK.md` ausente.
Sem rede, install/ci, DB/Docker, remotos, consumer, mudanças de source/configs,
execução/limpeza dos outputs compartilhados ou criação de agentes.
Memória remota não consultada, respeitando o recorte offline solicitado.

**Findings: nenhum.** PASS refere-se exclusivamente à fidelidade e conclusão
documental da 008. O waiver técnico permanece **parcial**, não G3 PASS.
