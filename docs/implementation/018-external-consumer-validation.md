# 018 — Validação no consumidor consumidor NestJS externo

## Autorização e escopo

Pedido atual: “faça”, após a proposta de validar o novo pacote instalado no
consumidor NestJS externo, bootstrap com Observe e fluxo HTTP/RLS antes da atualização.
Classe A, complexidade moderada de validação; sem nova arquitetura ou funcionalidade.
Reutilizar story018/ADR0011 e QA Q2, sem repetir seus1080 testes ou gates da lib.

## Baseline inspecionada

- consumidor NestJS externo: `apps/api` resolve o tgz vendor08d00b5a, sem overlay/lock gerenciado.
- common/core12.3.3, Observe0.3.22, pg8.23.1, DrizzleRC.5, Vitest4.1.12.
- `AppModule` mantém `skipInstrumentation:isRlsClaim`; não remover do checkout
  sem necessidade para esta validação. O novo pacote já não emite esse provider.
- Há alterações alheias em auth, Identity, contracts e migration [migração de autenticação omitida];
  preservar integralmente e testar um snapshot identificado, sem reverter nada.
- Harness atual cria DB descartável, mas altera senhas de roles globais e fixa
  localhost55433. Proibido executá-lo no servidor compartilhado existente.

## Estratégia de execução

1. QA independente verifica receipt build Q2 e empacota o artefato já emitido,
   sem reconstruir a lib ou usar seus fontes no runtime consumidor.
2. Snapshot próprio do consumidor com dependências já instaladas, tgz extraído
   e peers efetivos do consumidor NestJS externo; não executar pnpm install no checkout compartilhado.
3. PostgreSQL18.6 em container local exclusivo, imagem já disponível, tmpfs,
   porta loopback efêmera e ownership explícito. Somente no snapshot, substituir
   o endereço fixo do harness pelo endpoint exclusivo; migrations existentes
   aplicadas somente nos DBs descartáveis desse container.
4. Sem `.env`/credenciais pessoais. Observe instrumenta, mas sem exportação
   externa: collector local/credenciais ausentes. Testar também bootstrap sem o
   predicado de workaround, somente no snapshot, sem reduzir a instrumentação.
5. Gates do consumidor e testes existentes focados em bootstrap/HTTP/RLS uma
   vez. Falhas de WIP alheio devem ser separadas de regressões da biblioteca;
   não corrigir autenticação, contracts, migrations ou flags fora do escopo.
6. Somente após evidência favorável, atualização local pelo sync gerenciado
   existente, preservando vendor/manifest/lockfile e sem reiniciar app alheia.
   Falha de compatibilidade mantém a instalação atual.

## Execuções

| ID | Responsável | Motivo | Estado |
| --- | --- | --- | --- |
| V0 | Principal | Conferir resolução real, instruções e segurança do harness | Concluído; uma coleta CJS/import-only corrigida sem executar produto |
| V1 | QA independente | Evidência nova do artefato018 no consumidor real, Observe e PG | FAIL: registry congelado viola invariantes do Proxy Observe; não promover |
| V2 | Principal | Reconciliar finding/limites e preservar instalação real | Concluído documentalmente; sem novos testes ou sync |
| W1 | SM/PO | Formalizar correção do finding F1 já autorizada por “aplique” | Concluído: story019, GO da proposta aprovada |
| W2 | Principal / Dev | Corrigir descritores e regressão do finding real F1 | Concluído para QA: accessors e wrappers get; sem gates pelo autor |
| W3 | QA independente / finding | Gates do código019 e artefato novo no Observe/consumidor externo real | PASS AC1–5:1085 lib,84 integração,3 variante Observe A/B/A; F1 fechado |
| W4 | Principal / coordenador | Instalar localmente só após QA e verificar58 hashes | Concluído: sync0/import0,58 hashes iguais ao tgz019, inputs preservados e lock ausente |
| W5 | Principal / coordenador | Fechar019 após QA e promoção comprovadas, sem repetir gates | Concluído documentalmente; Review → Done |

Preflight W4 recusou a primeira tentativa ANTES do sync: mudança externa no
package.json raiz do consumidor NestJS externo adicionou quatro scripts opt-in `qa:conventions`.
Os outros160 inputs do consumidor, manifest API/deps/lock não mudaram. Diff e
instruções de QA novas foram lidos; não há commit/push/index ou aprovação do WIP
alheio nesta instalação ignorada. Admitir somente esse hash exato revisado, sem
afrouxar o guard para alterações de runtime; comparar antes/depois novamente.
É reconciliação de mudança concorrente, não regressão do produto ou rerun de gates.

## Remediação autorizada posterior

Usuário aprovou getters readonly para funções estáveis em closure, mantendo freeze
de registry e executores legacy/context. Criar story corretiva019 sem reabrir nem
reescrever o aceite histórico018. Regressão deve envolver métodos no get, não só
proxy vazio; compatibilidade Observe real e pacote consumidor continuam obrigatórios.
Sem novo pin/API/SQL ou mudança no WIP consumidor externo. Reutilizar coletores V1 corrigidos;
PATH do tsgolint deve ser resolvido antes do próximo lint, não repetir sua falha.

## Resultado V1 — histórico

[QA consumidor](../qa/018-external-consumer-validation.md): 180 unitários +1 contrato
e82 integrações aprovados no snapshot identificado. Os dois testes de bootstrap
não concluíram; variante sem workaround0/2, ambos os comandos native1. Typecheck
e build do consumidor passaram; não ampliam a classificação dos tipos da lib.
Lint API NOT_VERIFIED por montagem de PATH/tsgolint da QA, não finding de produto.
Não reconstruir snapshot de WIP já alterado só para repetir este check pendente.

Finding F1: Observe0.3.22 devolve wrappers de métodos no trap get. `reserve` é uma
data property frozen/não configurável do registry018, logo JavaScript exige que o
proxy devolva exatamente a função original e lança TypeError. Os proxies simples
da Q2 não exercitavam essa substituição. Falha no bootstrap, não evidência de leak
RLS. Necessária correção adicional e nova validação focal antes de qualquer sync.

Tarball testado SHA256:
`7ccb62f74bf3ff0bc25f3c53f73ba0648f5240a8ca1ab77ae24c1515def0a3f5`.
Nenhuma mudança no consumidor NestJS externo real por esta execução; vendor08d00b5a preservado.
Mudanças concorrentes externas de auth/Identity foram observadas e não revertidas.
Container/rede/tmpfs/snapshot/filhos/sockets próprios removidos e ausência verificada.
Falhas próprias: V0 coleta import-only; V1 npm path inicial corrigido antes dos
testes e PATH/tsgolint no lint pendente. Sem retrabalho de prompt; nenhum teste da
lib repetido. Variante sem workaround foi cenário novo, não rerun dos82 aprovados.

Documentação grounded-docs: Nest custom providers/lifecycle/Reflector da tarefa
atual e SDK Observe (`docs.nestjs.com/observability/sdk`), conferido contra0.3.22.
Memória consultada: sim — integração012/ADR0010 e histórico consumidor NestJS externo nos escopos
`Nortrez/rls-drizzle` e `escopo do consumidor externo`.

Coordenador único escritor deste registro. Sem deploy, commit/push, publicação,
alteração do banco compartilhado, novas credenciais ou telemetria remota.

## Resultado vigente — correção019 e sync local concluídos

[QA019](../qa/019-observe-method-accessors.md): F1 fechado no novo artefato,
1085/1085 da lib e180 units+1 contrato+84 integrações+3 variante no consumidor.
Observe0.3.22 real sem workaround: HTTP autenticado A/B/A200 pela mesma facade
instrumentada, poolmax1, GUCs ausentes após chamadas; PG/roles/cleanup próprios.
Typecheck lib continua native1/exatas4 TS2420; emissão conditioned native2, não TSC PASS.

Promoção concluída via `node scripts/rls-drizzle-dev.mjs sync --lib ...` no consumidor NestJS externo;
é o pipeline gerenciado existente, sem bypass/novo instalador. Ele recompila um
snapshot próprio para admissão e verificou-se depois58/58 outputs idênticos ao tgz
QA `eac4c42926f1bd2125a3f322b83b10afdbdbbdc8517f5c5668f7641bb7c70d49`.
Um processo separado importou `/nest` com exit0. Original preservado pelo manager,
lock/snapshot/filhos efêmeros removidos; somente geração durável intencional retida.
Os161 inputs conferidos permaneceram iguais durante o sync, incluindo o manifest
raiz administrativo revisto; não houve mudança de auth/app/vendor/manifest/lock
pela execução. Não se reivindica aprovação do WIP de convenções de outra frente.

Raws da promoção: `docs/qa/evidence/019-observe-method-accessors/promotion-2/`.
Api não reiniciada: processos existentes mantêm seus módulos em memória; novo
start usa a instalação corrigida. Reinstall pode substituir overlay pelo vendor
antigo, conforme o contrato existente do consumidor NestJS externo; não é atualização de release/CI.

W3 teve três ajustes próprios de preflight, registrados na QA019, sem repetir
gates. W4 teve uma parada correta por mudança administrativa concorrente, antes
de qualquer sync; revisão do diff e novo preflight não repetiram testes de produto.
Nenhum retrabalho de prompt. Checkpoints finais somente hashes/diff, sem rerun.
