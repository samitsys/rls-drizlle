# QA014 — revisão estática dos 11 templates FINAL

**STATIC_NO_NEW_FINDING.** Nenhum finding acionável novo no recorte revisado.
Todos os 11 bodies foram lidos; os mains Nest e exemplo HTTP são byte-idênticos.
Revisão independente na mesma sessão QA, sem autoria dos templates, novo agente,
supervisor, execução de candidatos ou reabertura de QA013.

Não é aprovação de G5, compatibilidade, types, implementação instalada, Ready/Done
ou entrega da story014. Typefeedback continua **PENDING_REAL_ARTIFACT**.

## Integridade e proveniência

- Input: `docs/implementation/evidence/014-staged-consumer-templates.json`,
  **113261 bytes**, SHA-256
  `340aabc2f172f44fb6c67182ff65f33772489688924591049bcff4ac02c10f92`.
- Manifest FINAL ordenado por targetPath, JSON compacto UTF-8 sem newline:
  `14b9395ca6aa29b3ace2904358e14a0c0558c9bfe4632fdd1a9fc79a5b6e573c`.
- Conferidos os 11 hashes/bytes UTF-8, baselines null e diffs de `/dev/null`.
  Cada hunk reconstrói exatamente o body; nenhuma execução de diff/GNU ou snapshot.
- Os 11 targets continuam ausentes por `lstat`, incluindo dangling symlink;
  ancestrais existentes são diretórios, não symlinks. Conferência antes/depois.
- Parent011: JSON SHA
  `83989a3b208f25ab7863bd4c93a8b4b644912b7a4d268aed5aa54b1b82ca3ec6`,
  manifest `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
  Seus cinco sources coincidem byte a byte com os sources aplicados atuais.
- Parent012: JSON SHA
  `fa5042be7579609d03f9abaa98362bffa09b12e3cd5173057d4bbf8fb124abb8`,
  manifest `1eee2604a2bae5d6ba3ea46e2b0cea38914fb3bfd72ddf1b52860ddea52958f0`.
  Quatro sources Nest continuam **staged**, não implementações instaladas.
- Os 11 inputs de API têm origem e hash conferidos: cinco011, quatro012 e dois
  contratos/barrel root arquivados em012. Estes dois coincidem com o root atual.
  Não foram usados Test011 unit/native WIP ou overlays Test012 WIP.

Hashes individuais, linhas, imports, pins, configs e ausência dos paths estão em
`docs/qa/evidence/014-staged-consumer-templates-review.json`. Nenhum candidato foi
materializado para a conferência.

## Resultado por superfície

| Targets revisados | Confronto e conclusão estática |
| --- | --- |
| Três `package.json` | ESM, private0.0.0/UNLICENSED; pins exatos Node26.13.0/npm11.20.0/TS7.0.2/Nest12.3.3/RC.5/pg8.23.1 e tooling prescritos. Scripts apenas declarados. Dependência tgz é placeholder deliberado. |
| Três `tsconfig.json` | Todas as opções da base preservadas exatamente, incluindo strict/EOPT/noUnchecked/noEmitOnError true e skipLibCheck false; NodeNext/ES2024. Sem extends/paths/aliases, relaxamento ou flags de decorators. |
| `fixtures/consumers/core-only/src/main.ts:1–24` | Import runtime somente root e Node. Namespace esperado contém apenas `TenancyError`; `TENANT_ACCESS_REQUIRED` existe. Resolver registra presença de peers sem importá-los nem presumir ausência física. Função só roda por chamada explícita. |
| `fixtures/consumers/nest-esm/src/main.ts:18–33,179–189` e cópia `examples/nest-http/src/main.ts` | Schema/PK/FK compostas compatíveis com SQL Fixture Text. Relações compostas usam from/to público RC.5. `/nest` fornece module/token reais; tuple `[Pool,TenantAuthorizer]`, factory anotada e cinco opções obrigatórias concordam com contrato FINAL. Sem alias, cast/fake tx/Pool/DB ou API inventada. |
| `fixtures/consumers/nest-esm/src/contracts.types.ts:16–50,53–100` | Positivos de factory/tx/select/returning/relações/metadata/TResult com Equal/NotAny. **16** `@ts-expect-error`, cada um ligado a statement negativo concreto; nenhum `@ts-ignore`/shim/any. Funções não são invocadas. Eficácia dos positivos/negativos depende do checker instalado futuro. |
| `examples/nest-http/README.md:1–91` | Distingue autoria de execução; exige artefato real, digest único, ownership e oracle A/B independente não vazio. Limita CLI a contrato013, sem init/check/partial6, npx ou DSN argv. Não anuncia TLS ou suporte comprovado. |

### Autenticação, writes e privacidade

Referências abaixo valem para os dois mains Nest byte-idênticos:

- **Linhas97–126:** tokens fixos explicitamente demonstrativos, não-prod. Principais
  privados são obtidos do mapa de credenciais; header é claim, não identidade.
  Membership é verificada pelo guard antes de chamar transaction e repetida pelo
  authorizer. O executor atual chama TenantScope/authorizer antes do acquire.
- **Linhas55–60,138–150,194:** body aceita somente id/value, com int32 positivo,
  string bounded256bytes e parser2KiB. Tenant enviado no body é recusado. Insert
  utiliza `tenant.tenantId` canônico recebido da transação, não tenant do body.
- **Linhas164–174:** filtro recebe unknown e produz status allowlisted/mensagem
  fixa, sem serializar/logar causas, SQL, parâmetros, credenciais ou stack.
  Erros privados de startup/cleanup preservados em198–202 não são respostas HTTP;
  README34–38/69–77 exige tratamento privado também pelo futuro parent.
- **Linhas18–32,132–143:** select/relations/insert-returning nativos, schema físico
  correto, sem DDL/seed/migration/SQL administrativo ou bypass implícito.

### Activation e lifecycle

- **Linhas42–69,205–214:** Pool só é criado em chamada explícita. Entrada restrita
  a loopback/fixture_app e env privado fornecido pelo caller; sem leitura implícita
  de process.env, `.env` ou fallback DATABASE_URL. Import não inicia HTTP/Pool.
- **Linhas70–94,130–144:** listener idle de Pool não loga/lança causa; erro bloqueia
  novas operações. `close()` compartilha Promise, marca stopping, aguarda app.close
  e trabalho rastreado antes de Pool.end, preservando falhas. Não promete cancelar
  SQL por HTTP abort nem revogar handles. Drenagem e falhas reais não foram testadas.
- Loopback/digest declarado **não comprovam ownership nem integridade**. O parent
  futuro precisa atestar recurso descartável e tgz; só pode remover fixture após
  encerramento observado de requests/work/Pool. Isso está explícito no README.

Nenhuma dessas observações estáticas é prova executada de isolamento RLS ou de
resposta HTTP. Não foram acrescentadas features fora do adendo de autoria.

## Negativos e pendências não convertidas em findings

Os 16 negativos são: column, relation, value, selected-result, readonly-metadata,
missing-access, access-shape, result, pool, bypass, snapshot, required-setting-key,
async-inject-arity, async-tuple-types, unsupported-useClass e
unsupported-useExisting-even-undefined. Não há contagem21 sustentada pelo body.
Não se declarou diagnóstico observado nem ausência de TS2578.

`file:__014_TGZ_ABSOLUTE_PATH__` não foi tratado como arquivo instalado ou inexistência
defeituosa: é substituição futura autorizada, sem tgz fake. **tgzDigest:null** e
nativeTscExit:null. Core-only não declarar Drizzle/pg não impede auto-install de
peers obrigatórios pelo npm; inventário físico continua necessário.

Continuam por validar no artefato real: exports/declarations/resolução e engines,
checker estrito com zero próprio e negativos ativos, instalações externas do mesmo
digest, DI/HTTP/PG/bin, conjuntos/sentinelas A/B não vazios, spoofing/writes/rollback,
concorrência/reuse, faults e shutdown efetivo. Antes de apply, reconciliar novamente
ausência dos targets e hashes de API; divergência exige rebase, não overwrite.

G3 permanece waiver parcial exato7/native1, **não TypeScript PASS**. G4/G5 não recebem
waiver ou aprovação desta revisão; aceite humanoAC3 de011 não é inferido.

## Execuções, ownership e parada

Executados somente leitores Node26 de JSON/texto/hash/`lstat`; os comandos,
motivos e exits constam no JSON QA. Leituras dedicadas de arquivos/declarations
complementaram a revisão. Reexibição após truncagem/checkpoint não foi rerun de
testes ou snapshots. Nenhuma falha própria ou finding de parser foi convertido
em finding de produto; nenhum teste foi repetido.

O auxiliar próprio `QA014template-audit.mjs` foi preservado como texto/hash na
evidência e removido na mesma execução. **TMP0, compiler0, install0, pack0,
runtime de candidato0, child0, HTTP0, Pool/DB0, sockets0, recursos residuais0.**
Nenhum subagente, MCP midtask, remote, supervisor ou monitor novo.

Somente os dois novos arquivos QA permanecem como entrega. Nenhum source/target,
manifest/config/lock, registro autoral, story, gate ou output compartilhado foi
editado; `.aiox/integrated-execution.json` continua sob escrita exclusiva do
coordenador. QA013 permanece encerrado, sem nova aprovação/revisão.

**Critério de parada atingido: STATIC_NO_NEW_FINDING neste freeze.** Não autoriza
materialização, aplicação, pack, execução, mudança de readiness/lifecycle ou
compatibilidade. Nova revisão só com delta/finding novo pertinente.

**Memória consultada: sim — checkpoint e FINALs reutilizados; sem MCP midtask.**
