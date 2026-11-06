# Plano de verificação — Story 002

Escopo: bootstrap privado e núcleo interno de autorização/contexto, independente
da referência e sem integração ORM/HTTP/SQL. Não é evidência de isolamento RLS ou
de compatibilidade NestJS/Drizzle.

## Antes do código

1. Story Ready e decisão arquitetural pontual sobre recorte/workspace.
2. Preservar o lock raiz vazio e hashes do website, auditoria e regras existentes.
3. Selecionar Node26.13.0; ferramentas concretas consultadas em 04/11/2026:
   TypeScript7.0.2, @types/node26.6.6 e oxlint1.91.0. Sem downgrade, RC ou
   skipLibCheck. Somente devDependencies de tooling nesta unidade.

## Gates reais

- `npm run lint`: linter de TypeScript nos arquivos novos, erros/warnings bloqueiam.
- `npm run typecheck`: fonte e testes com strict/skipLibCheck=false; casos negativos
  reais usam @ts-expect-error e devem falhar se deixarem de rejeitar entradas erradas.
- `npm test`: compila a suíte e executa node:test; não usa probes históricos como
  substitutos de testes do núcleo implementado.
- `npm run build`: emite ESM/declarations para o pacote privado, sem publicá-lo.
- Repetir os quatro gates após `npm ci --engine-strict` e executar audit; um resultado
  de dependências/dev tool não aprova segurança de produto ou SQL.

## Casos mínimos

| Fronteira | Provas exigidas |
| --- | --- |
| Configuração | Authorizer ausente/inválido e tipo de tenant inválido recusados. |
| Access | Entrada ausente, ID ausente/empty/whitespace/NUL e principal nullish recusados antes de authorize/work. |
| Autorização | Await efetivo; null nega; throw/reject propagam; resultado inválido nunca vira fallback ao candidato. |
| Canonicalização | Callback recebe retorno canônico copiado/frozen; input externo não é mutado/congelado; TEXT não é normalizado; UUID canônico validado. |
| Scope | Frame cobre authorizing; reentrada no authorizer e callback é recusada; descendente fechado não pode iniciar novo trabalho pelo mesmo scope. |
| Concorrência | A/B com barreira sobreposta e execuções sucessivas independentes; nenhuma flag global bloqueia ingressos legítimos. |
| Erros e limpeza | Identidade do erro original preservada; próximo ingresso continua utilizável após sucesso, negação e falha. |
| Instâncias | Dois scopes independentes não compartilham store; não implica coordenação automática de duas cópias no mesmo app. |
| Privacidade | Erros próprios não contêm IDs/principal; sem logs automáticos. Erros externos não são sanitizados por mágica. |
| Superfície | Barrel não exporta scope/run/setter/bypass/cliente DB; pacote privado não oferece executor fictício ou claims de SQL. |

## Limites bloqueantes preservados

G3 refere-se à futura integração/artefato Drizzle: seus 70 diagnósticos upstream
reproduzidos não são corrigidos por esta story nem ignorados por não importar ORM
no núcleo. Authorizer é parte confiável da aplicação; este núcleo não autentica
JWT/HTTP, não faz membership sozinho e não revoga tarefas/handles nativos.

## Evidência após execução

Registrar comandos, ambiente, resultados e limitações no Dev Agent Record da story
e em `docs/implementation/evidence/002-*`. Não marcar testes como passados antes
de executá-los. Revisão independente do código antecede conclusão da unidade.

Baseline anterior às correções de QA: instalação normal e ci engine-strict, lint/typecheck/
test/build exit0 antes/depois de ci, **58 testes sem skips**, oito controles
negativos de tipos confirmados, graph sem ORM e export map restrito. Saídas
integrais nos JSONs `002-gates-clean`, `002-ci`, `002-types-and-exports` e
`002-dependencies`; não equivalem a testes de SQL/HTTP/consumidor empacotado.

Após M01/M02: nova instalação `npm ci --engine-strict --no-fund` e quatro gates
exit0, **67 testes passaram**, sem falhas/cancelados/skips/todo. As três regressões
de tooling usam fixtures descartáveis: remoção/renomeação de suíte, zero suítes
runtime, remoção de módulo/JS/declarations/maps e recusa de symlinks/target livre.
Os demais casos novos cobrem snapshot de principal, getter único da resolução,
reentrada após await, cleanup de resolução inválida e erro síncrono, estado de B
após erro de A e canários para os seis códigos. Evidência atual:
`002-qa-fixes-gates.json` e `002-qa-fixes-clean.json`. Uma tentativa anterior com
erro de sintaxe do teste está preservada em `002-qa-fixes-initial.json`; não é
resultado da versão corrigida. Registry reconfirmado em
`002-tooling-registry-reconfirmation.json`, sem retroagir essa consulta à instalação
inicial. Lock, versões/integridades e nove paths protegidos conferidos novamente.
