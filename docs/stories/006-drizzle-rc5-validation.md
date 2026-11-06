---
story_id: "006"
depends_on: ["002"]
---

# 006 — Spike isolado de validação Drizzle 1.0.0-rc.5

## Status

Done

Pronta somente para investigação da RC explicitamente autorizada; não é adoção,
aprovação de API, compatibilidade da biblioteca ou liberação de G3/G4/G5.

## Solicitação / Story

Como mantenedor, quero **“valide com o 1.0.0-rc.5”**, para verificar se essa versão
exata remove o obstáculo observado no probe Drizzle 0.45.4, sem alterar o produto.

A solicitação explícita do usuário autoriza uma **exceção pontual à regra de
versões estáveis apenas para validação isolada de `drizzle-orm@1.0.0-rc.5`**.
Não autoriza substituir a estável no workspace, adotar outra RC/beta, aprovar a
biblioteca, mudar suporte ou editar as decisões existentes. A restrição do ADR
0003 §3 a adotar RC permanece; este spike não faz adoção.

Executor: `@dev` (investigação). `@architect` pode avaliar implicações; review final
é de `@qa` **distinto do executor**. O executor entrega InReview, nunca Done ou
seu próprio QA PASS. Esta preparação não executa o spike nem concede QA.

## Contexto, fontes e dependências

- `AGENTS.md` e `.aiox-core/constitution.md`: Node 26.13.0, story antes de código,
  tipos estritos, APIs públicas e evidência delimitada; exceção RC acima é explícita.
- `README.md` e `docs/stories/002-library-foundation.md`: core privado existente,
  sem executor SQL/módulo NestJS/garantia RLS. Única dependência de entrega: 002.
- `docs/stories/003-stack-revalidation.md` e
  `docs/implementation/003-stack-revalidation.md`: baseline técnica disponível,
  Nest 12.3.3, Drizzle 0.45.4, pg 8.23.1, TS 7.0.2; install/ci normais exit0,
  mínimos e candidata exit1 com 70 upstream/zero locais. Valores históricos a
  reconfirmar; não exigir a mesma contagem como oracle.
- `docs/implementation/evidence/003-stack-fixtures.json`,
  `003-stack-diagnostics.json` e `003-stack-commands.jsonl`: fontes completas,
  candidata final **access + metadata**, controles negativos e grafos para comparar.
- `docs/decisions/0003-independent-verification-wave.md`, §§3/6/7: sandbox,
  ownership disjunto, outputs serializados e separação investigação/G3/segurança.

O spike usa os artefatos disponíveis de 003, **sem depender de seu lifecycle QA**,
nem das entregas 004/005. Nenhuma dessas stories ou suas evidências será editada.

## Acceptance Criteria

1. **Descoberta exata e atual.** Antes do install, preservar registry oficial,
   URLs/UTC/dist-tags e metadata completa de `drizzle-orm@1.0.0-rc.5`, inclusive
   engines, peers/opcionais, exports, tarball/integridade e publicação. Registrar
   também a estável Drizzle descoberta, sem instalá-la no lugar da RC. Reconfirmar
   últimas estáveis de Nest common/core/testing/platform-express, `pg`, `@types/pg`,
   TypeScript e tipos/tooling necessários, registrando versões descobertas versus
   instaladas e diferenças de 003. Pins exatos; não usar seletor flutuante. RC
   indisponível ou latest de outra dependência não estável é blocker, não licença
   para trocar versões. Kit/outros drivers não são necessários nem autorizados.
2. **Sandbox novo e instalação normal.** Usar diretório novo no TMP aprovado,
   fora do workspace, com HOME/cache/TMP próprios, ambiente permitido explícito e
   configs npm user/global **vazios, distintos e próprios**. Não herdar `.env`,
   tokens, proxies/configs pessoais, website ou `NODE_OPTIONS`. Invocar Node pelo
   caminho absoluto `/Users/satanare/.nvm/versions/node/v26.13.0/bin/node` e verificar
   `process.version === 'v26.13.0'`, plataforma/arquitetura e npm; runtime ausente ou
   divergente bloqueia. Registrar ambiente fornecido e observado separadamente,
   explicando diferenças sem presumir origem/impacto. Executar `npm install
   --engine-strict` e `npm ci --engine-strict` no sandbox, com lifecycle scripts
   habilitados e config efetiva comprovada; preservar manifest/locks antes/depois,
   hashes, argv, exits e saídas. Falha de aquisição/install impede alegar probes
   dependentes executados. Não relaxar engines nem usar ignore-scripts/overrides.
3. **Comparação estrita dos mínimos.** Preservar fontes/configs ESM/NodeNext com
   `strict:true`, `skipLibCheck:false`, tooling local e checagem integral das libs.
   Compilar separadamente imports públicos mínimos de `drizzle-orm` (root),
   `drizzle-orm/node-postgres` e `drizzle-orm/node-postgres/driver`, conforme exports
   documentados da RC; manter também Nest isolado e consumidor nativo tipado.
   Guardar resolução, config efetiva e grafo integral `--listFiles` de cada compile.
   Comparar mínimos equivalentes disponíveis de 003; root sem equivalente histórico
   é probe adicional, não comparação inventada. Export/API antigo removido é
   **quebra de contrato**, não erro a esconder ou autorização para importar internals.
4. **Candidata e negativos preservados.** Copiar primeiro byte a byte as fixtures
   finais de 003, incluindo candidata access + metadata e fontes negativas,
   conferindo hashes/proveniência. Executar essa baseline de fonte contra a RC e
   preservar os resultados mesmo se falhar. Se houver mudança de API, distinguir
   erro local da fixture, quebra de contrato documentada e bug upstream comprovado.
   Uma fixture adaptada é permitida **apenas para APIs públicas documentadas da RC**,
   com fonte/URL/UTC, diff e snapshots antes/depois, sem alterar a original ou
   transformar a candidata em API do produto. Preservar asserções de select,
   inserts, relações/raw/prepared/nesting, resultado, metadata readonly e acesso
   autorizado explícito. Exercitar negativos de campos/tipos de insert, resultado
   de select, mutation de metadata e acesso ausente/inválido, além dos demais
   controles existentes. Conferir `@ts-expect-error` usados e cópias removendo
   somente directives para comprovar rejeições locais; nenhum TS2578 ignorado.
   Import público deliberadamente inválido deve ser detectado como erro local.
   Se algum contrato não tiver equivalente público, registrar não verificado/quebra
   e a lacuna; não apagar asserções nem enfraquecer tipos para obter verde.
5. **Oracle e evidência integral.** Registrar executável/argv/cwd, ambiente permitido,
   UTC, exit/signal, stdout/stderr completos e grafos, sem filtrar diagnósticos.
   Classificar cada diagnóstico com path/posição/código/mensagem e origem local ou
   upstream; comparar conjuntos e cadeias de imports de 003, não só contagens.
   Preservar conteúdo e SHA-256 de fontes, configs, instrumentação, manifest/lock,
   declarações upstream relevantes e inventário instalado suficiente à reprodução.
   Corrigir erros próprios em revisão separada preservada, nunca patch/shim de
   dependências, `any`/casts que apaguem inferência, exclusões, skipLibCheck, versões
   antigas ou drivers de outros bancos. Exit0 do coletor não substitui o do tsc.
6. **Conclusão por superfície, sem promoção de gates.** Relatório distingue
   **verificado/não verificado**, versão/fixture e resultado para: instalação,
   compilação mínima, consumidor tipado nativo/candidato original/adaptado e runtime.
   É permitido import runtime e geração local de SQL **sem conectar Pool ou
   executar queries**; são opcionais e, se não executados, runtime fica não
   verificado. Registrar comandos/resultados reais separadamente de compilação.
   Se passar, concluir somente que remove o obstáculo **no probe desta RC**; não
   reclassificar a estável/G3, declarar suporte/release ou aprovar biblioteca.
   Se falhar, preservar blocker e limites sem mascarar incompatibilidades. Nenhum
   DB/HTTP, claim G4/RLS, consumidor instalado do produto ou benchmark é entregue.

## Checklist / Tasks

- [x] Reconfirmar registry/pins exatos e preservar metadata da RC/estáveis (AC1).
- [x] Preparar sandbox/env/runtime; executar install + ci normais estritos (AC2).
- [x] Copiar/conferir baseline 003 e compilar mínimos/Nest/consumidor (AC3–4).
- [x] Comparar candidata original; adaptar somente se necessário/documentado,
  preservando antes/depois e negativos completos (AC4).
- [x] Auditar diagnósticos/grafos/snapshots/exits e preservação (AC5).
- [x] Redigir conclusão por superfície, limites e File List real (AC6).
- [x] Conferir evidência fan-in raiz aplicável; registrar pendência se inválida.
- [x] Entregar InReview para QA independente; não autoaprovar ou marcar Done.

## Testing / Dev Notes

Probes são testes de dependências, não testes da biblioteca. Ausência de runtime,
install ou compilação executada não equivale a sucesso, zero erros ou skip verde.
Relatar alterações de API separadas de problemas upstream, com evidência, não
presumir que os 70 diagnósticos antigos persistem ou foram resolvidos por contagem.

Gates raiz `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: usar
fan-in vigente de `docs/implementation/evidence/003-005-wave-fan-in.json` **somente
se os hashes de todos os inputs relevantes ainda coincidirem**, incluindo fixes
posteriores de 004/005. Conferir runtime/comandos/exits; registrar resultado como
reutilizado, não executado por 006. Fan-in antigo não cobre source novo. Se houver
divergência, registrar pendência e solicitar execução serial pelo coordenador após
QA liberar os outputs. **Não rodar gates/cleanup que escrevam dist/.test-dist**
enquanto QA ocupa esses outputs. Gates raiz verdes não validam a RC.

Registrar hashes antes/depois de manifests/locks, source/configs/exports do produto
e documentos/evidências históricos usados, sem depender de Git. Mudança concorrente
de outro responsável deve ser reportada e delimitada, nunca revertida/atribuída ao
probe por suposição. Instrumentação e instalações ficam somente no sandbox novo.

## Ownership / Fora de escopo

Escrita de execução limitada à própria story, relatório e cinco evidências 006
listados abaixo. Não alterar 003/004/005, ADRs, README/compatibility, workspace,
manifests/locks/configs compartilhados, src, API/exports/peers/deps do produto ou
website. Sem DB, Docker, HTTP de aplicação, SQL executado, novos drivers, features,
pack/consumer do produto, adoção RC, publicação, push, PR ou escrita remota.
Registry/downloads e documentação públicos são consultas de aquisição/referência,
não autorização para servidor HTTP de aplicação. Não spawnar agentes neste spike.

## CodeRabbit Integration / QA limits

Sem Git neste diretório; CodeRabbit indisponível/não executado, sem instalar
integração ou declarar análise limpa. QA final independente deve revisar exports
públicos, mudanças de contrato, estriteza/negativos, reprodução e limites dos claims.
QA pode aprovar a investigação com falha técnica documentada; isso não aprova
compilação, RC como dependência de produto, estável G3, suporte ou segurança RLS.

## Validação de preparação — SM/PO

- [x] Autorização textual da RC exata e exceção limitada ao spike registradas.
- [x] Dependência 002; baseline 003 disponível sem dependência de lifecycle QA.
- [x] AC, negativos, ownership e resultados verificáveis/não verificados definidos.
- [x] Ready documental para investigação; sem execução, QA PASS ou aceite de produto.

## File List

Arquivos efetivamente criados/atualizados nesta story:
- `docs/stories/006-drizzle-rc5-validation.md`

- `docs/implementation/006-drizzle-rc5-validation.md`
- `docs/implementation/evidence/006-rc5-registry.json`
- `docs/implementation/evidence/006-rc5-fixtures.json`
- `docs/implementation/evidence/006-rc5-commands.jsonl`
- `docs/implementation/evidence/006-rc5-diagnostics.json`
- `docs/implementation/evidence/006-rc5-preservation.json`

## Dev Agent Record / QA Results

### Execução @dev — GPT-6.1 Sol — 2026-11-04

- Ready → InProgress ao iniciar; entrega InReview, sem agentes adicionais, QA próprio
  ou Done. Relatório: `docs/implementation/006-drizzle-rc5-validation.md`.
- Sandbox novo `.../opencode/006-rc5-B5Bl5x`, Node absoluto 26.13.0,
  darwin/arm64, npm 11.20.0, TS7 estável 7.0.2. Ambiente allowlist e configs npm
  vazios próprios/distintos. Fornecido/observado separados: somente observado tem
  `__CF_USER_TEXT_ENCODING=0x1F5:0x0:0x47`, origem/impacto não demonstrados.
- Registry 18:08:10.237Z–18:08:17.309Z: RC exata `1.0.0-rc.5`, estável Drizzle
  `0.45.4` apenas descoberta. Nest 12.3.3, pg/types-pg 8.23.1, TS 7.0.2,
  types-node 26.6.6, types-express 5.0.6, reflect-metadata 0.2.2, rxjs 7.8.2.
  Doze pins exatos, metadata/URLs/UTC/dist-tags/integrais e integridades salvos.
- `R04-install` e `R05-ci`: exit0, 125 pacotes cada, engines estritos e scripts
  habilitados; config efetiva conferida. Zero manifests com preinstall/install/
  postinstall. Manifest e lock próprios inalterados antes/depois respectivos.
- Vinte fontes/configs003 copiadas byte a byte antes do install; candidata final
  access + metadata original preservada. Mínimos root/node-postgres/driver:
  exit1, três TS2307 upstream/zero locais. Nest isolado: exit0.
- Consumidor original: três upstream + onze locais; candidata original: três
  upstream + dezenove locais, incluindo três TS2578, explicitamente falha.
  Mudanças públicas documentadas RQB v2/RC.5 separadas de bugs upstream.
- Adaptação documentada `adapted-v2/`: nativo/candidata exit1, três upstream/zero
  locais. Todos os asserts positivos e seis/nove directives originais preservados.
  Negativos finais: três upstream + 6/1/9 locais, inclusive TS2540 readonly;
  import inválido exit1 com somente um TS2307 local. Zero TS2578 final.
- Erros próprios preservados em revisão separada: transformação genérica incompleta
  de `adapted/` e oracle runtime que confundiu sentinel de tipo com `$client` real.
  Correções sem patch de dependência, cast, shim, supressão ou remoção de asserts.
- `R34-runtime-v2` exit0: imports públicos e geração SQL select/insert/relação,
  parâmetros conferidos; sem Pool construído/conectado, queries ou transações.
- Comparação completa com 003: set antigo de 70 diagnósticos não coincide com os
  três atuais; grafos/deltas e cadeias SingleStore preservados. Não significa
  “67 bugs corrigidos”, não desbloqueia G3 da estável ou aprova API/integração/RLS.
- Evidências integrais: vinte configs efetivos, 25 compiles/grafos incluindo cinco
  traces, snapshots das fontes, revisões/diffs, manifests/locks, declarações e
  inventário instalado. Comandos-pai/filhos e exits reais separados do coletor.
- Transcript final: 68 registros; `R38-final-documentary-validation` exit0 conferiu
  hashes, snapshots, preservação dos asserts/directives e InReview, sem QA próprio.
- Preservação antes/depois dos paths registrados sem diferenças na janela. Nenhum
  produto, root manifest/lock, deps/exports, src, outras stories/ADRs ou outputs
  compartilhados alterados por este worker; sem DB/Docker/HTTP de aplicação/remoto
  de escrita. CodeRabbit não executado, sem Git. RTK/devLoadAlwaysFiles ausentes.
- Fan-in raiz conferido, **não reutilizado**: um dos 17 hashes diverge em
  `packages/tenancy/tests/verification-corpus.test.ts`; 13 protegidos conferidos.
  Sem inferir origem. Gates raiz vigentes pendentes do coordenador, em execução
  serial após liberação de QA/remediação. Nenhum gate/cleanup raiz por 006.
- QA independente pendente. Compilação integral ainda FAIL upstream; investigação
  concluída para revisão, sem adoção RC, suporte, consumidor instalado ou G3/G4/G5.

### QA independente — Quinn (@qa) — 2026-11-04

Gate: PASS → docs/qa/gates/006-drizzle-rc5-validation.yml

- **PASS somente da investigação delimitada**, AC1–6 atendidos; nenhum finding
  acionável. Revisor distinto do autor do probe; **InReview → Done**.
- Review: `docs/qa/006-drizzle-rc5-validation-review.md`. Auditoria/evidência próprias:
  `docs/qa/evidence/006-independent-audit.py` e
  `docs/qa/evidence/006-independent-verification.json`.
- Conferidos 640 snapshots, 20 cópias byte a byte de 003, 68 comandos, 20 configs,
  diagnósticos/grafos de 25 compiles e 1.164 inputs de grafos. Positivos finais
  continuam **exit1, três upstream/zero locais**; negativos 6/1/9 locais preservados.
  Install/ci normais e runtime SQL-only exit0 não são compilação aprovada ou RLS.
- Fan-in antigo rejeitado corretamente; reutilizados logs completos008 e 32 inputs
  atuais coincidentes, lint/typecheck/test/build exit0, 179 testes históricos verdes
  do core independente. Sem reexecução de gates/probe, install ou outputs partilhados.
- Política atual: ADR0004 autoriza RC.5 exata para desenvolvimento/integração;
  ADR0005 aceita só as três tuplas TS2307 exatas. Não resta impedimento por esses
  três ao avanço integrado em story própria; demais verificações G3 **PENDING e
  obrigatórias**, G4/G5 sem waiver. Não é tsc PASS, suporte ou aprovação integrada.
  Corpo/saídas históricas006 preservados; texto probe-only não revoga os ADRs atuais.
- Duas falhas do instrumento QA e uma inspeção auxiliar falha foram corrigidas
  somente na própria instrumentação/consulta e registradas como **falha própria**;
  auditoria final exit0. Sem Git/CodeRabbit, DB/Docker, rede ou agentes adicionais.
- Reviewed Revision: digest determinístico dos bytes finais desta story em
  `reviewed_revision` do gate; entrada InReview identificada na evidência própria.
- Memória consultada: **sim**, briefing/handoff/query do projeto; reaproveitados
  resumo do coordenador e artefatos locais, sem investigação anterior adicional.

## Change Log

| Data | Versão | Alteração | Autor |
| --- | --- | --- | --- |
| 2026-11-04 | 1.0.0 | Story Ready para spike explicitamente autorizado de Drizzle 1.0.0-rc.5, sem adoção ou promoção de gates. | @sm/@po |
| 2026-11-04 | 1.0.1 | Ready → InProgress → InReview; spike RC exata executado, install/ci normais, mudanças documentadas e erros próprios preservados; três upstream residuais, fan-in raiz desatualizado e QA independente pendente. | @dev |
| 2026-11-04 | 1.0.2 | QA Gate PASS da investigação — Status: InReview → Done; evidência/proveniência auditadas, gates posteriores008 reutilizados; compilação RC exit1 preservada e política atual ADR0004/0005 delimitada, sem G3 integral/G4/G5 aprovados. | @qa |
