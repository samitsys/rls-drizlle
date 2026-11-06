# 004 — Harness PostgreSQL privado

Estado: **InReview**; remediação dos três pares residuais conhecidos comprovada,
revisão independente e fan-in pendentes. Não há aprovação de QA.
G3/G4/G5 continuam não aprovados. Não há policy RLS, executor de produto ou driver JS.

## Execução e fronteira

```bash
env PATH=/Users/satanare/.nvm/versions/node/v26.13.0/bin:/usr/local/bin:/usr/bin:/bin npm test
env PATH=/Users/satanare/.nvm/versions/node/v26.13.0/bin:/usr/local/bin:/usr/bin:/bin npm run test:harness --workspace=packages/tenancy
```

O CLI não aceita endpoint, URL, SQL, container ou rede de entrada. A lane Docker
é explícita; daemon/imagem ausentes são erro, não skip. Somente macOS + socket
local Docker Desktop verificado são suportados por este recorte. Não se promete
Linux/CI remoto. Docker usa config temporária vazia e env por allowlist; `.env`,
config Docker pessoal e `PG*`/`NODE_OPTIONS`/overrides Docker herdados não entram
nos filhos. `psql` é da imagem, com TCP interno e login direto, não driver host.

Imagem fixada ao content ID local e RepoDigest reconfirmados:
`sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5`.
Tag observada `postgres:18.6-alpine`, PostgreSQL **18.6**, `linux/arm64`, engine
**29.6.1**. `--pull=never`; dados tmpfs em `/var/lib/postgresql`, PGDATA PG18 em
`/var/lib/postgresql/18/docker`. Nenhum bind/volume/socket do host no container.

Limites: subprocesso **10s**, readiness monotônica **45s** (opção privada entre
1 e 120000ms), cada comando cleanup **20s**, saída combinada stdout/stderr
**1MiB**; TERM seguido de KILL do **filho CLI** após 500ms. KILL do processo do
harness/host/daemon não tem garantia de teardown. Lane negativa filha tem deadline
120s e envia TERM para permitir finally, nunca KILL do processo dono do DB.

O endpoint privado é entregue por `fixture.endpoint()` apenas após inspect,
durante o lifetime de `executeFixture`. Não é export do pacote. Retenção de senha
ou endpoint não estende esse lifetime. Evidências omitem token de ownership,
senhas, dataset/sentinelas, SQL, env, argv privado e inspect bruto.

## Provas delimitadas

- Unitários controlam adapter Docker; negativos não inspecionam/mutam recursos
  alheios. Conferem zero query/remove no destino recusado, reconciliação de resposta
  perdida por intenção exata, roles inseguras, oracle inválido, deadline, falhas
  parciais, cancelamento, erro primário+cleanup e redação. Filhos Node reais provam
  limite de saída e término aguardado, inclusive TERM-resistant com barreira.
- Lane real: duas fixtures A/B/C de três tuplas próprias cada, barreira de chegada,
  IDs/portas/senhas distintos; oracle do segundo após teardown do primeiro.
  Oracle admin compara tuplas completas com expectativa gerada antes de ler runtime;
  INSERT deliberado próprio é detectado, sem converter falhas normais em sucesso.
- App TCP: `session_user=current_user=fixture_app`, sem superuser, bypass,
  memberships, ownership ou grants de escrita. Admin separado para setup/oracle.
- Filhos reais de setup-failure/SIGINT/SIGTERM: exits 1/130/143, cleanup próprio
  e ausência novamente consultada por IDs pelo pai. Não comprovam cancelamento SQL
  de produto: container descartável é removido depois de encerrar/aguardar Docker CLI.

## Falhas de desenvolvimento e bloqueador na entrega inicial

Tentativas anteriores são preservadas, não substituídas por PASS posterior:

1. Primeira lane falhou antes de SQL: Docker `create` ainda apresenta `NetworkID`
   vazio, apesar de `HostConfig.NetworkMode` já fixar o ID da rede. O check inicial
   recusou também cleanup. O relatório inicial não preservou IDs dos dois runs.
   **Na entrega inicial, não foi possível comprovar ausência/remediar esses recursos.**
2. Segunda tentativa reproduziu a recusa e preservou dois pares exatos. Esses pares
   nunca iniciados foram revalidados por IDs, imagem, labels/token correspondente,
   nomes, rede, mounts e binding; removidos container→rede e ausência confirmada.
   Os IDs e a remediação constam em `004-harness-negative-controls.json`.
3. Terceira tentativa já provou sobreposição/oracle e cleanup dos dois runs normais,
   mas a espera por sinal baseada apenas em Promise não mantinha o event loop ativo
   no filho. A lane de sinal falhou; o relatório ainda não preservava seus IDs.
   **Na entrega inicial, havia possível par residual sem ausência comprovada.**
4. Correções: estado `created` aceita NetworkID vazio somente com NetworkMode exato,
   rede exclusiva, container não iniciado e demais checks intactos; após start o ID
   completo é obrigatório. Filho de sinal agora mantém subprocesso assíncrono real
   pendente. Relatórios de falha preservam resultados e recursos conhecidos dos filhos.
   A lane posterior passou todos os seus casos e confirmou ausência dos seus cinco
   pares próprios. Isso **não comprova ausência dos resíduos históricos sem IDs**.

Não houve prune, adoção automática por prefixo/labels, remoção de recursos alheios
ou limpeza global. Na entrega inicial, os resíduos potenciais das tentativas 1/3
bloquearam AC5. A recuperação administrativa delimitada abaixo resolveu os resíduos
conhecidos, fora do algoritmo de teardown; não elimina as falhas nem aprova a story.

## Remediação administrativa autorizada — 04/11/2026

O coordenador realizou discovery **read-only**, pelo label exato
`dev.rls-drizzle.owner=rls-drizzle-private-004`, e autorizou explicitamente somente
os três pares identificados em `004-harness-residual-discovery.json`. Não houve
nova busca global pelo executor nem extensão do algoritmo do harness para adoção.

Entre **17:50:48.604Z e 17:50:50.947Z**, o executor revalidou os três pares e removeu
somente seus IDs exatos, container antes da rede. Antes de cada remoção, conferiu
todos os pares ainda presentes e a ausência dos IDs já removidos: ownership,
token forte de 48 hex e seu hash SHA-256 correspondente ao discovery/par/nome,
timestamps exatos, imagem fixa, estado, rede exclusiva, tmpfs PG18 sem binds/volumes,
endpoint loopback e `Privileged=false`. Para rede após remover seu container,
revalidou a identidade/ownership da rede vazia e a ausência daquele container.

| Tentativa | Container autorizado | Rede autorizada | Resultado administrativo |
| --- | --- | --- | --- |
| 1 | `a5b283a6ea860231d681559e61b55146edd16f0d47f1ccfe410efa26357e3351` | `87283b12729c61361ae298074f79df4eccb5e778b014480d8d9c69ed1e3420ef` | Ambos ausentes por consulta final de ID |
| 1 | `7e3c353936a18e0bcecc2d251ca455cf114df173eab57bc1870808e511ee8a1b` | `c9adbf5b757b6b359f21dd9d43f997f0a2c347d52f72b934b0277bc0ab0741c3` | Ambos ausentes por consulta final de ID |
| 3 | `d0092863bdcc848edd1293d72ba79a793b522f3f751a2699fa3fc1c7544bb90b` | `f601aa8348c7486c0ec7466d62460eebf595281303af8ddf26148078c070c082` | Ambos ausentes por consulta final de ID |

Daemon/socket/executável Desktop locais novamente verificados; config temporária
vazia, env dos filhos permitido explicitamente, `shell:false`. Foram **68 comandos
Docker com exit 0**, incluindo seis consultas de eventos limitadas aos IDs e janelas
das tentativas. Nenhum evento `create` correspondente ainda estava retido: a
correlação usa autorização explícita, discovery, hashes, timestamps e os logs
originais, cujo conteúdo/mtime foram conferidos (tentativas 1/3: respectivamente
17:32:22.041875Z e 17:34:54.079743Z). Não é uma prova retrospectiva de que os
relatórios defeituosos originais já continham esses IDs.

**Todos os resíduos conhecidos agora têm ausência comprovada.** Não foi observado
ID adicional nas redes/discovery autorizados; não se afirma ausência global de
outros recursos do daemon. O bloqueador específico de resíduos das tentativas 1/3
fica resolvido para AC5 de desenvolvimento, sujeito à revisão independente.
Nenhum SQL/consulta de dados, start, criação de recurso Docker, instalação, gate ou
lane DB foi executado nesta remediação. Código/testes/config permaneceram inalterados;
os hashes dos dez arquivos protegidos conferidos constam da evidência nova.

Os arquivos anteriores de comandos, negativos e gates permanecem intactos, incluindo
exits de falha e os flags de bloqueador daquele momento. A evidência nova complementa
esses snapshots, não reclassifica os testes negativos nem apaga o incidente.

## Evidências

- `evidence/004-harness-commands.jsonl`: comandos, exits e saída sanitizada preservada.
- `evidence/004-harness-runs.json`: lane real posterior, IDs/digest/roles/oracle/cleanup.
- `evidence/004-harness-negative-controls.json`: tentativas falhas e remediação exata,
  controles reais e limite operacional pendente.
- `evidence/004-harness-gates.json`: gates raiz e versões medidas.
- `evidence/004-harness-residual-discovery.json`: discovery read-only do coordenador.
- `evidence/004-harness-residual-remediation.json`: verificação/remoção administrativa
  dos três pares exatos, argv sanitizado, exits, horários, hashes e ausência final.
- Previstos para QA, ainda não criados por este executor:
  `../qa/004-disposable-postgres-harness-review.md` e
  `../qa/gates/004-disposable-postgres-harness.yml`.

Última suíte integrada: **170/170** (inclui testes da story 005 paralela); harness
isolado: **35/35**. Zero skips/todos. Quatro gates e lane real explícita: exit 0.

## Autochecagem DoD histórica — anterior à remediação

Checklist `.aiox-core/product/checklists/story-dod-checklist.md`, 04/11/2026.
Autochecagem de desenvolvimento, não aprovação independente de QA.

| Seção | PASS | FAIL | PARTIAL | N/A | Taxa aplicável |
| --- | --- | --- | --- | --- | --- |
| Requirements met | 0 | 2 | 0 | 0 | 0% |
| Coding/estrutura | 6 | 0 | 0 | 1 | 100% |
| Testing | 3 | 0 | 0 | 1 | 100% |
| Verificação funcional | 1 | 0 | 1 | 0 | 50% |
| Administração story | 2 | 1 | 0 | 0 | 67% |
| Deps/build/config | 3 | 0 | 0 | 3 | 100% |
| Documentação | 2 | 0 | 0 | 1 | 100% |
| Confirmação final | 0 | 1 | 0 | 0 | 0% |

Na entrega inicial: **17/22 aplicáveis (77%)**, **FAIL por requisito crítico**:
ausência dos resíduos históricos não comprovada. AC5/checklist integral e confirmação
final ficaram abertos naquele momento. PARTIAL: lifecycle exercitado, recuperação
histórica então pendente. A remediação posterior resolveu essa ausência conhecida;
nenhum novo veredito DoD/QA é emitido aqui. N/A: API/data model de produto, percentual de coverage não
definido, dependências novas/licenças/vulnerabilidades de deps adicionadas e docs
de usuário final (tooling privado sem API de produto). Todo o restante está
rastreado nos arquivos e comandos acima. Revisão é necessária, aceite não concedido.

Sem Git no ambiente; sem CodeRabbit disponível/habilitado. Não houve commit, push,
instalação, pull, alteração de daemon, root manifest/lock, src ou exports.
