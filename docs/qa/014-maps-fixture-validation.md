# QA014 — fixture e build44 validados; bin0644 bloqueia pack

**FAIL_PACK_BIN_MODE_BEFORE_G5.** F014-MAPS-02 resolvido: oracle original **1/1**,
suíte completa **571/571**. Build fresco44 e novo tgz sem mapas comprovados.
Novo bloqueio **F014-PACK-02 HIGH**: bin real0644 versus authority0755/guard executável.
Instalação/G5 não alcançados; não há candidato privado aprovado.

## Delta e isolamento

- `scripts/checked-tooling.test.mjs` SHA
  `3b41f22ab1899d79a124671e4388847bc09dfa0f81e5a9af7b5735e1940d21c3`.
  Remover somente as três linhas recompõe exatamente
  `c96e5f3b4add27de69c6b2d01330b370d82a8a0ac79672fb7c4856c830fd28c1`.
- Maps true somente na config copiada da fixture, antes de obsolete/build.
  Asserts4 criação/4 remoção, sentinels, lease e cleanup byte-idênticos. Config do
  produto continua6f479a0a, mapas false; wrapper/entry/unit/support e009 preservados.
- Sem reabrir ENV/10 grupos/contratos/SQL/Nest/metadata/recovery/root audit.
  Receipts anteriores stale não foram usados; pretest/build originais emitiram frescos.

## Execuções encadeadas — uma vez cada

Tempos externos em segundos; exits reais:

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,104 |26.13.0 |
| npm absoluto `--version` | 0 | 0,255 |11.20.0 |
| MJS original `--test-name-pattern=^output regression:` | 0 | 33,829 |1/1; feedback do delta |
| `npm run lint` | 0 | 0,327 | Zero warnings/errors |
| `npm run typecheck` | **1** | 1,991 | Exatas7, zero inesperadas |
| `npm test`, pretest original | 0 | 43,266 |571/571; runtime36,018s |
| `npm run build` original009 | 0 | 6,740 |44 outputs admitidos sob waiver |
| `verifyReceipt` build original | 0 | 0,482 | Receipt/token frescos |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 4,666 | Pack0; rejeição do artefato |

Focal é bootstrap MJS independente009, sob supervisor/cancelamento originais,
não execução TS sem admissão. Relatou1 test/pass,0 skipped; outros nomes filtrados
nunca contaram como full. Oracle executado novamente só como parte obrigatória da
suíte completa após focal; não retry. Full sem skips/cancelamentos.

Fullgraph/strict/EOPT/skipLibCheck:false e16 negativos009 preservados. Native checker/
full1, emissor2; **não TSC PASS nem G3 integral PASS**.23 negativos instalados intactos,
NOT_RUN. G4/G5 sem waiver. Nenhum ajuste de pin ou supressão.

## Build e tarball reais

-22 JS +22 d.ts, zero mapas, zero `sourceMappingURL=` pendurados; todos os hashes
  correspondem ao receipt fresco. Oito targets de exports/types coerentes.
- Original npm pack exit0, PID8302: tgz45 arquivos, todos44 outputs iguais ao receipt.
  Novo artefato, não tgz8298 anterior; mapas ausentes. Authority/inspector não mudaram.
- Wrapper-final válido: `FAILED/IDENTITY_MISMATCH`, candidate identity não observada;
  único comando PACK. Todos os installed typechecks `not-run/UPSTREAM_BLOCKED`.

Tgz **não admitido**,33045 bytes, retido em `…/T/opencode/014-run-mp2Byp/retained/`:

- SHA-256: `05753fe495d346e4a0fa7e3a14a48b4be6be77c702f5d189a154278ac5f44864`
- SHA-512: `36c689d61544d215d5d3c99b09416f3d5781f96f895336d018493bc3736a309bc59a3f6bf53ba9a0c120e5c12e37df93471ec5221fcbdeeadb3440e6aa6c779e`
- SRI: `sha512-NsaJ1hVE0hXV08mbCUFvPVeB+W+JUzbQGEk7w3NqMJvFmj9r9TupoMEg5cEuN9+TRx7FIh/L3urbNEDmqmx3ng==`

## F014-PACK-02 — permissão declarada não é permissão empacotada

TAR real `package/dist/cli/main.js`: **0644**, sem execute bits; shebang correto e
hash idêntico ao build receipt. Arquivo dist atual também0644, corroborando o TAR.
`scripts/run-consumer.mjs:102` declara0755 para esse path independentemente do modo
capturado. Inspector exige igualdade em `support/installed-consumer.ts:313` e bit
executável em `:331`. Logo o artefato real não satisfaz sua authority/política.

[Witness](evidence/014-maps-fixture-bin-mode-witness.json) vincula TAR/build/hash/
shebang/regras. Não houve extração em disco, import/execução do pacote, chmod ou
segunda chamada do inspector. Native error não expõe primeiro frame: a incompatibilidade
é comprovada sem alegar stack exata ou comportamento de chmod na instalação npm.

Correção delimitada: fazer permissões efetivas build/pack e authority independente
satisfazerem o contrato executável, sem fingir0755 em metadata, afrouxar guard ou
presumir que npm install corrigirá. F014-PACK-01 ficou resolvido quanto a mapas;
admissão integral segue bloqueada aqui. Sem decisão de waiver/pin decorrente.

## Cleanup e proveniência

-11 grupos collector/focal/full ausentes; supervisor original confirma grupo entry8298
  vazio, sem timeout/escalation; command drain fechado. TMP/HOME/cache/configs removidos
  na mesma execução, fixture roots sem resíduos novos, lease/staging/control/marker
  ausentes. **Resíduos temporários próprios0; uncertain:false.** Tgz/reports, outputs
  e receipts retidos intencionalmente. Nenhuma PG/fixture adquirida nesta lane.
- NOT_RUN: instalação/G5/23 negativos instalados, CLI/E2E/PG/oracles014, exemplo e
  audit consumidor. Root audit antigo não repetido; nenhum grafo instalado novo.
- [JSON](evidence/014-maps-fixture-validation.json), SHA-256
  `594b8dbcccdff6f373b9597f216f5875410703e3fd956457a9f3ef1c1df1d28c`.
  Raw único/hashado `014-maps-fixture-*`; collector/análise5e8f/1a52 corrigidos reutilizados.
  Sintaxe da análise derivada conferida sem executar produto; sem falha de instrumentação.
- Memória consultada: **sim**;5e8f/1a52/1386/3a322/2d23/9148 reutilizados.
  Docs TSConfig/Node26 fs/test/child_process/npm11 reutilizadas. Pins/flags intactos.
  Sem autofix/retry/subagentes, escrita de código/config/manifests/status/ledger/consumidor externo,
  recursos produtivos/remotos ou publicação/push/PR. Critério de parada atingido.
