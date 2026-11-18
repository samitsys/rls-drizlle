# QA014 — dois booleans aceitos; oracle009 bloqueia a suíte

**FAIL_OFFLINE_TOOLING_MAP_ORACLE.** Primeira barreira real: **F014-MAPS-02 HIGH**.
Lint0, typecheck exact7/native1, suíte **570/571**, uma falha no oracle de build
da fixture009. Parada antes de root build/consumer/pack/G5; nenhum candidato aprovado.

## Delta independente

- `packages/tenancy/tsconfig.build.json`: somente `sourceMap` e `declarationMap`
  true→false. Inversão literal recompõe SHA
  `f68edc6993f8cfa65ea4730e32ca33199ccfbe76fe29a28f52e4e8b8d18fa566`;
  arquivo atual `6f479a0ac7f3beaeff427b3309557a230e4e6bfc5d2846f345d9ded52362a2d7`.
  `declaration:true`, include, demais opções e flags estritos preservados.
- Freeze anterior1a52 conferido: apenas esse arquivo mudou. Wrapper/entry/unit
  continuam nos hashes1386, support0d9 e scripts009/inspector/authority/files/exports/
  pins intactos. Sem reabrir ENV/10 grupos/contratos/SQL/Nest/root audit/metadata/recovery.
- Receipts pré-delta stale, nunca consumidos como admissão. Testes receberam o
  pretest original009 fresco. Sem focal extra: unidade de teste não foi alterada.

## Execuções — uma vez cada

Exits reais e tempos externos em segundos:

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,103 | Confirmar26.13.0 |
| npm absoluto `--version` | 0 | 0,281 | Confirmar11.20.0 |
| `npm run lint` | 0 | 0,310 | Gate do delta; zero warnings/errors |
| `npm run typecheck` | **1** | 2,105 | Exatas7 autorizadas, zero inesperadas |
| `npm test`, pretest normal original | **1** | 34,090 |570/571; runtime27,368s |

Pretest admitiu52 outputs: full/target native1, emitter native2, fullgraph e16
controles negativos originais preservados. **Não TSC PASS nem G3 integral PASS.**
Os23 negativos do consumidor permanecem intactos, NOT_RUN. G4/G5 sem waiver.
Sem skips, cancelamentos, retry ou build após a falha do gate.

## F014-MAPS-02 — expectativa fixa de mapas em fixture que herda config

Raw nativo: falha de `output regression oracles remain executable outside admitted
TS artifacts`, propagando assertion de `scripts/checked-tooling.test.mjs:242:106`.

- `fixture()` copia `tsconfig.build.json` do pacote, em `:26`.
- A preparação build **da fixture isolada** retorna0, em `:241`.
- `:242` exige sempre `obsolete.js`, `obsolete.js.map`, `obsolete.d.ts` e
  `obsolete.d.ts.map`, apesar das duas opções copiadas agora serem false.
- O oracle fixo conflita com a config autorizada; não é prova de erro no
  `expectedOutputs` dinâmico do runner. O valor do primeiro `fName` ausente não
  foi impresso: não se inventa. Deletion assertions `:244` e sentinels posteriores
  desse caso não foram alcançados. A fixture é removida no `finally` original.

[Witness](evidence/014-pack-maps-tooling-oracle-witness.json) vincula raw, hash do
teste inalterado, cópia da config e expectativas. Correção delimitada: tornar
explícitas as opções da fixture destinada ao oracle de **quatro artefatos**, ou
preservar cobertura independente equivalente. Não apagar asserts de mapas, pular
o teste, voltar a publicar mapas ou relaxar runner/strict/inspector. QA não corrigiu código.

**F014-PACK-01:** fix estático aceito; prova concreta root44/sem referências
penduradas/exports e novo tgz **PENDING/NOT_RUN**. Build interno de fixture não
substitui build raiz. Não foi reutilizado o tgz8298 antigo.

## Cleanup, limites e evidências

-6 grupos owned ausentes; runtime84849 terminou1 com `groupEmpty:true`, sem timeout/
  escalation. TMP/HOME/cache/configs removidos na mesma execução; lease/staging
  ausentes. Fixtures unit sem resíduos novos. **Resíduos temporários próprios0.**
- Runner original revogou o test receipt após a falha. `.test-dist`52 fica inerte;
  dist/build receipt pré-delta estão stale/não consumidos. Sem novo tgz ou recursos PG.
- NOT_RUN: root build44, consumer/install/G5, exemplo, PG/E2E/CLI/oracles014 e audit
  consumidor. Nenhuma decisão de pin ou waiver decorre desta falha de fixture.
- [JSON](evidence/014-pack-maps-validation.json), SHA-256
  `5e8f3196ddcbdb27c0251bcd877b3d44052e30658e376f85137fdd664819aaca`.
  Raw único/hashado `014-pack-maps-*`; collector612d/análise1a52 com caseResults
  corrigido reutilizados. Análise read-only, sem falha de parser ou rerun de produto.
- Memória consultada: **sim**;1a52/1386/3a322/2d23/9148/7e7f/612d/83aef reutilizados.
  Docs TSConfig sourceMap/declarationMap e Node26/npm11/PG18/Drizzle1.0 reutilizadas;
  docs major não certificam pins. Node26.13.0/npm11.20.0/TS7.0.2/DrizzleRC.5/pg8.23.1.
- Sem autofix/subagentes, alteração de source/config/manifests/status/docs de projeto,
  consumidor NestJS externo, recursos produtivos/remotos, push/PR/publicação. Critério de parada atingido.
