# QA014 — mesma TAR/proof atual; G5 bloqueado pelas7 tuplas Drizzle

**BLOCKED_G5_EXACT_SEVEN_UPSTREAM_ONLY — F014-G5-02 BLOCKER.**
PACK original legítimo, nova authority/identity admitidas e **mesmo SHA124a6**.
Nest instalado com `@types/express5.0.6`: **10→7**,3 TS7016 removidos,0 diagnósticos
novos/não exatos. TYPES native1; **G5 não passou**. Sem candidato privado completo.

## Fluxo autorizado e gates reutilizados

- Freeze79,11 templates+parent/emenda, package/dependências físicos e receipts iguais
  ao QAd569. `verifyReceipt` original test/build sob lease original:52/44 admitidos;
  inputDigest `de703966a8638df60d785133d9fdc5e168e169854e2dc9bb7d333dcdd27479ad`.
- d569 focal44/full574/lint0/build44/bin0755 reutilizados. Sem prepare/focal/lint/
  typecheck/test/build redundantes.16 negativos009 preservados,23 instalados NOT_RUN.
  G3 exact7/native1 e emitter2: **não TSC PASS nem G3 integral PASS**; sem waiver G5.
- A tentativa anterior de reutilizar sidecar histórico foi **falha própria de
  planejamento**, não defeito da biblioteca/guard. Agora foi usado exclusivamente
  o modo existente sem `--artifact`; nenhum contrato/guard/proof histórico mudou.

| Execução nova | Exit | Segundos | Motivo |
| --- | ---: | ---: | --- |
| Node absoluto `--version` |0|0,096717|26.13.0 |
| npm absoluto `--version` |0|0,283893|11.20.0 |
| Receipts sob lease original |0|1,003036| Revalidar sem refazer gates |
| `npm run test:consumer --workspace=packages/tenancy` |**1**|33,243307| PACK/proof atuais pelo produtor original |

Node/npm em `/workspace/operator/.nvm/versions/node/v26.13.0/bin/`; ENV fechado com
HOME/cache/configs/TMP próprios. Launcher/cancellation/supervisor009 originais.
Collector executado uma vez; análise do mesmo raw enriquecida sem rerun de produto.

## Mesmos bytes TAR, nova attestation legítima

PACK ordinal1/PID15291/native0. TAR33054 bytes,45 membros/build44 sem mapas,
bin0755/shebang e exports preservados; inspector original observou identity admitida.
SHA-256 **igual ao candidato anterior**, não inferido apenas por igualdade de fontes:
`124a6b53057ac744340feb78ace70c255c880fdf8475142ca947ba4ad48e9205`.

- Nova authority: `57351b24c3ccedf043d066e44c54abbabbd2b423420d5f0ad0ebb46865d39461`.
- Nova identity: `28facaa502513569a9e7cf459fe6935ed499f33eec207e681eed8a1f58da7b3a`.
- Build receipt vinculado: `401128592ef85eb0c98b00eb0ebcecd5cae25890d3c9c449bc0f669b0f869932`.

Authority/identity/npm-pack-record novos conferem com o report e receipts correntes;
nenhuma attestation antiga reaproveitada. Artefato retido em
`…/T/opencode/014-run-05X6jr/retained/rls-drizzle-tenancy-internal-0.0.0.tgz`.
Comparação SHA feita após retorno do fluxo original, sem interceptar children;
instalação/G5 ocorreram antes dessa leitura QA, conforme ordinais reais preservados.

## G5 real instalado e multiconjunto completo

| Scope | INSTALL/CI | TYPES | Emissão/runtime |
| --- | --- | --- | --- |
| core-only |0/0|0, zero diagnósticos| BUILD0/ROOT_SMOKE0 observados |
| nest-esm |0/0|**1,7 diagnósticos completos**| BUILD/23 negativos/runtime NOT_RUN |
| cli | mesmo scope Nest | mesmo ordinal11 | NOT_RUN; não segunda compilação |

Lock instalado confirma `@types/express:5.0.6`. TYPES Nest ordinal11/PID16152,
1,245s nativos, sem timeout/signal/output-limit. `strict`, EOPT,
`noUncheckedIndexedAccess`, `noEmitOnError`:true; `skipLibCheck`:false; NodeNext.
As7 tuplas coincidem exatamente com a projeção G3 por code/location/messageSha256;
contagem não exata0, novos0. Prefixo dos paths abaixo: `dependency/drizzle-orm/`.

| Code | Path:line:column | messageSha256 |
| --- | --- | --- |
| TS2420 | `cockroach-core/policies.d.ts:14:15` | `a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95` |
| TS2420 | `cockroach-core/roles.d.ts:7:15` | `d2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6` |
| TS2420 | `pg-core/policies.d.ts:14:15` | `70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0` |
| TS2420 | `pg-core/roles.d.ts:8:15` | `ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631` |
| TS2307 | `singlestore/driver.d.ts:8:47` | `8084da837236ecc3bd0b31c6b59151302effe5969aa9332f5230a613aee24dea` |
| TS2307 | `singlestore/driver.d.ts:9:60` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |
| TS2307 | `singlestore/session.d.ts:9:79` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |

**Decisão humana necessária:** tratar explicitamente o pin autorizado DrizzleRC.5/
contrato de compatibilidade G5. Erros reais TS não são cosméticos/procedimentais.
G5zero continua obrigatório; sem novo pin, dependência mascaradora, supressão ou
waiver implícito. Não executar emissão/runtime Nest/CLI/PG/HTTP/oracles/exemplo.
Core-only0 não é aprovação global. Cada tupla acima aparece uma vez no scope único.

## Limites, cleanup e proveniência

- Runner retém projeções completas/code/path/message hashes e output digests, **não
  preimages stdout/stderr TYPES**. Nenhum texto inventado, tracing ou segundo TYPES.
  Wrapper-final FAILED/PROCESS_FAILED; raw `R014_ENTRY_REJECTED` preservado.
  Erros/frames posteriores ao G5 não investigados nem declarados resolvidos.
-12 commands originais fechados. AUDIT2/library,7/core-only,12/Nest: todos0;
  AUDIT12 automático ocorre após TYPES1 no próprio runner. Sem audit manual extra,
  rootredo651f ou aprovação legal. Nenhum runtime do scope bloqueado foi iniciado.
- Cleanup na mesma coleta:4 grupos collector ausentes; supervisor confirma grupo
  entry15289 vazio, sem escalation/deadline. TMP/HOME/cache/configs/control/transient/
  marker/lease/staging ausentes; uncertain:false, **resíduos temporários próprios0**.
  29 evidências, incluindo TAR, retidas em `014-run-05X6jr/retained/`.
- [JSON](evidence/014-fresh-pack-proof-validation.json), SHA-256:
  `1a1385789808de1e06cc9a49cdf7165fdc6001aefd8154f92b74dd4a68525513`.
  Raw único/hashado `014-fresh-pack-proof-*`; sem old inventories duplicados.
- Memória consultada: **sim**;d569/8ece/2f1c/7c14/a2c94/74a6/594b/1386 reutilizados.
  Docs Node26/npm11/TS7.0.2/Nest12.3.3/@typesexpress5.0.6 reutilizadas; execução
  26.13.0/11.20.0. Sem source/config/manifests/lock/flags/receipts manuais/status/
  ledger/AGENTS edits, subagentes/autofix/retry/consumidor externo/prod/publish/push/PR.
