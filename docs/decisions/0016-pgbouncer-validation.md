# ADR0016 — validação local de PgBouncer por modo

Data: 2026-11-08. Estado: **desenho proposto, GO_CONDITIONAL para preparar
stories; não é aceite de QA, suporte nem autorização de runtime nesta entrega**.
Recorte: X02-02/session e X02-03/transaction; IDs025/026 reservados apenas pelo
nome do desenho, stories ainda não criadas. Ledger e transições são do coordenador.

## Contexto e proveniência

- [Escopo X02 aprovado](../planning/x02-approved-scope.md): implementar em etapas,
  pg e postgres.js opcionais no pacote atual, sem kernel transacional novo.
- [Closure022](../implementation/evidence/022-core-closure.json):21 fontes frozen;
  executor pg preservado. A validação do pooler não reabre esse contrato.
- Story023/X02-01 Done comprova prepared pg **direto**, não PgBouncer. A prova
  SQL/prepared do pooler será nova. Não repetir sua auditoria de paridade.
- Story024/X02-04 está em remediação de QA R1 no despacho desta autoria. Não
  modificar seus inputs nem inferir aprovação do adapter.
- [Seleção de fontes](../planning/pgbouncer-source-selection.json), observada pelo
  coordenador em08/11/2026: consultas via grounded-docs ao changelog, config e
  features de PgBouncer; metadata pública Docker Hub, sem pull ou execução.
- Config da versão exata, também consultada via grounded-docs e reutilizada:
  <https://raw.githubusercontent.com/pgbouncer/pgbouncer/pgbouncer_1_26_1/doc/config.md>.
  Rolling: <https://www.pgbouncer.org/changelog.html>,
  <https://www.pgbouncer.org/config.html>, <https://www.pgbouncer.org/features.html>.
  Snapshots da consulta do coordenador: `tool_1b982dee000134c0RcowepggL4`
  (config versionada) e `tool_1b97f982f001hYMf2f9lnGarZs` (rolling), em seu
  diretório `tool-output`. São referência documental, não evidência de runtime.

## Alternativas e decisão

| Opção | Benefício | Custo/risco | Decisão |
| --- | --- | --- | --- |
| A —1.26.1, imagem third-party pinada, dois modos separados | Versão numerada mais recente observada, correções posteriores a1.26.0; preparação reproduzível | Cadeia de imagem/entrypoint e versão binária ainda por confirmar | Escolhida como candidata, com preflight bloqueante |
| B —release anterior conhecida | Menor novidade aparente | Reintroduz defeitos corrigidos; conhecimento histórico não prova compatibilidade | Rejeitada; não selecionar versão menor por conveniência |
| C —build próprio da release1.26.1 | Controle da receita e proveniência | Novo pipeline, base/toolchain e superfície de manutenção não autorizados | Não nesta etapa; reavaliar somente se A falhar por motivo real |

Uma falha de verificação da imagem **bloqueia runtime**, não permite trocar tag,
imagem ou versão silenciosamente. Reconsulta de documentação/proveniência resolve
lacuna documental; mudança de pin, build próprio, core ou infraestrutura externa
exige decisão humana nova. Não pedir novamente aprovação do X02 já aprovado.

## Pins candidatos e identidades distintas

| Componente | Pin/identidade |
| --- | --- |
| PgBouncer binário esperado | `1.26.1`, release de14/10/2026 segundo changelog consultado |
| Imagem candidata | `edoburu/pgbouncer:v1.26.1-p0`, third-party, **não oficial** |
| Index digest | `sha256:488422e38cff912895d0d65d8963fcd306e6ac589a724398b6eb8e294e94d624` |
| Plataforma | `linux/arm64` |
| Platform manifest digest | `sha256:3e89f38939cf42bb3639563e758a0d6f8a06f674bae790bf50c6415bf54d14ed` |
| PostgreSQL reutilizado | `postgres:18.6-alpine`; image/config ID do harness `sha256:10a5c69a83035ab5239f5620d708520e8b28f5aa1f2b20143e6024532edadfb5` |
| Baseline preservado | Node26.13.0, Drizzle1.0.0-rc.5, pg8.23.1, TypeScript7.0.2; patches explícitos existentes, strict/EOPTtrue/skipLibCheckfalse |

O ID local PostgreSQL acima é o ID verificado pelo harness, não um manifest digest
novo. Para PgBouncer, index e platform manifest foram observados em metadata
<https://hub.docker.com/v2/repositories/edoburu/pgbouncer/tags?page_size=30>;
**image/config ID local ainda desconhecido**. Tag não comprova binário nem cadeia
de segurança. Futuro preflight deve correlacionar index→platform manifest→config
digest→image inspect, arquitetura e versão binária efetiva antes dos casos.
Não usar `latest`, `--pull` implícito ou comparar manifest digest com `image.Id`.

As tentativas do coordenador de obter Dockerfile/entrypoint na tag retornaram
conteúdo vazio. UID, caminho de config, entrypoint e mounts operacionais não são
inventados aqui: leitura versionada verificável e inspeção futura são pré-requisitos.
Não há TLS de produção, auditoria completa da imagem ou compatibilidade amd64
atestados. A candidata é somente para fixture local descartável.

## Contrato de pooling

1. **Session:** backend retido até frontend disconnect; `DISCARD ALL` no release.
   A/B/A saudável no mesmo frontend precisa demonstrar mesmo PID e contexto LOCAL
   limpo. Reutilização por outro frontend exige witness do mesmo backend e reset.
2. **Transaction:** backend por transação; não depender de `server_reset_query`.
   BEGIN, configuração LOCAL e todas as queries protegidas pertencem ao mesmo
   backend. Troca entre transações deve ser produzida por barreiras, não por sleep
   ou suposição de que PgBouncer sempre troca PID.
3. Protocol-level named prepared, com `max_prepared_statements` explicitamente
   positivo, é o alvo transaction. Rewriting `PGBOUNCER_{unique_id}` e LRU por
   backend impedem usar nome frontend como oracle de `pg_prepared_statements`.
   Session não herda essa promessa de rewriting.
4. SQL `PREPARE`/`EXECUTE`/`DEALLOCATE nome` não são reescritos: **não suportados
   como contrato transaction**; um sucesso acidental no mesmo backend não vale.
   `DEALLOCATE ALL`/`DISCARD ALL` têm tratamento especial de tracking documentado,
   mas não autorizam retry/recovery transparente de handles já conhecidos pelo pg.
5. Statement pooling excluído: o contrato usa transações multistatement. Não há
   opção pública global de pooler nem novo export. Schemas são qualificados;
   caveat de tracking `search_path`1.26.x não vira mecanismo de isolamento.

Config exata, casos, oracles, ownership e allowlist constam do
[desenho025–026](../implementation/025-026-pgbouncer-design.md). Qualquer ajuste
experimental deve criar variante nominal com config/hash próprios, nunca mudar
defaults durante um caso e reportar o resultado como sendo da configuração-base.

## Fronteiras e condição de avanço

- Ambas dependem X02-01/023. Variantes postgres.js dependem também X02-04/024
  aprovada e ficam **CONDICIONAIS**; não bloqueiam a lane pg primária nem são
  anunciadas por analogia. Integração Nest pooler não é escopo destas duas etapas.
- Source-first; composição do mesmo artefato instalado permanece ALL-01. Nenhuma
  evidência pg direta ou probe022 substitui isolamento real através de PgBouncer.
- Apenas wrappers/helpers privados de teste. Nenhuma mudança dos21 contratos022,
  executor pg, kernel, dependências ou exports. Se um finding real exigir mudança
  frozen, interromper e encaminhar reabertura explícita, não contornar a proteção.
- **GO_CONDITIONAL:** desenho habilita SM/PO elaborar ACs/stories, sem execução.
  Runtime fica **BLOCKED** até fechar cadeia operacional da imagem, implementar
  preflight/falhas/cleanup, obter snapshot serializado após024 e aprovação da etapa.
  Nenhuma garantia de isolamento pode ser aceita sem PostgreSQL real, role efetiva
  e QA independente com oracles/negativos descritos.

### Adendo — correlação de proveniência da imagem, 09/11/2026

Sub-item "fechar cadeia operacional da imagem" parcialmente resolvido. Não existe
tag git `v1.26.1-p0` em `edoburu/docker-pgbouncer` (reconferido em duas datas
distintas; é lacuna real e persistente do processo de release do projeto
upstream, não erro de busca). Encontrada e aceita pelo usuário uma correlação
por commit: `f0b69975ff` ("Bump pgbouncer to v1.26.1", 19/10/2026 13:55:38Z) é
um diff trivial de 1 linha idêntico ao padrão de todos os bumps de versão
anteriores do repositório, publicado no registry ~16 minutos depois, corroborado
por comentário de colaborador do projeto na mesma data
([docs/planning/pgbouncer-source-selection.json](../planning/pgbouncer-source-selection.json),
campo `imageSourcePreflight`). **Não é atestação assinada/SBOM** — é correlação
circunstancial aceita explicitamente pelo usuário, não uma garantia criptográfica.

Story024/X02-04 está Done (QA R15 PASS pleno, mergeada em main), satisfazendo o
sub-item "snapshot serializado após024".

**Runtime permanece BLOCKED** pelos sub-itens ainda não resolvidos: implementação
de preflight/falhas/cleanup do pooler e aprovação formal da etapa. Não é GO para
execução; apenas um dos quatro pré-requisitos do GO_CONDITIONAL foi satisfeito.

Memória consultada: sim — briefing/lista read-only e consulta PgBouncer; reaproveitado
o contexto do coordenador sobre X02 aprovado,023 e freeze022. Consulta não forneceu
contrato pooler prévio; handoffs de outras frentes não foram consumidos. Bibliotecas
consultadas/reutilizadas: PgBouncer1.26.1 (config versionada e docs rolling).
Esta execução é documental: sem gates/runtime/install/pull/recursos e sem aprovação
própria. Último baseline verde do core: QA022 R6 SHA256
`25c8f9fdbbeef836a8d9be192275bcc23708ed97aa86ee739bc2c3da07f37b15`;
não é gate do candidato024 nem da integração pooler futura.
