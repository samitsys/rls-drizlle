# ADR 0009 — Avanço experimental de G5 com sete tuplas exatas

> Decisão posterior: [ADR0010](0010-mysql2-and-undefined-type-admission.md) autoriza
> mysql2 e reduz a admissão ativa aos quatro TS2420 undefined. O texto abaixo
> preserva a decisão anterior de sete, não a política ativa após essa instalação.

Data: 06/11/2026. Decisão humana aceita; implementação e QA ainda pendentes.

## Autorização e alcance

Após o QA instalado `1a1385789808de1e06cc9a49cdf7165fdc6001aefd8154f92b74dd4a68525513`,
foi apresentada a opção **“Aceitar somente essas sete tuplas para avanço experimental,
sem declarar TSC/G5 PASS”**. O usuário respondeu **“2”**. É autorização explícita,
não extensão inferida do waiver G3 nem do aceite de pendências administrativas.

O pin permanece `drizzle-orm@1.0.0-rc.5`, TypeScript7.0.2, Node26.13.0.
Aplica-se somente aos consumidores locais014 Nest/exemplo e à lane CLI que compartilha
o mesmo scope instalado. Core-only continua com zero diagnósticos. Não autoriza
publicação, suporte estrito, mudança de pin, driver extra, shim/patch ou supressão.

Supersede pontualmente a exigência de zero erros de G5 **apenas para admissão
experimental dessas sete tuplas** nos documentos anteriores. G4 e todo requisito
de runtime/isolamento/cleanup/supply chain permanecem sem waiver. Nenhum snapshot
histórico ou erro nativo é reclassificado como sucesso de compilação.

## Multiconjunto autorizado

Prefixo exato: `dependency/drizzle-orm/`, resolvido dentro do scope instalado e
com versão/identidade verificadas. Ordem indiferente; multiplicidade exatamente1.
Mensagem comparada integralmente por SHA-256, sem tolerância de texto/posição.

| Code | Path:line:column | messageSha256 |
| --- | --- | --- |
| TS2420 | `cockroach-core/policies.d.ts:14:15` | `a100a6179873cec789e196a6f15372e431937d8ea695df9504f41195b0553a95` |
| TS2420 | `cockroach-core/roles.d.ts:7:15` | `d2c0f107b4a98b77826dc333ad6e81f8ae29cf44caed382ed76daef702793fd6` |
| TS2420 | `pg-core/policies.d.ts:14:15` | `70cf65fc3f3f463b6aa8d7168e782d2ff1f9507fb605e42e6410a3d83ba0eae0` |
| TS2420 | `pg-core/roles.d.ts:8:15` | `ddf89967e7c21098e8ed19b7cf09b7f253840ba0fd8ef06df15aa89732ac3631` |
| TS2307 | `singlestore/driver.d.ts:8:47` | `8084da837236ecc3bd0b31c6b59151302effe5969aa9332f5230a613aee24dea` |
| TS2307 | `singlestore/driver.d.ts:9:60` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |
| TS2307 | `singlestore/session.d.ts:9:79` | `4b3fff2cd9ad85cfffc6745049379db17e46fa09b7128df8a031dc11c3355e89` |

Baseline aceita: native exit1, sete tuplas exatas, stderr vazio, parser completo,
sem sinal/timeout/limite de saída/spawn failure. Zero erros/native0 segue caminho
limpo, sem aplicar waiver. Qualquer outro caso bloqueia, inclusive subconjunto,
duplicata, tupla local/global, mensagem diferente, TS7016 ou versão distinta.

## Contrato de implementação014

1. Não modificar base/tsconfigs/templates/negative sources/declarações instaladas.
   Preservar strict/EOPT/noUncheckedIndexedAccess/skipLibCheck:false e grafo completo.
   O checker usa `--noEmit` e conserva native1. Não usar noCheck/transpile-only.
2. Reutilizar a projeção exata já verificada em G3, mas validar os diagnósticos do
   **compilador instalado**, sem emprestar receipt da biblioteca ou aceitar só codes.
   Verificar DrizzleRC.5 e TS7.0.2 físicos no scope. Novos diagnósticos bloqueiam.
3. Os23 negativos Nest permanecem integrais. Removed/repaired devem apresentar
   exatamente23 rejeições locais originais mais o mesmo multiconjunto upstream
   da baseline (30 no caminho com waiver;23 no limpo), native1, sem sobras. Preservar
   posições/codes/mensagens/oracles existentes e restaurar hash de source no finally.
4. Emissão somente após baseline admitida e negativos aprovados/restaurados.
   Aplicar o princípio ADR0006 no sandbox instalado: staging owned vazio, comando
   emissor completo com destino isolado; `--noEmitOnError false` **somente nesse
   subprocesso e somente no caminho de sete tuplas**. Config gravada permanece true.
5. Validar diagnósticos/saída nativa do emissor, mesmo grafo/config rigorosos e
   inputs/deps/config/source/lock imutáveis. Espera-se native2 no emissor com erro,
   como no TS7.0.2 original009; divergência não é promoção automática. Caminho limpo
   exige native0. Registrar options efetivas honestas, inclusive noEmitOnError:false.
6. Conferir inventário completo pelo grafo de fontes efetivo e lista nativa emitida;
   recusar output ausente/extra, path externo, symlink/hardlink ou bytes alterados.
   Promover apenas após validação. Nenhum dist parcial/stale ou staging recusado é
   executável. Proof de emissão retido vincula scope, ordinais, inputs e outputs/hashs.
   Reusar parser/verificadores originais quando aplicáveis, sem novo framework.
7. Modelo privado: `G5LaneGate.status` admite `EXACT_SEVEN_WAIVER`, nunca PASS para
   tipos com erro. TYPES/BUILD mantêm seus exits/diagnósticos. Core limpo fica PASS.
   Report/validator independente devem distinguir limpo/waiver/bloqueado e conferir
   multiconjunto, negativos, emissão e correlação de comandos sem enfraquecer oracles.
8. Runtime completo só com emissão admitida. Casos de runtime podem ter PASS próprio
   se realmente comprovados, sem transformá-los em G5 PASS. Novo outcome privado
   `EXPERIMENTAL_READY_FOR_QA` exige todas as lanes/casos/oracles/cleanup completos,
   com library/G5 admitidos por CLEAN ou pelo waiver exato. `BLOCKED_EXPERIMENTAL`
   continua representando incompletude/bloqueio, não é sinônimo de ready.
9. Entry/wrapper podem retornar exit operacional0 para `EXPERIMENTAL_READY_FOR_QA`
   quando validado integralmente, permitindo encadear exemplo do mesmo tgz. Isso
   não converte native1/2 em zero. Mensagem explícita experimental; outcome estrito
   `LOCAL_CANDIDATE_READY_FOR_QA` exige todos os gates limpos. Falhas continuam exit1.
10. Inspector/TAR/identity/authority, fixtures010,41IDs instalados, IPC/process drain,
    role RLS, canários e cleanup não mudam. Depois do novo código: admissão009 fresca,
    uma rodada gates e pack/proof atuais; preservar digest se os bytes forem iguais.
    Exemplo usa o mesmo artefato/proof correntes, sem rebuild entre as lanes.

## Entrega e limites

Dev altera somente suporte014, validator/contraprovas e wrappers para o contrato
experimental acima; não toca o executor/ORM/Nest de runtime ou pipeline009.
QA independente revisa delta e executa focal/gates/consumidor/exemplo até primeiro
finding real ou conclusão local experimental. Auditoria de supply chain, licenças,
documentação e fechamento014 continuam obrigatórios. Autor não aprova a entrega.

Este ADR registra a decisão e desenho, **não implementação nem resultado de QA**.
Documentação TypeScript `noEmitOnError` consultada via grounded-docs nesta tarefa;
ADR0006/0007 e Node26/npm11 reutilizados. Fonte das tuplas: QA1a138578 e oracle
independente Test2 já existente. Nenhum teste/DB/gate foi repetido para este texto.
