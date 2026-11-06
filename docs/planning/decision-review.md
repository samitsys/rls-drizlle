# Incorporação da revisão independente — Etapa 2

Data: 04/11/2026. Este registro é decisão técnica do planejamento, não aprovação
de segurança ou execução dos aceites futuros. A revisão original é preservada em
[security-review.md](security-review.md); seu status histórico não é reescrito.

## Correções incorporadas

| Finding | Resposta no desenho consolidado | Evidência e trabalho ainda necessário |
| --- | --- | --- |
| SEC-01: vínculo autorização→tx | `TenantAuthorizer` obrigatório, async e aguardado por chamada externa; null/throw/reject/retorno inválido não autorizam. Callback recebe metadata canônica read-only. Sem `run(string)` ou autorização ambiente. | Architecture §§5–6; testes AUTH/HTTP ainda precisam da implementação. |
| SEC-02: ALS/root/raw | API entrega tx nativo, não intercepta root. Raw confiável e GUC manipulável permanecem limites explícitos. | Probe PostgreSQL confirma mesmo PID/raw/relações/prepared e dois controles negativos de GUC/root; produto não exercitado. |
| SEC-03: chave/tipos | `app.tenant_id`, override de instalação imutável, gramática lowercase e tenantIdType explícito; runtime/inventário/DDL/doctor concordam. | TEXT executado upstream; UUID/config drift e validação de tipo/canonicalização ainda são aceites de produto. |
| SEC-04: writes | Campo tenant explícito a partir da metadata autorizada; nenhum rewrite ou injeção. WITH CHECK e constraints reais. | Probe cobre CRUD, mismatch, bulk e upsert próprio TEXT; perfil completo UUID/upsert/NULL ainda obrigatório. |
| SEC-05: privilégios recuperáveis | Perfil runtime dedicado e não owner, sem caminhos de membership/SET ROLE que recuperem admin/bypass; FORCE não legitima ownership. | Probe confirma login direto e flags/owner simples. Matriz negativa de memberships/definer ainda precisa de suíte própria. |
| SEC-06: reentrada | Frame privado desde authorizing; reentrada A→A/A→B rejeitada antes de novo authorizer/tx. Nested só pelo tx nativo no mesmo tenant. | Savepoint upstream passou; guard da biblioteca ainda não existe. |
| SEC-07: lifetime | Fechar frame barra novas chamadas próprias, não revoga tx/builders/closures; consumidor deve aguardar todo trabalho. | Escape é aceito pelos tipos nativos; caracterização runtime futura e documentação de uso proibido são obrigatórias. |
| SEC-08: pool/falhas | Preflight recusa qualquer GUC não vazio antes do setter. Sem RESET de sessão, retry automático ou promessa de cancelamento HTTP. Commit com resposta perdida pode ser indeterminado. | Probe confirma persistência de sessão, reuse pool1/2 e statement_timeout. Preflight/rollback falho/perda de conexão são aceites futuros bloqueantes. |
| SEC-09: inventário/CLI | Inventário independente do SQL, universo físico explícito e status inconclusivo/unsupported; check offline não certifica DB; doctor não prova writes. | Contratos e testes definidos no plano; CLI não implementada/executada. |
| SEC-10: privacidade/argv | Nenhum logging/serialização automático de erro/SQL/access pelo core; erro externo não é seguro para response. CLI estrito, sem conexão em erro de uso ou geração. | Testes com sentinelas, falhas parciais e erros aninhados permanecem obrigatórios. |
| SEC-11: compatibilidade | ESM/pg escolhidos para desenho, latest estáveis mantidas; G3 explicitamente bloqueado. | TS7/TS6 reproduziram 70 erros upstream; nenhum contorno permitido demonstrado. Bloqueio não é considerado resolvido. |
| SEC-12: schema/objetos | Templates limitados a TEXT/UUID e tabelas regulares; FK/unique deliberadas, views/definer/collations fora da promessa genérica. | FK composta usada na fixture; não prova todos os schemas, triggers, constraints e objetos custom. |

“Incorporado no desenho” significa requisito/limite especificado. Nenhuma linha
fecha um teste de produto ou autoriza anunciar a garantia correspondente.

## Revisão arquitetural AR e resolução no desenho

O parecer histórico [architecture-review.md](architecture-review.md) encontrou
seis concerns. Resposta técnica, sem apagar o histórico ou fechar testes de produto:

| Finding | Resolução adotada | Aceite que permanece futuro |
| --- | --- | --- |
| AR-01 — ownership/cleanup | D11: Pool+schema, pool.connect, drizzle(client) público, finally externo inclui BEGIN; sucesso libera e qualquer erro descarta; primário capturado e agregado se rollback/cleanup também falha. | Testes de falha reais/controlados, lease/release contados e estado indeterminado de commit; G3 continua bloqueado. |
| AR-02 — cache no DB fornecido | Não receber DB/factory arbitrário. Construção controlada sem result cache/logger; query cache opt-in fora do contrato. | Controle de cache A/B e proibição documentada antes de suporte; cache tenant-aware exige lane futura. |
| AR-03 — assinaturas | Arquitetura §5 é contrato-alvo; access.tenantId e callback(tx, tenant). Fixture atualizada S35–S40 preserva zero diagnóstico local, rejeita mutation e mantém 70 erros upstream. Exemplo security é histórico/ilustrativo, não assinatura canônica. | Consumer integral exit0 e semântica de canônico/mutação runtime na biblioteca. |
| AR-04 — contexto | Fluxo começa com access explícito, frame authorizing e authorizer; sem getter público no núcleo, só metadata canônica do callback. | Primeira chamada sem ALS funciona; herança/reentry/closed e paralelismo testados. |
| AR-05 — DI | Um registro/executor por aplicação no boundary suportado, authorizer singleton; sem promessa de coordenar cópias físicas independentes, multibancos ou request-scoped. | Casos de DI/import duplicado/apps independentes e limites de cópias físicas. |
| AR-06 — doctor | Somente catálogo/read-only e probes de leitura opt-in em sessão dedicada READ ONLY; sem DDL/DML/seed/funções arbitrárias. | Contract tests e SQL de diagnóstico real; writes só no harness descartável. |

### Alternativas não escolhidas

- Facade contextual como acesso inicial padrão: adiada por complexidade de
  lifetime/DI e ausência de necessidade demonstrada. Se adicionada, só expõe o
  mesmo tx e jamais faz fallback root.
- Interceptação transparente e injeção de tenant nos builders: não adotadas por
  falta de cobertura pública demonstrada e pelo risco de esconder escapes.
- Auth framework incorporado: não adotado; a aplicação fornece a decisão de acesso,
  mas a lib torna obrigatório aguardar essa decisão antes da tx.
- Saneamento de sessão com RESET na saída: não adotado como garantia, pois LOCAL
  restaura setting anterior e a API nativa não controla todo SQL confiável.
- Downgrade/RC/skipLibCheck/ambient shim: não adotados para transformar falha strict
  em compatibilidade declarada.
- Segundo build CJS, drivers universais e pacotes por componente: adiados; aumentam
  superfície/lanes sem requisito comprovado.

## Validação humana e limites de autoridade

O usuário escolheu a direção de maior robustez após a comparação e autorizou
continuar e concluir os blocos de planejamento sem novas perguntas. A direção A
é a base dessa proposta; escolhas detalhadas são decisões técnicas propostas,
não aceite humano individual de todos os contratos ou de release.

Nome/escopo npm, licença própria, mantenedores e qualquer publicação continuam
dependentes de decisão/autorização humana em etapa de release. Não são inferidos
nem necessários para concluir o desenho. Os gates de produto permanecem distintos
do gate documental da Etapa 2.
