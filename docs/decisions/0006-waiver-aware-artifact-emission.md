# ADR 0006 — Emissão de artefatos condicionada ao waiver exato

> Atualização pontual: [ADR0007](0007-g3-four-ts2420-waiver.md) amplia por aceite
> humano o multiconjunto exato de três para sete diagnósticos. Todos os controles
> deste desenho permanecem; não é nova autorização de relaxamento ou QA PASS.

Data: **04/11/2026**. Parecer: **Aria (@architect)**. Chamada manual.

**Estado: parecer técnico favorável ao desenho delimitado, condicionado à
implementação em story própria e revisão independente.** Não é novo waiver,
aprovação humana simulada, QA PASS, implementação ou aprovação de G3/G4/G5.
Detalhamento para Dev009: [009-emission-design.md](../implementation/009-emission-design.md).

## 1. Problema novo e fontes

- [ADR 0004](0004-drizzle-rc5-target.md): pin **`drizzle-orm@1.0.0-rc.5`** para
  desenvolvimento/integração; não selecionar outra versão automaticamente.
- [ADR 0005](0005-g3-known-types-waiver.md): somente três tuplas TS2307 exatas
  deixam de impedir avanço integrado; checagem integral e falha nativa visíveis,
  demais verificações PENDING e G4/G5 sem waiver.
- [Arquitetura](../architecture.md), §§5–9: preservar inferência, compilador
  TypeScript, ESM/NodeNext, subpaths e grafo integrado real.
- [Config base](../../tsconfig.base.json): `strict:true`, `skipLibCheck:false` e
  `noEmitOnError:true`. As três configs do pacote a herdam. `pretest` atualmente
  limpa `.test-dist` e compila; `build` limpa `dist` e compila declarations.
- [006](../implementation/006-drizzle-rc5-validation.md): os positivos usam
  `noEmit:true`; native exit **1** e três diagnósticos upstream. Não houve prova
  de emissão da biblioteca. [QA006](../qa/gates/006-drizzle-rc5-validation.yml)
  aprovou a investigação, não a compilação integrada.
- [Documentação oficial de noEmitOnError](https://www.typescriptlang.org/tsconfig/noEmitOnError.html),
  consultada em 04/11/2026: a opção impede arquivos JS/maps/declarations quando
  há erros. Controla emissão, não desativa a verificação de tipos.

Ao importar o ORM, o mecanismo atual impede gerar testes/build mesmo quando os
únicos erros são precisamente os já aceitos. Isso exige desenho novo de admissão
de artefatos; não demonstra um novo defeito do executor ou da referência.

## 2. Decisão e alcance da autorização

**É compatível com a autorização atual preparar artefatos locais por emissão
separada e condicionada, sem modificar a config base.** A autorização para avançar
a implementação com os três erros aceitos não permite dispensar tipos, mas admite
executar essa implementação sem transformar a falha aceita em sucesso técnico.

A distinção determinante é entre **checagem**, que permanece integral, e **política
de disponibilidade do artefato**, que passa a reconhecer o aceite humano existente.
`noEmitOnError:false` sozinho seria insuficiente e perigoso. Aqui só é permitido no
subprocesso emissor, depois da verificação estrita e classificação exata, com nova
checagem dos diagnósticos do próprio emissor antes de disponibilizar arquivos.

Condições inseparáveis:

1. `tsconfig.base.json` e as opções rigorosas herdadas permanecem intactos.
   Nenhum `noCheck`, `skipLibCheck`, transpile-only, shim, patch, mysql2, exclusão
   de grafo ou tipo frouxo substitui a checagem. O compilador local permanece TS
   **7.0.2**, no Node **26.13.0**, nesta implementação; mudança exige revalidação.
2. `npm run typecheck` continua propagando o exit nativo. Com os erros aceitos,
   termina não zero, nunca “tsc passou”. Um comando operacional separado pode
   retornar zero por **admissão sob waiver**, não por compilação estrita aprovada.
3. Checar todo `src` e `tests`, inclusive inferências e asserts negativos; checar
   também o projeto de emissão escolhido. Não reduzir includes para manter verde.
4. Admissão com erro exige **multiconjunto exatamente igual às três tuplas do
   ADR 0005**, no pacote instalado/resolvido RC.5 verificado. Paths parecidos,
   erro local, linha/coluna diferente, duplicata, tupla ausente, TS2578, erro sem
   arquivo ou diagnóstico não reconhecido bloqueiam. Contagem/código não bastam.
5. Zero diagnósticos com native exit zero segue fluxo limpo, sem alegar aplicação
   do waiver; não prova G3 integral. Zero diagnósticos com exit não zero é falha.
6. O emissor conserva a checagem completa e muda somente controles de emissão/
   destino. Sua saída fica isolada até validar diagnósticos, exit, completude e
   identidade dos inputs. Novo erro de declaration/emissão também bloqueia.
7. Em falha, nenhum output antigo/parcial é executado ou empacotado. Limpeza só
   dos destinos fixos e diretório temporário owned; recusar symlinks e serializar
   preparações. Evidências registram ambos os subprocessos e seus exits reais.

Este ADR **não supersede o ADR 0005** nem sua proibição de contorno técnico: não
remove, suprime ou altera diagnóstico algum. Detalha como materializar o avanço
local já autorizado. Não há autorização humana adicional necessária **para esse
recorte**. Se os controles não forem realizáveis, parar com blocker, não ampliar
o waiver por decisão do implementador. PO/coordenador alinham a story ao contrato;
QA independente verifica a implementação antes de qualquer conclusão de entrega.

## 3. Alternativas concretas

| Opção | Benefício | Custo/risco e decisão |
| --- | --- | --- |
| A — Manter somente `noEmitOnError:true` e esperar upstream | Nenhuma mudança de pipeline | Impede runtime/build pelo mesmo motivo já aceito; não atende ao avanço autorizado. Não escolhida. |
| B — Verificar integralmente, classificar exatamente e emitir em staging condicionado | Preserva erro nativo, inferência e bloqueio de regressões; permite testar candidato local | Exige parser fail closed, controle de inputs e testes do runner. **Escolhida**, condicionada aos controles desta decisão. |
| C — Trocar `noEmitOnError` na base ou emitir indiscriminadamente | Implementação curta | Facilita executar/empacotar código com novos erros. Rejeitada. |
| D — Bundler, `noCheck`, type stripping ou transpile-only | Gera JS sem o bloqueio de emissão | Não demonstra tipos nem declarations e acrescenta outro caminho de build; não substitui o contrato. Rejeitada. |
| E — Driver extra, shim/patch, `skipLibCheck`, mudança do pin ou apagar inferência | Pode alterar o resultado aparente | Expressamente fora da autorização; rejeitada. |

Não se afirma ganho de performance. O custo de duas passagens do compilador e
hashes é aceito para separar decisões e evitar falso sucesso; não introduzir cache
de admissão ou framework de build para otimização especulativa.

## 4. Status, consequências e limites

Separar no relatório: `compilerExitCode`, `emitterExitCode`, diagnósticos completos,
aceitos/demais, `admission`, `wrapperExitCode`, testes runtime e validação de pacote.
O emissor pode ter exit diferente do checker ao gerar arquivos com erros; não
atribuir a ele o exit 1 histórico de 006. Exigir caracterização real em TS7 antes
de habilitar essa via, sem converter status não zero do compilador em zero.

Quando aplicado: **G3 — waiver parcial dos três TS2307; demais verificações PENDING
e obrigatórias**. Testes runtime podem passar e artefatos podem ser preparados sob
waiver enquanto a compilação estrita continua falhando. Build/exports/declarations,
engines, inferência e consumidor exigem evidência própria. Instalar um tarball e
executá-lo não transforma typecheck falho em compatibilidade estrita.

G4/G5 continuam sem waiver: PostgreSQL real, role efetiva, Nest/HTTP e consumidor
empacotado não herdam aprovação deste pipeline. Falha de segurança, runtime,
exports ou instalação bloqueia normalmente. Nenhuma publicação, mudança de
`private`, range de peers, subpath do executor ou extensão do harness host `pg` é
decidida aqui; seguir a arquitetura e a story correspondentes.

## 5. Verificação desta entrega

Somente dois documentos novos. Sem código, instalação, gates, DB/Docker, pack,
alteração de arquivos de outro owner ou agentes adicionais. Git ausente no ambiente
e `.git` ausente no diretório; não foi inicializado. `RTK.md` herdado não encontrado.
Memória consultada no escopo **Nortrez/rls-drizzle**: briefing, handoffs e query
sobre emissão/waiver; somente contexto da sessão coordenadora, sem decisão anterior
adicional. Handoff da sessão ainda ativa não foi consumido por este worker.

Baseline documental conferida: `tsconfig.base.json` SHA-256
`70f2711d19eac74e66b12a57db7d9786651e8e1043ce3b4329bbca7a30f1e036`;
ADR0005 SHA-256 `0c84c95bbf86736a2b94fe19fb404586dae5dfb13c35dd457c44e9e4c3dfea62`.
Último gate verde do core consultado, **não reexecutado nem estendido à RC**:
[008-gates.json](../implementation/evidence/008-gates.json), SHA-256
`499c2692987606e54550c309c57602fb1fe4c0f86d87a9e0e3fc3a5549cdc1c3`.
Links locais, fences e whitespace desta entrega são verificados read-only.
Autor não concede verdict de QA nem transiciona stories.
