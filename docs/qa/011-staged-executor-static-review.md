# QA011 — revisão estática dos candidatos staged

**`STAGED_SNAPSHOT_AUDITED_NO_NEW_FINDING`.** Nenhum finding novo demonstrado no
recorte estático. **Não é QA-B, aprovação de produção, Ready/apply ou runtime.**
Story011 continua Draft; AC3 nativo continua **BLOCKED, sem waiver**.

## Integridade e não aplicação

Manifest dos cinco candidatos conferido por SHA-256 de JSON.stringify:
`adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`.

Evidência autoral: `docs/implementation/evidence/011-staged-executor.json`,
495207bytes, SHA-256
`daf5a85376092b8ad6d56fd7d1cea0e540dc809dbfc7636765497b35cf80eb8b`.
UTF-8/quantidade de bytes/hashes e os cinco diffs contextuais foram conferidos;
cada diff reconstrói exatamente o candidato a partir do baseline preservado.
Nenhum diff foi aplicado ao filesystem.

| Target futuro em `packages/tenancy/src/` | Bytes | Candidata SHA-256 |
| --- | ---: | --- |
| `drizzle/executor.ts` | 5063 | `8c8aee8625d2ba8df0e0199d8f727fb7d38499aae09c6319a3028929aacedca5` |
| `drizzle/lease.ts` | 2142 | `b75d0e2f3fa8da1c3d84b5431996942585648ee07f14ce57e208ff35002b2124` |
| `drizzle/index.ts` | 157 | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` |
| `drizzle/contracts.ts` | 1148 | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` |
| `errors.ts` | 761 | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` |

`executor.ts`/`lease.ts` **continuam ausentes**. Os três targets existentes coincidem
com os bytes/hashes de baseline, não com os candidatos. Core/contracts/root barrel
e desenho FINAL mantêm os hashes consumidos. Pins e manifests instalados conferidos:
Drizzle1.0.0-rc.5, pg/types8.23.1, TS7.0.2; duas declarations públicas de proveniência
também coincidem. Não reli source upstream de rollback nem código009/013 em escrita.

## Fluxos inspecionados — código, não comportamento executado

- **Factory/API:** generic TRelations preservado até NodePgTransaction/TResult;
  export futuro somente `/drizzle`, sem export do seam ou factory no root.
  Cinco campos nomeados do contrato009, settingKey obrigatória/sem fallback.
  Tipo de options não foi ampliado; mudança de contracts.ts é apenas comentário.
- **Validação/captura (`executor.ts:17–59`):** rejeita extras próprios/symbols e
  extras enumeráveis herdados; valida Pool.connect callable, relations objeto,
  configuração do core e gramática ASCII com comparação do match inteiro
  (não aceita newline final pelo `$`). Captura própria frozen, sem mutar/freeze
  Pool/relations/authorizer do consumidor. Shape check não prova autenticidade
  nem configuração segura de um Pool.
- **Ordem (`:61–93` + core congelado):** valida work/options antes de core.execute;
  TenantScope por instância aguarda authorizer, captura metadata canônica readonly,
  recusa reentrada e fecha frame somente depois do cleanup aguardado. Pool.connect
  fica dentro do callback autorizado. Não foi duplicado/exportado o core.
- **SQL (`:77–92`):** setup usa o mesmo tx nativo do work; chave/tenant em binds,
  funções pg_catalog qualificadas, preflight NULLIF/current_setting aguardado,
  cardinalidade/shape/scalar verificados. String não vazia, inclusive tenant igual,
  recusa work. Setter LOCAL=true aguardado; sem RESET, acesso raw por Pool, cache,
  logger, hooks, tenant injection, bypass ou custom DB factory públicos.
- **Lease (`lease.ts:20–57`):** acquire rejeitado não libera; construção Drizzle e
  transaction ficam no try após acquire. Setup precede work; callback captura
  primário, rejeição pública da transaction é preservada. Release uma vez,
  discard em falha anterior; release normal falho não provoca segunda liberação.
  Await de cleanup precede TResult. Pool.end permanece do consumidor.
- **Erros (`lease.ts:22–55`):** wrappers distinguem ausência de falha de
  throwundefined/null; Object.is deduplica motivos idênticos, sem flatten/mutação
  de AggregateError externo. Ordem primário→transaction→cleanup e mensagem
  constante; control que resolva após primário capturado não transforma erro em
  sucesso. Isso não recupera erro que o ORM tenha suprimido.

### Limites explícitos da inspeção

Campos permitidos são acessados como JavaScript normal: getters/Proxies podem
executar código durante validação/captura; getter que lance não é normalizado por
um catch específico. Não foi estabelecido contrato data-only/sandbox para esses
inputs. A revisão não atribui proteção contra JS hostil, Pool mutável/custom,
controle privado malicioso ou subwork abandonado. Configuração/callbacks são
cooperativos; ausência de log não é garantia sobre o que o consumidor registra.

Handles tx/builders retidos não são revogados, SQL hostil pode alterar GUC,
reentrada entre factories distintas não é detectada por um singleton e shutdown
não pertence à biblioteca. Não se deduzem garantias runtime desses limites.

## Feedback de tipos reaproveitado, sem rerun

Dois raw stdout/stderr/config/argv/version foram parseados independentemente:
**native1, sete tuplas literais ADR0005/0007, zero novas/TS2578,628arquivos**, sem
signal/error/stderr, com --noEmit, strict/EOPT/noEmitOnError:true e skipLibCheck:false.
Ambos grafos incluem os cinco targets e a fixture009; showConfig lista9 arquivos.

O feedback1 tem executor anterior (`7dab650e…`); **somente feedback2 corresponde
a todos os hashes finais**. Não atribuí duas compilações aos mesmos bytes finais.
Não é tsc PASS, emissão admitida, G3 integral ou prova da factory em consumidor.
O manifesto5731 do feedback guarda count/digest, não o mapa integral; não é
possível recalcular esse digest histórico após remoção do TMP autoral.

O blocker **AC3 de rollback secundário oculto** foi apenas reaproveitado do desenho
FINAL/record autoral. Não é finding novo nem foi fechado pelo seam genérico.
UPSTREAMSPIKE_ONCE segue com outro ator; zero reinvestigação/execução aqui.

## Execuções e entrega

| Execução | Motivo | Resultado |
| --- | --- | --- |
| Node inline: shape/hash do JSON | Identificar record/manifest | exit0 |
| Node inline: estrutura de candidatos/feedback | Localizar sourceUtf8, sem executar conteúdo | exit0 |
| Node inline: leitura numerada dos cinco candidatos | Revisão completa dos bytes staged | exit0 |
| Node inline: configs/raw records/diff headers | Delimitar proveniência e fórmula do manifest | exit0 |
| Auditor data-only, primeira tentativa | Verificação independente | **exit1, falha própria:** tratou exactPins como strings em vez de objetos version/manifestSha256 |
| Auditor corrigido | Hashes/diffs/baselines/diagnósticos | exit0; passou a validar também manifestSha256 |
| Node inline: resumo/selagem | Conferir hashes da evidência QA e cleanup histórico | exit0 |

Não houve execução/import/VM/type-stripping de candidatos, emissão, compilador,
testes, DB, instalação, gates raiz ou apply. A repetição foi **falha própria do
auditor**, não falha de tipos/código do candidato nem retrabalho de prompt.
Nenhum dos quatro testes staged em escrita foi lido.

**Cleanup próprio: zero TMP/filhos/recursos criados.** TMP autoral ausente na
consulta; seus registros de cleanup são históricos, não nova verificação de PIDs
antigos. Apply futuro exige novo confronto dos baselines e todas as liberações
previstas; este parecer não as concede. **G3 parcial; G4/G5 sem waiver.**

Artefatos:
- `docs/qa/evidence/011-staged-executor-static-review.json`, SHA-256
  `8e65252956033b3804f3cbe59ab5f43fc744b59477a12e082922e031c109c2c3`.
- `docs/qa/QA011staged-audit.mjs`, SHA-256
  `4e68956d7fa24d251ed6f7ccc4286d6ff0351f25434f9c3eb1789b829b6fe870`.

**Memória consultada: sim**, contexto coordenador/core/desenho e waivers
reaproveitados; sem novo MCP midtask, subagente ou revisão de outras frentes.
