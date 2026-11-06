# ADR 0010 — mysql2 instalado e admissão dos quatro casos undefined

Data UTC:06/11/2026. Decisão humana aceita; integração de gates em implementação.

## Direção humana posterior

O usuário instruiu explicitamente:
1. “instale o driver”;
2. “nesses casos aceite o undefined — isso nao é um problema de rls”;
3. bloquear somente problemas que comprometam RLS, instalação ou a própria lib.

Esta decisão substitui a proibição anterior de instalar mysql2 e o multiconjunto
de sete do ADR0009 de G5. Não muda DrizzleRC.5 nem o runtime PostgreSQL/pg.

## Instalação e escopo

`mysql2@3.24.6` exato, observado no registry público, engines `node>=8.0`, MIT.
Documentação oficial consultada via grounded-docs: instalação normal e tipos
embutidos, incluindo `mysql2/promise`; sem native bindings. Não é suporte MySQL da
biblioteca e não cria conexão/banco MySQL.

Instalação normal realizada com Node26.13.0/npm11.20.0 e `--engine-strict`, exit0:
`npm install --save-dev --save-exact --workspace=packages/tenancy mysql2@3.24.6`.
Pin físico, manifest e lock confirmados3.24.6, integridade registrada. Evidência:
`docs/implementation/evidence/014-mysql2-install.json`.8 pacotes adicionados,
apenas a entrada workspace preexistente mudou no lock; demais entradas preservadas.
Grupo e temporários próprios ausentes após a mesma execução.

O mesmo devDependency será materializado nas fixtures Nest/exemplo para resolver
os imports Drizzle fora do monorepo. Não adicionar dependência runtime/peer MySQL
ao pacote ou à fixture core-only. Preservar archives/emendas anteriores e registrar
nova proveniência dos manifests, sem autoaprender hash do checkout.

## Admissão dos casos undefined

Aceitar os quatro TS2420 específicos de policies/roles PostgreSQL/Cockroach já
comprovados, exatamente nos paths/posições/message hashes da tabela ADR0009.
Não desligar `exactOptionalPropertyTypes` globalmente nem patchar declarations de
terceiros: admitir esses quatro erros upstream preserva o contrato de tipos da
biblioteca inteira. Não significa compilação corrigida nem problema RLS resolvido.

Admissão ativa G3/G5: CLEAN/native0 ou **EXACT_FOUR_WAIVER**, native1 com exatamente
quatro TS2420 autorizados, multiplicidade1. Emissão condicionada conserva native2
e o mesmo multiconjunto. Registrar números efetivos; não alegar TSC/G5 PASS.
Os três TS2307 por mysql2 ausente não integram o novo conjunto: reaparecimento
exige corrigir instalação/resolução, não admitir silenciosamente sete de novo.

Preservar emissão isolada e verificada ADR0006/0009, agora com quatro tuplas.
Preservar todos os negativos existentes, inclusive23 legados e11 contextuais
integrados015–017: cada removed/repaired exige suas rejeições locais exatas mais
o mesmo upstream da baseline (27 ou15, respectivamente, no caminho com quatro).
Native1, posições/codes/mensagens e restauração dos sources continuam verificáveis.
Sem noCheck/transpile-only, skipLibCheck ou alteração das configs rigorosas.

G3 original009 deve reconhecer o novo conjunto sem perder nenhuma contraprova,
inferência ou mutação. Status/outcome de avanço experimental permanecem distintos
de PASS. Manter exits, inventários/inputs/outputs e todos os casos/oracles atuais,
inclusive contextuais, em vez de presumir a contagem antiga de41 casos.

## Preservação e critério de parada

A mesclagem015–017 é trabalho existente do usuário; não reverter. M4 registra972
testes e build58, em snapshot próprio, sem validar automaticamente esta mudança de
dependências. Não emprestar receipts desse snapshot nem reutilizar tgz124a6 antigo
como se contivesse a evolução contextual. Próximo artefato exige build/pack reais
da árvore atual; todas as novas lanes devem usar esse mesmo digest corrente.

Corrigir sem nova consulta tudo que estiver no escopo autorizado. Registrar e
prosseguir com pendências cosméticas/administrativas ou alertas comprovadamente
sem efeito em RLS, instalação ou funcionamento/confiabilidade da lib. Não criar
gates artificiais nem repetir produto por parser/formato: reanalisar o mesmo raw.

Interromper por comprometimento real de RLS, instalação ou funcionamento/segurança/
integridade da lib, ou requisito externo que só o usuário possa fornecer. Antes de
elevar novo diagnóstico, avaliar causa/impacto; não transformar automaticamente
qualquer aviso em impedimento nem esconder falha real ou neutralizar teste.

G4, autenticação/autorização, PostgreSQL, contratos públicos/exports/bin, inferência,
process drain e cleanup continuam exigindo evidência. Nada autoriza chamar teste
falho de PASS, apagar trabalho, mudar pin Drizzle, publicar/push/PR ou alterar
recursos externos. QA independente valida uma rodada após os deltas; consumidor
e exemplo usam o mesmo novo tgz corrente. Conclusão local permanece experimental.
