# QA014 — bin validado; G5 instalado bloqueado por10 diagnósticos

**BLOCKED_INSTALLED_G5_TEN_DIAGNOSTICS.** F014-PACK-02 resolvido no escopo:
focal **2/2**, full **571/571**, build44/bin0755 e novo tarball admitido pelo
inspector real. **G5 nest-esm native1:7 tuplas Drizzle conhecidas +3 TS7016 novos.**
G5 sem waiver; nest-esm/CLI sem emissão/runtime. Não há candidato aprovado.

## Delta74a6 revisado

- [FINAL74a6](../implementation/014-bin-mode-fix.json) conferido; inversão dos edits
  recompõe exatamente compile-checker bdd3556f, wrapper dc36f4c8 e tooling3b41f22a.
  Novos hashes c7de69b4/f4967203/7fa32f42; freeze79, demais hashes preservados.
- Finalizer somente no BUILD staging próprio0700: após admissão/inventário completo,
  antes de receipt/promotion. Manifest/hash/bin/exports fechados; FD O_NOFOLLOW,
  nlink1, bounds/uid/mode e identidades rechecados. Somente0644→0755;0755 sem chmod.
  Bytes, shebang, demais modos/outputs e rollback originais preservados.
- Authority exige0755 **observado**, sem chmod. Helpers privados dos scripts, não
  API do pacote. Contraprovas reais exercitaram links/modos/paths/manifest/inventário,
  stage substituído, sentinels e rollback. ENV/maps/10 grupos/contratos/SQL/Nest não reabertos.

## Execuções únicas — exits reais, tempos externos em segundos

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,114 |26.13.0 |
| npm absoluto `--version` | 0 | 0,312 |11.20.0 |
| MJS original `^(bin finalization:|pack authority:)` | 0 | 11,345 |2/2 novos grupos reais |
| `npm run lint` | 0 | 0,303 | Zero warnings/errors |
| `npm run typecheck` | **1** | 1,910 | Exatas7, zero inesperadas |
| `npm test`, pretest original fresco | 0 | 39,081 |571/571; runtime31,806s |
| `npm run build` original009 | 0 | 5,775 |44 outputs; finalizer real |
| `verifyReceipt` build original | 0 | 0,358 | Receipt/token frescos |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 33,647 | Instalações reais; G5 bloqueado |

Focal MJS independente sob supervisor/cancelamento originais;2 pass,0 skipped,
outros nomes filtrados. Não é full, nem571+2 testes globais. Full sem skips/cancelamentos.
Fullgraph/strict/EOPT/skipLibCheck:false e16 negativos009 preservados; checker/full
native1, emitter2. **Não TSC PASS nem G3 integral PASS.**23 negativos consumidor
intactos, NOT_RUN no scope bloqueado. Nenhum receipt stale/manual ou chmod QA.

## Artefato e instalação reais

22 JS +22 d.ts, zero mapas/referências penduradas; oito targets exports/types e
todos os bytes ligados ao receipt fresco. Bin0755/shebang real, demais outputs
sem execute bits. TAR45 arquivos confirma0755 e os mesmos hashes; identity/authority
independentes admitidas pelo inspector inalterado. Tgz33054 bytes:

- SHA-256: `124a6b53057ac744340feb78ace70c255c880fdf8475142ca947ba4ad48e9205`
- SHA-512: `eeec637ad362281c8103b4e329ed0749ed1db099119a6690421b5d4f29b26714245cc0a8c16d27de938e99a1a7231d6f6ebcd4e2962c0224d0dd6cf36ac2c419`
- SRI: `sha512-7uxjetNiKByBA7TjKe0HSe0dsJkRmmaQQhtdTymyZxQkXMCowW0n3pOOmaGnIx1vbrzU4pYsAiTQ3WzzasLEGQ==`

| Scope instalado | install/ci | TYPES | BUILD/runtime |
| --- | --- | --- | --- |
| core-only |0/0|0, zero diagnósticos| build0, root-smoke0;2 casos PASS observados |
| nest-esm |0/0|**1,10 diagnósticos completos**| build/23 negativos/runtime NOT_RUN |
| cli | compartilha nest-esm | mesmo comando11 | NOT_RUN; não segunda compilação |

## F014-G5-01 HIGH — não aplicar waiver da biblioteca ao consumidor

TYPES ordinal11/PID63997:7 diagnósticos Drizzle conferem exatamente code/location/
message-hash da projeção G3 (3 TS2307 +4 TS2420), mas **não têm waiver em G5**.
Outros3 são TS7016 em `dependency/@nestjs/platform-express/`:

- `adapters/express-adapter.d.ts:2:21`;
- `interfaces/nest-express-application.interface.d.ts:2:30`;
- `interfaces/nest-express-body-parser.interface.d.ts:1:30`.

Lock instalado preservado contém express5.3.0 e nenhum `@types/express`; fixture
`fixtures/consumers/nest-esm/package.json` também não o declara. Esse gap é separado
dos7 upstream; não são20 diagnósticos por repetir a projeção no lane CLI.
Resolver G5 exige tratar a fixture e a incompatibilidade upstream sem supressão,
mudança automática de pin ou ampliação de waiver. Nenhum runtime do scope bloqueado.

**Limites:** raw original inclui reports/tuplas/message hashes, locks/grafos e
command-drain; runner não retém preimages do stdout/stderr TYPES. Não inventamos
texto nativo completo. Entry também emitiu `R014_ENTRY_REJECTED` após trabalho/result
persistido; wrapper-final FAILED/PROCESS_FAILED. Frame não exposto; não investigado
após a barreira G5. Core-only observado não aprova entry/relatório/pacote integral.

## Cleanup e proveniência

-11 grupos collector/focal/full ausentes; supervisor confirma entry63094 vazio,
  sem timeout/escalation.12 commands fechados com drain. TMP/HOME/cache/configs,
  transient/control/marker/lease/staging ausentes na mesma execução; fixtures unit
  sem resíduos novos. **Resíduos temporários próprios0; uncertain:false.**
  Tgz/29 artefatos de evidência retidos em `…/T/opencode/014-run-C6CQ8j/retained/`.
- Runner original fez AUDIT ord2/library,7/core-only,12/nest-esm, todos0; apenas
  preservados. Sem audit manual extra/retriagem651f/67eee ou aprovação jurídica nova.
  NOT_RUN: PG/HTTP/CLI/oracles014 bloqueados,23 negativos instalados e exemplo.
- [JSON](evidence/014-bin-mode-validation.json), SHA-256
  `a2c94c79d1032bcda7772bb08b689f3e17ba906dd83b361beafcc363f60a9da9`.
  Raw único/hashado `014-bin-mode-*`; coletores/análise594b/5e8f corrigidos reutilizados.
- Memória consultada: **sim**;74a6/594b/5e8f/1a52/1386/3a322/2d23/9148 reutilizados.
  Docs Node26 fchmod/fs/test/child_process/npm11/TSConfig reutilizadas; major não
  certifica patch. TS7.0.2/Drizzle1.0.0-rc.5/pg8.23.1 e flags intactos.
- Sem autofix/retry/subagentes, alteração de source/config/manifests/status/ledger/
  consumidor NestJS externo, recursos produtivos/remotos ou publicação/push/PR. Primeiro G5 real atingido.
