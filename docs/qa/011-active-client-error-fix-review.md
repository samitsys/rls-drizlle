# 011 — QA independente do fix de client ativo v2 FINAL

**Veredito: STATIC_FIX_CONSISTENT_PENDING_RUNTIME.** Revisão estática independente,
05/11/2026 UTC. Nenhum novo finding acionável identificado no recorte completo.
**Não encerra QA011-ACTIVE-CLIENT-01 HIGH como PROVEN:** a contraprova nativa
OLD/NEW não foi executada. Não concede Ready/apply, QA integrada, G4/G5 ou Done.

## Input exato e integridade

- Candidate: `../implementation/evidence/011-active-client-error-fix.json`, SHA-256
  `83989a3b208f25ab7863bd4c93a8b4b644912b7a4d268aed5aa54b1b82ca3ec6`.
- Manifest FINAL recalculado:
  `b1d00b5d72b6dc5d3bd0d310c36dfbba6c88c48979ec068c4aa2794cb875d6ab`.
- Parent v1 imutável: manifest
  `adaafd8da64349e316c24f0ef34630e0e920641784286da521962f81257355df`,
  artifact `daf5a85376092b8ad6d56fd7d1cea0e540dc809dbfc7636765497b35cf80eb8b`.
- Desenho FINAL, 149 linhas:
  `85155a1dc38e275be90a79885fc22708900ff8a3029a6b598aff7d4af42c8aa5`.
- Finding original: evidence
  `87a6d17720e2ac690ae885b266e6a1a85b6f91d806c72c69c8a0265884514bb3`.

Os cinco sources UTF-8, bytes, manifesto, parent completo e baselines foram
conferidos. Os dez diffs contra v1/checkout foram aplicados **somente como dados em
memória**, reconstruindo exatamente os sources, sem executar scripts serializados
ou materializar candidatos. Executor/lease continuam ausentes no checkout; os três
arquivos-base continuam nos hashes originais. Ausência de Git confirmada por `.git`.

| Target candidato, não aplicado | SHA-256 | Relação com v1 |
| --- | --- | --- |
| `packages/tenancy/src/drizzle/executor.ts` | `69e730cdd3471a3237150e87328e5021d240c65ef619b2ed0117f2ef180d2dc6` | Alterado, 259 linhas |
| `packages/tenancy/src/drizzle/lease.ts` | `e165ebfb6fa82a539b30032bc34e0e29fec0b6542c47129384ace873eb0db0f4` | Alterado, 110 linhas |
| `packages/tenancy/src/drizzle/index.ts` | `a03494217f9c84a2c01240972df3d9c68843f599a479ef24c3a5a8029c7abe83` | Idêntico |
| `packages/tenancy/src/drizzle/contracts.ts` | `2e3451375195c0847ba278be0800ba73469dda4a730d7893ece24fb39aac7da4` | Idêntico |
| `packages/tenancy/src/errors.ts` | `4096e4f8e5a4c443f8d3e804195f43d5de8c45f69e2a8088519f03d947af1402` | Idêntico |

## Matriz completa de revisão estática

Linhas abaixo são do `sourceUtf8` congelado, não de arquivos instalados. Todas as
conclusões desta matriz são **estáticas**, não resultados de testes.

| Fronteira / esperado | Evidência e observado |
| --- | --- |
| AC3: adquirir sem janela de Promise; falha sem client não libera | `executor:197–223`: callback pública `Pool.connect`, apenas err/client. `attach` instala error/end antes de resolve. Falha de instalação retorna recurso unhealthy ao helper, não rejeita deixando client adquirido órfão. Falha nativa de aquisição rejeita sem release. |
| Handler regular não lança/rejeita solto/cancela/libera/loga | `executor:39–77`: registra motivos unknown e presença; getter copia/congela arrays e não muda estado. `undefined`/`null` não indicam ausência. End inesperado sem erro prévio cria diagnóstico próprio constante, não causa vendor inventada. |
| Saúde antes de transaction/setup, após setup e após await work antes de COMMIT | `lease:32–80`: guards nos quatro boundaries; falha própria do work prevalece. `executor:236` conserva transaction nativa, não transação manual. |
| Nunca liberar callback/transaction ainda em voo; resolução nominal unhealthy falha | `lease:58–95`: espera transaction e callback iniciada, inclusive rejeição precoce do control; lê observer depois do settlement e depois do cleanup. Sem race, retry, release antecipado ou cancelamento fictício. |
| Agregação única e motivos falsy preservados | `lease:97–109`: primário → rejeição tx → eventos → release → cleanup; dedupe global `Object.is`, portanto NaN deduplica e 0/-0 permanecem distintos. Motivo único intacto, AggregateError externo opaco, sem aggregate intermediário próprio duplicado. Collector inválido/lançador falha fechado. |
| Handoff antes do recheckout síncrono; estado privado por factory | `executor:97–103,189–215`: Map por instância e dispatcher temporário prepend de release; só matching lease releasing-normal. Flag monotônica precede detach; último lease remove dispatcher. Sem estado global/WeakMap/maxListeners. |
| Listeners alheios preservados; lease antigo não observa o novo | `executor:54–57,79–103`: remoção exclusivamente por identidade de handlers próprios; handoff impede novas observações mesmo em callback reentrante. Sem inspeção/remoção de handlers do consumidor. Saúde de clients concorrentes fica separada. |
| Release normal devolve ownership protegido | `executor:105–120` + `pg-pool:384–389,427–428`: idleListener recolocado antes do evento release, observer sai antes de pulseQueue/recheckout. Consumer mantém pool.error idle e Pool.end; biblioteca nunca encerra Pool. |
| Discard único aguarda end confirmado, não só retorno de release(true) | `executor:43–52,105–139`: releaseAttempted, destroy e await de end público. End já observado evita esperar evento perdido. `pg/client:203–228,799–835` confirma a distinção entre término de conexão e emissão pública de client.end. |
| Release falho antes/depois do handoff | `executor:110–138`: antes, usa client.end público e espera confirmação sem segunda release; depois, propaga sem fechar client possivelmente reemprestado. Falhas extras de end/detach entram em cleanupReasons. |
| End não confirmado não pode virar cleanup completo | `executor:125–132,79–95`: rejeição de end registra falha, solta referência factory/map e mantém guard mínimo até end autolimpante. Não captura work/tenant/principal/config diretamente; não promete ausência de resíduo ou reparo do Pool. |
| Contrato privado aditivo e API pública nativa | `lease:1–16`, `executor:13–17,175–188,225–255` e três fontes idênticas: getter opcional privado, sem barrel/hook/opção pública nova. NodePgTransaction/relations/TResult preservados; sem any/cast, custom driver, monkeypatch ou internals invocados. |
| Fronteiras SQL/autorização/cache anteriores intactas | `executor:231–255`: core autoriza antes de acquire; preflight e setter LOCAL continuam parametrizados/awaited. Drizzle recebe client/relations, sem result-cache/logger/opção permissiva nova. SQL confiável e limites de handles/SQL hostil continuam; não há sandbox ou nova prova RLS. |

Conferência vendor read-only no pin atual: **pg8.23.1 / pg-pool3.14.0 /
Drizzle1.0.0-rc.5 / @types/pg8.23.1**. `@types/pg:202–205,316–321` confirma connect
callback, end Promise e release públicos; prepend/off são APIs públicas herdadas
do EventEmitter. `Drizzle/session:52–85` confirma que o ORM não observa o client
emprestado por conta própria. Internals foram lidos, nunca chamados.

## Tipos existentes, sem novo compiler

Reutilizados os dois records noEmit de Dev011: Node26.13.0/TS7.0.2, **exit nativo1,
sete tuplas exatas ADR0005/0007, zero novas**, grafo628. Parsing independente do raw
comparou path/linha/coluna/código/mensagem completa, com multiplicidade; não apenas
contagem. Ambos os stdout têm SHA-256
`efcb6ee8632ee98899f73c6c61232d0d3cc2b6f46d4d0da6f36e6c7b1dbd2aff`.
Identidade de candidatos, inputsDigest e config efetiva coincide; strict/EOPT/
noEmit/noEmitOnError true, skipLibCheck false. **Não é tsc PASS/G3 integral.**
O segundo run existente decorreu de finding de evidência PID, sem novo source;
esta revisão não repetiu TSC, emissão ou runtime.

## Pendências e limites que não são dispensados

1. **HIGH original permanece sem comprovação runtime.** Após as autorizações,
   contraprova control/OLD/NEW com Pool próprio e somente pool.error; corte físico
   owned após BEGIN/query/Ready T e work-paused sem query em voo. NEW precisa aguardar
   work finito, rejeitar, descartar uma vez e confirmar end/cleanup; não instalar
   client.error de teste que mascare OLD. Recheckout síncrono, eventos/erros falsy,
   listener alheio e release antes/depois de handoff também continuam por executar.
2. Work externo infinito/hostil não recebe cancelamento. Exceção/sabotagem de
   listener externo não ganha promessa de consertar bookkeeping; cleanup incompleto
   mantém Pool suspeito. Falha tardia/commit indeterminado não prova rollback.
3. **AC3 secundário de rollback oculto continua BLOCKED / ajuste humano NÃO ACEITO.**
   O observer não recupera erro que a RC.5 não expõe. AC3 da story permaneceu intacto.
4. Produção012 permaneceu byte a byte no artifact
   `fa5042be7579609d03f9abaa98362bffa09b12e3cd5173057d4bbf8fb124abb8`.
   Rebase privado/transitivo para v2 continua obrigatório antes de apply/validação.
   Testes overlay011 e DI012 pertencem aos outros QAs e não foram revistos aqui.
5. Story011 permanece Draft/STAGED_ONLY; apply/emissão/runtime e G4/G5 não aprovados.

## Execuções e ownership

Somente Python3 read-only via `python3 - <<'PY'` para ler/parsear/hashar dados, mais
tools de leitura e patch dos dois outputs próprios. Ledger detalhado no
[JSON](evidence/011-active-client-error-fix-review.json): Q1 extração exit0; Q2
comparação textual indevida GNU-diff/difflib exit1 (**falha própria**); Q3 diagnóstico
exit0; Q4 aplicação dos diffs em memória exit0 (**repetição por falha própria**, não
finding do produto); Q5 raw de tipos/pins exit0; Q6 congelados/proveniência exit0;
Q7 validação final dos outputs/integridade exit0. Não houve retrabalho de prompt.

Nenhum source/test/story/config/manifests/locks/registro alheio alterado. Zero TMP,
filhos persistentes/compilers, client/Pool/socket/DB/Docker ou subagentes criados;
nenhum recurso owned a limpar. Scripts serializados foram tratados como dados,
nunca executados. Memória consultada: **sim — resumo do coordenador, HIGH/desenho/
parent congelados reaproveitados, sem MCP midtask**.
