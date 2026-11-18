# QA014 — PATH validado; metadata impede o consumidor

**Veredito: BLOCKED_UNSAFE_METADATA_PRECONDITION_NOT_G5.**
Delta PATH aceito no escopo: **39/39 focais e569/569 completos**, sem falhas,
skips ou cancelamentos. O comando npm original foi executado, mas não alcançou
pack/instalação/G5. Não há candidato aprovado nem diagnóstico instalado observado.

## Delta revisado

- Fix [7e7f7a51](../implementation/014-path-bootstrap-fix.json), no diretório real
  `docs/implementation/`, conferido pelo SHA completo recebido.
- Wrapper `f6bd0768…cb6d66`; unit `98e3b4ec…d56d77`. As duas receitas reversíveis
  recompõem exatamente os baselines612d; nenhuma alteração fora delas.
- Identidade REAL `process.version`/`realpath(process.execPath)` preservada;
  NODE hint absoluto precisa resolver ao pin. Loop de secrets/configs byte-idêntico.
  Somente depois desses checks, NODE é canonicalizado e **todo PATH herdado é
  descartado**, substituído por Node pin + `/usr/bin:/bin:/usr/sbin:/sbin`.
- B01/B02 exercitam o wrapper real com argv inválido antes da lease: propagação
  fechada para filho real; rejeição de hints divergentes, secrets e configs externos.
  Nenhum export novo ou modelo duplicado do guard. Não simulam o pack/G5.
- QA612d reaproveitada fora do delta; sem reabrir10 grupos, contratos, core,
  oldTest2, root audit651f/67eee ou evidências SQL/Nest históricas.

## Execução única encadeada

Exits nativos dos comandos e tempos externos em segundos:

| Execução | Exit | Tempo | Motivo/resultado |
| --- | ---: | ---: | --- |
| Node absoluto `--version` | 0 | 0,099 | Confirmar26.13.0 |
| npm absoluto `--version` | 0 | 0,327 | Confirmar11.20.0 |
| Original `compile-checked.mjs test` | 0 | 6,674 | Delta exige preparação fresca |
| Focal sob lease/verify/supervisor originais | 0 | 2,245 |39/39; não substitui full |
| `npm run lint` | 0 | 0,285 | Zero warnings/errors |
| `npm run typecheck` | **1** | 1,888 | Exatas7 autorizadas, zero inesperadas |
| `npm test`, pretest normal preservado | 0 | 43,265 |569/569; runtime35,818s |
| `npm run build` original009 | 0 | 6,179 |88 outputs, exports verificados |
| `verifyReceipt` original build | 0 | 0,363 | Receipt/token frescos |
| `npm run test:consumer --workspace=packages/tenancy` | **1** | 1,628 |`INSTALLED_WRAPPER_FAILED`; parar |

Fullgraph,16 negativos e strict/EOPT/skipLibCheck:false preservados nas três
preparações. Checker/full native1, emissor native2; wrapper009 admitido sob waiver.
**Não TSC PASS nem G3 integral PASS. G4/G5 sem waiver.** Receipts pré-delta foram
apenas observados como stale, nunca copiados/reescritos para autorizar execução.
Repetição da preparação = pretest obrigatório após focal; nenhum retry de falha.

## Novo bloqueio — B014-PATH-METADATA-01

`capturePackAuthority` captura `packages/tenancy/package.json` em
`scripts/run-consumer.mjs:87`; `capture` exige `before.nlink===1n` em `:29`.
A observação read-only após a falha mostra metadata regular, **nlink4**, com bytes
iguais ao freeze: dev16777233, inode108840662,2324 bytes, SHA-256
`879db6d27d77f8a2c2e4698ed1c9e80058792f0ad1418f6db7d55bfb4717b35a`.
[Witness](evidence/014-path-bootstrap-rejection-witness.json) registra stat estável
antes/depois da leitura, tempos, hash e call-site.

**Limite:** o raw nativo só fornece erro genérico, sem stack do primeiro throw.
O linkcount foi medido após o comando, não dentro da rejeição. Há uma precondição
concretamente incompatível com o guard, não prova de defeito da biblioteca/RLS nem
atribuição inventada de ownership dos outros hardlinks. Nenhum guard foi relaxado.
Próximo passo delimitado: estabelecer ownership/proveniência e remediar metadata
em inode exclusivo somente sob autorização, preservando bytes; verificar receipts
antes de continuar a lane npm. Não remover aliases desconhecidos ou repetir gates
de código imutável. **Não é decisão de pin ou waiver G5.**

Zero roots/final reports do wrapper. **NOT_RUN:** tgz/digests, instalação, G5,
exemplo, PostgreSQL, E2E/CLI/oracles014 e audit do consumidor.

## Evidências e cleanup

- [JSON](evidence/014-path-bootstrap-validation.json), SHA-256
  `9148f97b7115483672682645ffa995e9076fcb2372032e8ca5f0aa4fd75e7652`.
  Collector/análise612d reutilizados; raw único em arquivos `014-path-*` com hashes.
- Freeze79 fontes/configs +11 templates +9810 entradas físicas estável nas cinco
  conferências. Binding de fontes `9889fc52…b860e1`; dependências `fccf2a3c…bf4ab3`.
-12 grupos owned ausentes; TMP/HOME/cache/configs removidos na mesma execução,
  dev/inode conferidos. **Resíduos temporários próprios0; bancos0; lease/staging ausentes.**
  Outputs00952/88 e receipts retidos intencionalmente; metadata/hardlinks não tocados.
- Uma coleta e uma análise read-only; sem falha de parser, retry, autofix, subagente,
  novo waiver, publicação/push/PR ou escrita em código/manifests/flags/AGENTS/ledger/story/plano/consumidor externo.
- Memória consultada: **sim**;612d/7e7f/83aef/3304/67eee/2470 reutilizados.
  Docs MCP npm CLI11 npm-run e Node26 child_process/test reutilizados; sem API nova.
  Ambiente: Node26.13.0/npm11.20.0, TS7.0.2, Drizzle1.0.0-rc.5, pg8.23.1 intactos.
