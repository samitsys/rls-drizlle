# QA014 — fixture corrigida; bloqueio no bootstrap do consumidor

**Veredito: FAIL_CONSUMER_BOOTSTRAP_NOT_G5.** F014-FINAL-01 resolvido:
**37/37 focais e 567/567 completos**, sem skips, cancelamentos ou falhas.
Não há candidato aprovado. **G5 NOT_RUN**, não G5 FAIL por diagnósticos instalados.

## Escopo e freeze

- Revisão independente somente da linha86 de `packages/tenancy/tests/package-content.test.ts`.
  SHA `541d64867d4d6831b11cd23b6416c506337631d7e468b4682b5f6ad80cbfed22`;
  inversão literal recompõe `e45cf7a4…a72d3`. Build origins agora são relativos a
  `dist`, conforme `decodePackAuthority` nas linhas163–166; demais origins continuam
  relativos a `package/`. Nenhum decoder, guard, contrato ou fonte foi alterado por QA.
- Baseline `ea0da337…7a5d4555` reaproveitada. Os10 grupos Dev, GATE01–04 e
  root audit651f/QA67eee **não foram revisados/executados novamente**; audit vale só root.
- Freeze estável nas cinco conferências:79 fontes/configs,11 templates e9810 entradas
  físicas de dependências. Binding de fontes `bd1fdde4…847ec3`;
  dependências `fccf2a3c…bf4ab3`. Suporte/wrapper/entry mantiveram os hashes recebidos.

## Execuções encadeadas

Tempos abaixo são de captura externa, em segundos; os exits são reais.

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,104 | Confirmar26.13.0 |
| npm absoluto `--version` | 0 | 0,322 | Confirmar11.20.0 |
| `compile-checked.mjs test` original | 0 | 7,861 | Preparação fresca para o delta |
| Focal emitido via lease/verify/supervisor originais | 0 | 1,614 |37/37; feedback curto, não PASS global |
| `npm run lint` | 0 | 0,366 | Zero warnings/errors |
| `npm run typecheck` | **1** | 2,195 | Exatas7 autorizadas, zero inesperadas |
| `npm test`, com pretest normal | 0 | 41,304 |567/567; runtime33,786s |
| `npm run build` original009 | 0 | 7,939 |88 outputs; exports verificados pelo original |
| `verifyReceipt` original para build | 0 | 0,392 | Receipt fresco, token da preparação atual |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 0,152 |`INSTALLED_WRAPPER_FAILED`; parar |

Todas as execuções foram motivadas pelo finding/delta novo. A segunda preparação
de testes é o pretest normal obrigatório após o focal, não retry de falha.
Fullgraph, flags rigorosos e16 controles negativos originais foram preservados
nas três preparações. Checker/full native1, emissor native2, admissão sob waiver;
**não TSC PASS nem G3 integral PASS**. G4/G5 continuam sem waiver.

## Finding novo — F014-BUILDER-01 · HIGH

`packages/tenancy/scripts/run-consumer.mjs:59` exige que o primeiro componente de
`PATH` seja o diretório do Node fixado. Porém o comando npm exigido insere antes
`/workspace/operator/dev/rls-drizzle/packages/tenancy/node_modules/.bin`.

Evidência read-only do npm11.20.0 instalado: `lib/commands/run.js:135–145` chama
runScript sem `binPaths`; `@npmcli/run-script/lib/make-spawn-args.js:32–48` aplica
setPATH; `lib/set-path.js:27–39` antepõe os `.bin` ao PATH herdado.
Logo o predicado necessariamente rejeita o lifecycle padrão, mesmo com Node correto
e ambiente externo fechado. `cleanEnvironment` precede lease/pack, em `:203`.
O raw expõe só o código genérico: **não identifica por stack o primeiro throw**;
a incompatibilidade é demonstrada pelo código do npm e pelo predicado congelado.

Correção necessária: compatibilizar esse bootstrap com o lifecycle npm, preservando
identidade do executável, isolamento de env/config e rejeição de secrets. Não
contornar com execução direta de node nem relaxar PATH arbitrariamente. Validar
somente o delta novo e continuar com receipts frescos, sem repetir gates imutáveis.

**Não alcançados:** pack/tgz, instalação, G5, exemplo, PostgreSQL e casos014 instalados.
Zero roots/relatórios do wrapper; digest tgz inexistente. Nenhum diagnóstico instalado
foi observado; **não há decisão humana de waiver/pin a pedir nesta evidência**.

## Evidência e cleanup

- [JSON](evidence/014-builder-fix-validation.json), SHA-256
  `612d982353e656d52d8177bfd8699dd89642ddb7986315e9c862abc0a441f7f0`.
  Raw arquivado em arquivos `014-builder-*`, referenciado por hash, sem copiar inventários antigos.
-12 grupos owned ausentes; TMP/HOME/cache/configs próprios removidos na mesma execução,
  com prova dev/inode. **Resíduos temporários próprios:0; bancos criados:0**.
  Lease/staging ausentes. Outputs009 e receipts frescos ficam retidos intencionalmente.
- Análise read-only em três passagens: inicial, corroboração do call-site npm e correção
  de idempotência do parser (**falha própria**, registrada). Nenhum gate foi repetido.
- Sem autofix, subagente, publicação, push, PR, consumidor NestJS externo write ou escrita de status/ledger.
- Memória consultada: **sim**; ea0da337/83aef/3304/67eee/2470 reaproveitados,
  sem consumir handoff de sessão ativa. `/workspace/operator/RTK.md` continua ausente.
- Docs da tarefa reutilizadas: Node26/npm11/PostgreSQL18/Drizzle1.0; nenhuma API externa
  nova. Ambiente: Node26.13.0, npm11.20.0, TS7.0.2, Drizzle1.0.0-rc.5, pg8.23.1;
  `strict:true`, `exactOptionalPropertyTypes:true`, `skipLibCheck:false` intactos.
