# Story015 — FINAL de autoria R: runtime e Nest

Data: 05/11/2026. Estado: **AUTHORING_FINAL_QA_PENDING**.
Worktree exclusiva: `/Users/satanare/.local/share/opencode/worktree/a98b0a/rls-context`.
Contrato aplicado: ADR0009 e `docs/implementation/015-context-design.md`, lidos integralmente,
com a story015 `InProgress`. Nenhum status/checklist da story foi alterado por R.

## Entrega de código

- Root: `defineRlsContext`, dimensões/perfis e aliases tipados, união discriminada de
  resolução e erros `CONTEXT_*`. Root continua sem import runtime Drizzle/Nest/pg.
- `context/config.ts`: captura estrutural own/data/enumerable, campos exatos,
  mapas plain/null, arrays densas, método por data descriptor no objeto/prototype,
  nomes/GUCs/perfis/budgets de bootstrap e snapshots próprios frozen. Recursos,
  principal, candidates e instância do authorizer não são congelados.
- `context/values.ts`: text contextual em bytes/well-formed, UUID canônico,
  UUID[] distinto/ordenado, cardinalidade, regras de vazio/presença e serialização
  fechada. `assertContextBudget(serializedBytes, resolutionBytes)` é helper privado
  para exercitar também tetos compostos mascarados por limites individuais.
- `context/context-scope.ts`: único primitive ALS/authorization frame, com os
  adapters contextual e legado. A resolução contextual é capturada antes de acquire;
  profile deve coincidir e valores não são mesclados com candidates. Rejeição do
  authorizer contextual vira erro estático sem raw cause.
- `tenant-scope.ts`: adapter legado conserva `{tenantId}`, códigos TENANT,
  rejeição original do authorizer e own getter escalar de resolução lido uma vez.
  Text/GUC legados não recebem os tetos novos; demais capturas estruturais são
  fechadas. Nenhum fallback contextual para o modo legado.
- `/drizzle`: dois factories públicos e **um** engine/observer/lease/manager.
  Manager foi generalizado somente em metadata. Nome privado `set-tenant`,
  savepoints/stack/drain, COMMIT incerto e canais de erros reais são preservados.
  `lease.ts` e a implementação de `ActiveClientObserver` não foram editados.
- Preflight parametrizado de todas as keys, ordenadas pelos nomes lógicos, antes
  do primeiro setter LOCAL. Ausência/vazio placeholder são aceitos; residual não é
  removido com RESET. Cada SELECT verifica command, rowCount, rows/fields e alias;
  setter também exige valor idêntico. Guard de health entre consultas usa o controle
  existente. O callback só é chamado pelo manager após setup completo.
- `/nest`: `forContext`/`forContextAsync`, `AsyncContextTenancyOptions` e
  `CONTEXT_DATABASE`, com captura comum aos factories. Os quatro modos usam o
  mesmo Registry/claim, recusam mistura/duplicação e exportam somente o token do
  modo selecionado. Gates de bootstrap/close e Pool consumer-owned permanecem.

Não foram adicionados driver, logger, cache, bypass, retry, cancelamento SQL,
interceptação Drizzle, opções de limite ou outro lifecycle. As assertions internas
restauram os literais no limite já validado/copiado ou representam referências
opacas; os contratos públicos preservam D/P/R, TResult e metadata por profile,
sem `any` explícito, supressões ou relaxamento de flags.

## Arquivos efetivamente escritos e SHA-256

Hashes coletados por `shasum -a 256`, sem compilar/executar o produto. Esta tabela
contém os quinze arquivos source R; o próprio relatório é o décimo sexto arquivo
escrito e não inclui hash autorreferente.

| Path | SHA-256 |
| --- | --- |
| `packages/tenancy/src/contracts.ts` | `48696359b4915917e08da1574e4443d43f381c95df94b87056010052447b7021` |
| `packages/tenancy/src/errors.ts` | `be3b2e85c359d3af861d0354a254cc5c1b1f50e430fd968c3a6b1936cf2adef3` |
| `packages/tenancy/src/index.ts` | `ba38813d72c15391d1cc5ad0b17bc89f8e97450dbab33ffd12cab006b7492fb4` |
| `packages/tenancy/src/context/tenant-scope.ts` | `7d2ca1aefc4e7dd23d253b35deb0094fea143bbc667c35a551b77ee200177222` |
| `packages/tenancy/src/context/config.ts` | `1e9b6b923e0212b4da2bbbfd23695e6cc57cb532bec40e1a89cb0070c4423d26` |
| `packages/tenancy/src/context/values.ts` | `a12fa16e6a6988b30cc5d0286ae96ec3b7fe819259c88000eedb270ae43fd3e3` |
| `packages/tenancy/src/context/context-scope.ts` | `2e20bb51f01d92564a535b689622e132855f499c27712f7023637d387c041986` |
| `packages/tenancy/src/drizzle/contracts.ts` | `cce700c7ee2a21591c7c7cf5bb0e22f577014784fc64a491f7e1bd9c16a2964d` |
| `packages/tenancy/src/drizzle/executor.ts` | `4c623abe8cb17de1f865c2735eb16ca1bc6d3a6e81c48ac55bb58d1d3f3f1e08` |
| `packages/tenancy/src/drizzle/transaction.ts` | `a7d934f838e1e254bbfbd2b13cb332b191a38f85969a6b5948eb9e0794a57ebe` |
| `packages/tenancy/src/drizzle/index.ts` | `d7dfd72e06a53b359ca225ff9391306c3044a33d8f6938d9f532d87484a82ad9` |
| `packages/tenancy/src/nest/contracts.ts` | `8386cd3022bf73bd048d582e2128bcaa957eaf3b8c5e4b5cfd48fac639815337` |
| `packages/tenancy/src/nest/module.ts` | `1874a100d12c6fb6616d87fdf0dbe36800c91555bce15fad4a0842cb12654e1a` |
| `packages/tenancy/src/nest/tokens.ts` | `9085dad82826eba7c177af75688ec3af7cb63c091ec55b64afb15267b768959e` |
| `packages/tenancy/src/nest/index.ts` | `ad2e4070f0369e6fb3e9909e6b41ee2e0cfac06b48cd33f3486715a8002a214e` |

Nenhum teste, fixture, runner, manifest/lock, ADR/spec, story, registro ou documento
compartilhado foi editado por R. Não houve acesso à árvore de origem.

## Validação pendente e limites da entrega

**Zero gates, build, typecheck, testes, install ou PostgreSQL nesta execução.**
A leitura de testes existentes e inspeção estática autoral não são QA nem prova de
tipagem/inferência, compatibilidade ou isolamento. Não há aprovação própria.

T/QA ainda precisam exercitar a matriz do desenho015, especialmente:

1. Limites e limite+1; own undefined/extras/accessors/symbols/prototypes, arrays
   esparsas, traps, classes de authorizer e mutações entre awaits.
2. Inferência D/P/R e narrowing dos perfis, arrays readonly, required/optional,
   TResult e query/returning/raw/prepared/relations; negativos sem broadening.
3. Códigos de ausência/vazio, profile mismatch, spoofing e rejeição privada
   contextual; getter/rejeição/validação textual legados positivos preservados.
4. Todas as keys no preflight, inclusive fora do perfil/omitidas; ACK inválido,
   falha em setters intermediários/último, zero callback e canais reais de cleanup.
5. Nest sync/async dos dois modos, imports/inject, mistura/duplicate, bootstrap,
   close, contextos independentes e nenhuma chamada automática a Pool.end.
6. PostgreSQL real/role efetiva, CRUD/upsert/raw/prepared/relations, A/B e
   principal-only, UUID[] vazio/ausente, PID/reuse/rollback/discard e concorrência.
7. Mesmo pacote instalado/exports/root-only/Nest/SQL/HTTP/CLI/exemplo da017.

QA executará os gates combinados após o freeze R/D/T/I, não uma rodada adicional
por esta autoria. G3 continua **nativo1/exatas7**, não tsc PASS; novos diagnósticos
bloqueiam. G4/G5 permanecem sem waiver. Pins e flags não foram alterados.

Não foi identificada uma decisão nova que exija reabrir ADR0009. Isso não afirma
ausência de defeitos: compilação, execução, testes e revisão independente ainda
podem produzir findings. TOCTOU/revogação, handles retidos/SQL hostil, autenticação,
membership e segurança de Pool/roles/policies continuam fora da autoridade desta
implementação, conforme o desenho.

## Execuções e memória

- **Uma autoria R**, motivo: despacho de implementação real da015 InProgress;
  source e relatório somente na allowlist, sem subagentes.
- **Uma coleta SHA-256** dos quinze sources, motivo: provenance do freeze autoral;
  não é gate. Nenhuma repetição de teste ou recurso de teste criado; portanto não
  há cleanup de PG/Pool/container/HTTP pendente desta execução.
- Falhas próprias de leitura/instrumentação: `RTK.md` e os três paths
  `docs/framework/*` da skill não existem; busca local não encontrou os fallbacks.
  Não são findings de produto e não motivaram execução/replay de testes.

**Memória consultada: sim** — reaproveitados o resumo do coordenador e o desenho
congelado; briefing/listagem read-only confirmaram outras frentes ativas. Nenhum
handoff alheio foi consumido. Consulta mínima `decisions/` para ADR0009/015 não
retornou página; não houve redescoberta/busca ampliada de histórico ou mudança de
decisão com base em memória. O resumo recebido das011/012/013 e waiver foi tratado
como contexto, não evidência executada desta entrega.

Critério de parada: autoria source R completa dentro da allowlist, hashes e
pendências entregues ao coordenador para fan-in/freeze combinado e QA independente.
