# 014 — Correção focada do bootstrap PATH

**AUTHOR_PENDING_QA — F014-BUILDER-01.** Frente registrada
`local-candidate-path-bootstrap-fix`. Sem reabrir os10 grupos ou contratos aceitos.

Entrada reutilizada: QA612d,
`612d982353e656d52d8177bfd8699dd89642ddb7986315e9c862abc0a441f7f0`.
Seus37/37 focais e567/567 completos são resultados históricos anteriores ao delta;
o consumidor parou antes de pack/G5, não por diagnósticos instalados.

## Delta e freeze

- Preservado byte a byte o guard de `process.version`26.13.0 e identidade REAL via
  `realpath(process.execPath)` comparada ao pin, assim como o loop de secrets/configs.
- `NODE` fornecido pelo npm precisa resolver ao mesmo pin; não substitui a prova
  do executável real. Após validar o contexto, `NODE` é canonicalizado ao pin.
- O PATH herdado inteiro é descartado e reconstruído como Node pin primeiro,
  `/usr/bin:/bin:/usr/sbin:/sbin`. Prefixos lifecycle `.bin`, caller, `.` e tails
  arbitrários não chegam aos filhos. Não é remoção simples do guard.
- O fluxo real continua `npm run test:consumer --workspace=packages/tenancy`.
  Nenhum workaround de execução direta de Node foi introduzido nesse fluxo.

| Arquivo | Before SHA-256 | After SHA-256 |
| --- | --- | --- |
| `packages/tenancy/scripts/run-consumer.mjs` | `1bd39be8d5c0baeb0b6ca0a131acb64602c1443aa37b746f9bf660a51b1bb3b6` | `f6bd076809174f48fc5628238962a194347cc390fec9f7c42e5f185346cb6d66` |
| `packages/tenancy/tests/package-content.test.ts` | `541d64867d4d6831b11cd23b6416c506337631d7e468b4682b5f6ad80cbfed22` | `98e3b4ecdc8fdf9c3f169109b498b88fd819b2100146691d7002eeca04d56d77` |

Baselines conferidos antes do patch, arquivos regulares/nlink1 e sem symlinks.
[JSON curto](014-path-bootstrap-fix.json), com edits exatos reversíveis, critérios e
expectativas; sem fontes integrais ou cópia dos records anteriores:
`7e7f7a51462299cfa7af26337aef640bda49b693f083c8a2bcdf9ebfab66ec51`.

## Contraprovas offline — NOT_RUN

- **T014-B01:** chama o wrapper REAL em Node isolado com argv deliberadamente
  inválido, antes de lease/efeitos. Prefixos lifecycle e caller inseguro devem ser
  normalizados; um filho real deve herdar exatamente PATH fechado e NODE pin.
- **T014-B02:** hints NODE divergente/relativo, secrets, PG*/DATABASE_URL,
  NODE_OPTIONS/NODE_PATH/RLS014 e configs fora do TMP devem rejeitar **antes** da
  normalização; nenhum probe descendente nesses negativos. O Node real do wrapper
  continua verificado pelo predicado original, não por um modelo duplicado.
- Dois grupos novos autorados, sem extrapolar contagem PASS. Nenhuma API pública,
  export de guard, novo arquivo de teste ou observação de ambiente/erro bruto.
  Assertions usam códigos/booleans/null; valores de env não são impressos.

## Evidências, limites e parada

1. **finding:** leitura/hash dos baselines e QA612d; reuso37/567 e83aef, sem rerun.
2. **finding:** patch somente wrapper e unit existente; guards reais, não cópia.
3. **finding:** inversão textual recupera exatamente ambos os hashes anteriores;
   serialização/readback destes dois reports, não validação de código executado.

grounded-docs reutilizado da tarefa: [npm CLI11 npm-run](https://docs.npmjs.com/cli/v11/commands/npm-run)
documenta `.bin` no PATH e `NODE`; npm11.20.0/set-path.js foi corroborado pelo QA612d.
Docs Node26 child_process/test já consultados cobrem os probes. Sem API externa
nova não documentada; docs major não certificam suporte ao patch.

**Zero Node/JS/npm/compiler/lint/test/build/gates/pack/install/audit/rede/DB autorais.**
Tudo novo permanece NOT_RUN para QA independente. Cleanup autoral: **0 recursos de
produto criados, 0 resíduos próprios**. Sem TMP de produto, subagentes, polling,
autoaprovação ou alterações em suporte/manifests/flags/AGENTS/story/ledger/consumidor externo.

Memória consultada: **sim**, QA612d/37&567/83aef e query de bootstrap reutilizados.
**G3 exact7/native1 não é PASS; G5 strict0 obrigatório.** Parada no patch + reports,
AUTHOR_PENDING_QA; nenhuma conclusão de G5 ou candidato concedida.
