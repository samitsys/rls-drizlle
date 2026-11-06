# Dev009 — Contrato de emissão condicionada ao waiver

> Política vigente após aceite humano: [ADR0007](../decisions/0007-g3-four-ts2420-waiver.md).
> Onde este snapshot exige o multiconjunto de três tuplas, aplicar sua união exata
> com os quatro TS2420 ali identificados, total sete. Demais controles inalterados;
> native FAIL permanece e G4/G5 não recebem waiver. Não reescrever evidências antigas.

Data: **04/11/2026**. Desenho por **Aria (@architect)**, não implementação ou QA.
Fundamento: [ADR 0006](../decisions/0006-waiver-aware-artifact-emission.md), limitado
pelo [ADR 0005](../decisions/0005-g3-known-types-waiver.md). Não edita nem substitui
a story/plano que SM/PO prepara em paralelo. IDs de comandos abaixo são propostas
privadas de implementação, não scripts já existentes.

## 1. Fronteiras e pontos de integração

Preservar `tsconfig.base.json`, `strict:true`, `skipLibCheck:false`, ESM/NodeNext,
inferência e generics RC.5. TypeScript local **7.0.2**, Node **26.13.0**; não usar
API `typescript/unstable/*` para contornar o compilador. Preferir subprocessos do
CLI local existente e módulos Node em scripts privados, sem dependência nova.

Pontos que Dev009 deverá coordenar conforme ownership da story:

- `packages/tenancy/scripts/`: classificação, preparação e limpeza owned;
- scripts privados do manifesto: `typecheck` nativo preservado, `pretest`/`build`
  só passam a usar admissão após os controles e testes abaixo;
- `tests/tooling.test.ts` e testes próprios do classificador/runner: conservar os
  oracles de stale output, zero suítes e symlink, sem apagar assert para passar;
- demais código/deps/exports pertencem ao executor e às stories próprias. Não
  redefinir peers, `private`, subpath do executor ou contrato do harness host `pg`.

```text
prepare(target fixo)
  -> exclusão mútua + invalidar saída anterior
  -> capturar inputs/versões/configs efetivas
  -> checker integral noEmit + checker do projeto-alvo
  -> classificador exato + inferência/negativos comprovados
  -> emissor estrito com noEmitOnError false em staging owned
  -> classificar emissor + conferir inputs e inventário emitido
  -> disponibilizar destino + evidência vinculada
  -> testes runtime OU inspeção/pack local
finally -> limpar staging owned; falha nunca admite saída antiga/parcial
```

## 2. CLI e exits: duas semânticas, nenhum falso PASS

Chamadas exemplificativas, **não executadas nesta entrega**; cwd do pacote,
`<tsc-local>` resolvido da instalação do workspace, sem shell/global fallback:

```text
<node26> <tsc-local> -p tsconfig.json --noEmit --pretty false --locale en
<node26> <tsc-local> -p tsconfig.test.json --noEmit --pretty false --locale en
<node26> <tsc-local> -p tsconfig.build.json --noEmit --pretty false --locale en
<node26> <tsc-local> -p tsconfig.test.json --noEmit false --noEmitOnError false --outDir <staging-test-owned> --pretty false --locale en
<node26> <tsc-local> -p tsconfig.build.json --noEmit false --noEmitOnError false --outDir <staging-build-owned> --pretty false --locale en
```

Usar apenas o projeto de emissão escolhido por tentativa (`test` ou `build`),
além da checagem integral de `src/tests`. Não reexecutar gates globais redundantes:
o orquestrador pode fornecer um resultado integral da **mesma tentativa/inputs**,
com hashes conferidos; sem resultado válido, executar, nunca presumir admissão.
Não reutilizar recibo de uma revisão anterior. Sem incremental/watch/build-info
compartilhado. As configs efetivas de checker/emissor só diferem nos controles de
emissão/destino; declarar/source maps e includes continuam os do projeto-alvo.

| Processo/comando | Exit | Significado |
| --- | --- | --- |
| `npm run typecheck` / checker direto | Nativo, normalmente 1 quando os três erros ocorrem em `noEmit` | Checagem estrita falhou; imprimir/preservar todos os diagnósticos. |
| Classificador/prepare privado | 0 somente se todos os controles operacionais passaram | Artefato admitido limpo ou sob waiver, nunca exit 0 atribuído ao tsc. |
| Classificador/prepare privado | Não zero | Não emitir/disponibilizar/executar/empacotar. |
| `npm test` após preparação | Status real dos testes, falha se preparação/cleanup falhou | Suíte runtime pode passar sob waiver; typecheck continua falho. |
| `npm run build` usando prepare | Status operacional da preparação | Artefatos locais preparados sob waiver, não compilação estrita aprovada. |

Caracterizar com o TS instalado o status de emissão com erros: **não presumir
exit 1**. Compiladores podem distinguir diagnósticos com outputs gerados (por
exemplo 2) de outputs omitidos (1). Fixar o status observado do TS7 em teste do
runner antes de admitir a via com erro; qualquer exit inesperado/signal/timeout/
spawn error falha. Não aceitar genericamente “qualquer exit não zero”. Ausência
de outputs esperados nunca é sucesso, mesmo com três diagnósticos exatos.

No coordenador, não usar `typecheck && test` para impedir o avanço já autorizado,
nem `typecheck || true` para escondê-lo. Capturar o resultado nativo, classificá-lo
explicitamente e decidir o próximo passo. Saída obrigatória sob waiver:

```text
TYPECHECK: FAIL; nativeExit=<observado>; accepted=3; unexpected=0
ADMISSION: WAIVER_APPLIED (ADR0005; drizzle-orm@1.0.0-rc.5)
EMISSION: nativeExit=<observado>; artifacts=<inventário verificado>
PREPARE: wrapperExit=0; not a strict compilation PASS
G3: PARTIAL_WAIVER; remaining checks PENDING; G4/G5: no waiver
```

## 3. Classificador fail closed

Entrada por invocação: executável/argv/cwd, configs efetivas, versões, manifest e
lock, integridade do pacote, grafo resolvido, stdout/stderr integrais, exit/signal
e lista estruturada de diagnósticos. Parser validado com a saída CLI real do TS7;
não depender de API experimental nem considerar texto não parseável “zero erros”.

Identificar a instalação real de `drizzle-orm` alcançada pelo grafo. Conferir pin
exato no manifest/lock/instalado, integridade conhecida de
[006](006-drizzle-rc5-validation.md) e hashes das declarações aceitas contra os
[snapshots](evidence/006-rc5-fixtures.json). Cópia alterada, resolução alternativa,
duas versões conflitantes ou identidade ambígua bloqueiam a exceção. Não buscar
dist-tag vivo para ampliar o waiver.

Normalização permitida: raiz administrativa da instalação e separadores de path,
sem trocar identidade de arquivo; CRLF de transporte sem alterar mensagem. Resolver
o path para o arquivo do pacote verificado, não aceitar somente `endsWith` ou
substring `node_modules/drizzle-orm`. Não remover ANSI/whitespace arbitrariamente
para fabricar igualdade. Usar `--pretty false --locale en` e preservar texto bruto.

O multiconjunto aceito é exatamente:

| Path relativo ao pacote verificado | Linha | Coluna | Código | Mensagem literal |
| --- | ---: | ---: | --- | --- |
| `singlestore/driver.d.ts` | 8 | 47 | TS2307 | Cannot find module 'mysql2' or its corresponding type declarations. |
| `singlestore/driver.d.ts` | 9 | 60 | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |
| `singlestore/session.d.ts` | 9 | 79 | TS2307 | Cannot find module 'mysql2/promise' or its corresponding type declarations. |

Algoritmo por checker e emissor:

1. Validar execução completa, configs rigorosas, identidade e inputs atuais.
2. `diagnostics=[] && exit=0` → `CLEAN`, sem waiver utilizado.
3. Multiconjunto exatamente igual ao da tabela **e** exit esperado dessa fase →
   `WAIVER_APPLIED`, com native FAIL mantido. Ausência parcial/duplicatas bloqueiam;
   a exceção é deliberadamente mais restritiva que permitir um subconjunto.
4. Qualquer outra combinação → `BLOCKED`. Não desconsiderar diagnóstico global,
   erro de opção, stderr desconhecido, truncamento ou erro novo de emissão.
5. Antes de promover, exigir mesmo resultado diagnóstico do checker-alvo e do
   emissor (o exit pode diferir conforme a fase), com os mesmos inputs. Mudança
   de resultado/inputs invalida a tentativa, não é correção upstream presumida.

## 4. Inferência e negativos não viram waiver

O checker integral inclui código, testes e fixtures positivas: select/insert,
relações RQB v2, raw/prepared, nesting, retorno genérico, metadata readonly, access
e opções transacionais. Manter controles existentes e acrescentar os da API real,
sem `any`/casts/supressões para apagar inferência. Zero diagnósticos locais isolado
não comprova inferência: asserts positivos e contraprovas precisam executar.

Directives negativas intencionais, quando usadas nas fixtures, devem ser estritas;
TS2578 bloqueia. Executar contraprovas compile-only removendo **somente** essas
directives em cópia owned e verificar rejeições locais exatas por caso; não basta
exit não zero, pois os três upstream já o causam. Metadados/path/posição dos erros
locais esperados são oracles separados, não extensão da allowlist do produto.
Fixture negativa nunca é fonte emitida ou incluída no tarball. Todo negativo que
deixar de rejeitar ou gerar erro diferente falha a admissão.

## 5. Outputs e identidade: evitar execução de arquivos stale

- Antes de checar, obter exclusão mútua para preparação no pacote e invalidar o
  destino fixo da tentativa: `test -> .test-dist`, `build -> dist`. Preservar a
  recusa atual de symlink (inclusive dangling), arquivo regular no lugar do
  diretório e argumento arbitrário. Conferir também os parents usados. Não
  remover output de outro run ativo, fonte, lock, dependência ou diretório alheio.
- Criar staging novo/exclusivo, nome e token controlados pelo runner no parent
  verificado. Não aceitar outDir vindo do usuário. Registrar ownership antes de
  emitir; `finally` remove apenas esse staging, sem seguir symlinks. Não promover
  arquivos se cleanup/verificação final falhar. Falha deixa destino indisponível.
- Não executar/empacotar de staging ou de `dist/.test-dist` anterior. Conferir
  inventário emitido: JS esperado, declarations/maps no build, exports-alvo
  existentes e nenhuma escrita fora do staging. Usar lista de emissão/manifest
  para conferir outputs; não presumir que um arquivo `index.js` basta.
- Hashes antes/depois cobrem fontes/fixtures, configs, scripts, manifests/lock,
  entradas do grafo e compilador efetivamente usados; conferir includes e arquivos
  adicionados/removidos. Mudança entre checker e emissão bloqueia e descarta output.
  Preferir cópia física isolada nas verificações QA; hashes não são sandbox contra
  escritor hostil. Serializar os writers controlados durante a tentativa.
- Publicar output somente após admissão, por rename de staging no mesmo filesystem
  para o destino ausente. Vincular recibo da tentativa a hashes do output e inputs,
  fora do conteúdo distribuível. Runner runtime/pack exige recibo atual e confere
  inventário, impedindo bypass por chamar diretamente um script interno com
  output antigo. Recibo não autoriza reutilização após mudança de input/output.
- Preparação e consumo do output não concorrem com limpeza. `run-tests.mjs`
  continua recusando zero suítes `.test.js`; fonte removida não deixa suíte/JS/
  `.d.ts`/map antiga. Todos os caminhos de erro/signal invalidam admissão; cleanup
  incompleto é falha, sem apagar diretórios de ownership incerto.

## 6. Verificação exigida de Dev/QA009

Não executada por este parecer. Testes do runner não dependem de DB:

1. Conjunto exato aceita como waiver, sem alterar native exit; fluxo limpo aceita
   como clean; root typecheck sob waiver continua não zero. Provar na instalação
   real RC.5/TS7, não só com stdout simulado. Registrar emissão JS/declarations.
2. Alterar individualmente versão/path/linha/coluna/código/mensagem, acrescentar
   erro local/global/TS2578, duplicar/remover tupla: bloquear **antes** do emissor.
3. Emitir erro novo/declarations ou gerar saída incompleta: bloquear **depois**
   do emissor, sem runtime/pack e sem destino parcial. Novo erro nunca vira waiver.
4. Spawn error/signal/timeout/truncamento/parser inválido/exit incoerente/config
   relaxada/declaração upstream alterada: bloquear sem fallback.
5. Fonte/grafo/config/lock mudam entre fases; recibo antigo ou output adulterado:
   bloquear. Duas preparações não se sobrepõem sobre destinos compartilhados.
6. Suítes removidas/renomeadas, zero suítes, JS/declarations/maps obsoletos,
   symlink/dangling/parent symlink/destino arbitrário e cleanup parcial: preservar
   oracles atuais e sentinelas fora do ownership; nenhum resíduo do run ao concluir.
7. Asserts positivos e contraprovas da API real mantêm inferência e rejeições.
   Testes do classificador devem poder iniciar sem depender de uma admissão
   previamente correta (bootstrap de tooling com Node/ESM já disponível).
8. Lint real e testes runtime não convertem erro em sucesso. Gates globais uma
   rodada por mudança de código, revisão por QA independente, sem auto-PASS.

Evidência por tentativa: UTC, versões/pins/integridades, comandos/configs, hashes
dos inputs, stdout/stderr completos, diagnósticos integrais/aceitos/demais,
`compilerExitCode`, `emitterExitCode`, `wrapperExitCode`, admissão, negativos,
inventário de outputs, testes e cleanup. Sem `.env`, credenciais ou ambiente bruto.

Tarball consumidor exige repetir o checker estrito no grafo instalado fora do
workspace, com a mesma política exata, e executar runtime/exports separadamente.
O consumidor continua com native FAIL quando os três ocorrem. Não instruir usuário
a relaxar seu tsconfig, incluir mysql2 ou aplicar supressão. Runtime/pack válidos
são evidências limitadas do candidato, nunca compatibilidade estrita/G3 integral;
G4/G5 continuam dependentes de provas próprias, sem waiver.

## 7. Parada e responsabilidades

Sem blocker humano adicional para o desenho estritamente delimitado do ADR0006.
Impossibilidade de preservar erro nativo, inferência/negativos, identidade ou
limpeza segura é blocker técnico: parar e relatar. Ampliar diagnósticos/versão,
aceitar nova falha, relaxar tipos ou publicar exige autorização própria; não usar
este ADR como permissão. Story/lifecycle/plano pertencem ao coordenador/SM/PO;
implementação a Dev009, verdict a QA. Esta entrega encerra no desenho documental.
