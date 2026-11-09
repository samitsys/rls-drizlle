# 018 — Registro de execução

## Escopo autorizado

Corrigir a fragilidade do claim de registro Nest exposto como provider, mantendo
registro único por aplicação, gates de lifecycle e isolamento entre contexts.
`WeakSet` não torna a identidade de um objeto transparente a `Proxy`.

## Baseline

- Checkout `main` inicialmente limpo; Node `v26.13.0`.
- `src/nest/module.ts` publica internamente CLAIM e compara sua identidade.
- Memória consultada: briefing e buscas de claim/registry; reaproveitados os limites
  da integração012 e da admissão ADR0010, conferidos no checkout.
- Documentação: grounded-docs, Nest custom providers e lifecycle; versão instalada
  a conferir pelo executor antes dos gates (manifest: common/core12.3.3).

## Execuções

| ID | Responsável | Motivo novo | Estado |
| --- | --- | --- | --- |
| P1 | SM/PO independente | Novo finding do usuário sem story correspondente; criar ACs e validar prontidão | Concluído: story018 Draft, GO condicionado ao desenho |
| A1 | Architect independente | Decidir encapsulamento privado sem enfraquecer identidade/lifecycle | Concluído: ADR0011, GO de desenho |
| D1 | Principal / Dev | Implementar ADR0011 e regressões do finding | Concluído para Review; diff --check0, sem gates pelo autor |
| A2 | Architect / finding | Factory único pode ocultar registro request-scoped quando outro registro válido já configura o registry | Concluído: ADR reserva eager primitiva, sem capacidade no DI |
| Q1 | QA independente | Código/testes novos do freeze D1; executar gates e revisar ACs | CONCERNS:1036/1036, lint0/typecheck1 exact4/build0; F1/F2 cobertura e C1 docs |
| D2 | Principal / finding | Fechar Q1-F1/F2 e C1 sem alterar produto | Concluído: matriz scope mista56 + negativos pre-bind12; fonte runtime intacta |
| Q2 | QA independente / finding | Revalidar F1/F2/C1 após mudança real nos testes | PASS DI/unidades:1080/1080, lint0/typecheck1 exact4/build0, cleanup; coletor reutilizado |
| C1 | Principal / coordenador | Fechar story após aprovação independente, sem rerun documental | Concluído: Review → Done, checklist/File List e docs reconciliados |

O coordenador é o único escritor deste registro. Gates executados somente pela QA.
P1/A1 tiveram leituras de paths inexistentes, falhas próprias de coleta; nenhum
teste de produto repetido. A1 reutilizou a documentação atual. Versões físicas
common/core12.3.3 e runtime26.13.0 conferidas pelo coordenador.

Reprodução baseline: recibo test existente verificado antes/depois, sem recompilar.
Proxy simples: TypeError de private member #state. Registry com receiver bindado
e claim ainda proxied: TENANT_NEST_BINDING_INVALID. Dois Pools inertes encerrados,
diretórios próprios confirmados ausentes; nenhum socket/SQL. Primeira tentativa
falhou antes de executar por import incorreto de packageRoot (falha própria);
segunda corrigiu somente a coleta. Raw retido no output da sessão.

Q1 teve três falhas próprias de instrumentação anteriores aos gates, documentadas
em `docs/qa/018-private-nest-registration.md`; nenhum teste de produto foi repetido
nesses preparos. Reexecução Q2 motivada exclusivamente pelos findings abertos e
delta real dos testes. Não há retrabalho de prompt registrado.
Dois patches documentais do coordenador tiveram contexto inválido e foram
corrigidos sem alteração de código ou reexecução de gates (falhas próprias).
Não alterar dependências, pipeline de tipos, executor SQL ou recursos externos.

## Resultado final

[QA Q2](../qa/018-private-nest-registration-q2.md): AC1–7 aceitos no escopo
DI/unidades. Freeze D2: `42c30cb5a56a1fac6780be6507e164b43b0a12dd3c391ad7a576ad17a80b7e39`.
Sem achado aberto, resíduos de teste ou mudança nas dependências/pipeline.
Typecheck continua native1/quatro TS2420 admitidos e emissão native2: não TSC PASS.
Não há nova garantia SQL/RLS/HTTP ou validação do tarball anterior para este delta.
Sem commit/push/PR/publicação. Memória consultada: sim — integração012 e ADR0010.
Documentação consultada: Nest common/core12.3.3, providers/lifecycle/Reflector.
