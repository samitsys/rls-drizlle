# 014 — Contraprovas offline de closure e lista npm

**ARCHIVE_COUNTERPROOFS_AUTHORED_NOT_RUN**, 05/11/2026. Frente previamente registrada
`local-candidate-archive-counterproofs`; novo motivo: findings Dev3 F014-RUN-05/07
do QA JSON `407190ce74c40b0e49719437ebd99e177ea902d0b0036d557c5e700a3eb41d63`.
Lidos MD298 e os dois findings do JSON imutável. Não é review ou correção do Dev3,
fechamento desses findings, execução de testes ou nova rodada de contratos.

## Escopo e integridade

Somente append em `packages/tenancy/tests/package-content.test.ts`. Baseline
conferido antes do patch, sem symlink no target/ancestrais:
`b39619c79a5233b807f57bc57a75e7075512f912e5cbc8e3610d38f61d668f16`,
76.529 bytes/795 linhas. Ambos os reports novos estavam ausentes inclusive symlinks.
Não se leram suporte/wrapper Dev3 WIP nem seu FINAL antigo para adotar implementação.
Foram reutilizados apenas builders/oracles já existentes neste fonte Test2.

## RUN-05 — closure do root, sem ban global de opcionais

**T014-A01, runtime:** positivo mantém root independente e inclui imports opcionais
legítimos em Nest JS/d.ts e CLI JS/d.ts (`@nestjs/core`, `@nestjs/common`,
`reflect-metadata` já anunciados como opcionais no manifest sintético existente).
Um inspector que simplesmente proíba Nest/opcionais globalmente falha nesse positivo.
Negativo direto acrescenta bare import opcional somente ao root JS.

Segundo par positivo/negativo: root faz side-effect import relativo de root-hop,
que reexporta root-leaf. O positivo tem leaf independente; o negativo acrescenta
o bare import opcional somente à leaf JS alcançável. Root conserva seus exports
públicos originais; os novos arquivos são declarados no buildFiles/inventário.

**T014-A02, declarations:** mesmos positivos de subpaths permitidos; negativo
direto muda apenas root d.ts para importar peer opcional. No par transitivo, somente
root d.ts alcança hop/leaf por specifiers `.js` correspondentes às declarations.
Os arquivos JS correspondentes também estão presentes; a leaf runtime continua
independente no negativo. Conferir só root JS ou só bare imports diretos não basta.

**Isolamento:** cada cenário recebe TAR, PackAuthority e npm record construídos dos
seus próprios bytes, com todos os members/hash/size/mode/buildFiles e metadata
corroborante/SRI coerentes. Não reutiliza autoridade A sobre bytes B para obter uma
rejeição genérica de integridade. Os wrappers `inspect/authority/archive/npmRecord`
existentes chamam a função **real** inspectCandidateArchive. Novos helpers somente
montam dados; nenhum parser, traversal model, framework ou inspector falso.

Esperado, **não observado**: ambos os positivos admitem; root direto/transitivo
opcional recusa separadamente em runtime e declarations. As strings JS/d.ts são
bytes de fixture: nunca importadas, emitidas ou executadas como aplicação/Nest.

## RUN-07 — bijeção da lista corroborante

**T014-A03:** mesmo archive e mesma autoridade válidos para os dois calls. Primeiro
o inspector real recebe a lista nominal. Depois troca **só um path**: a entrada q
`dist/nest/index.js` vira p `dist/drizzle/index.js`, já presente na lista.
Os dois members têm mesmo tamanho/modo (precondição explícita do teste).

Conservados count/list length/entryCount, soma dos tamanhos/unpackedSize, cada size
e mode por posição, tgz bytes/size/SHA1/SRI. Os dados ainda apontam individualmente
para arquivos reais anunciados, mas p aparece duas vezes e q nenhuma. Checks locais
apenas conferem esse arranjo de metadata; não implementam parsing/decisão do inspector.
Assim não há missing/extra TAR, hash/SRI errado ou size/mode errado como outra causa.

Esperado, **não observado**: nominal admite; duplicata+omissão recusa pela falta de
bijeção. npm permanece corroboration, nunca autoridade do conteúdo.

## Freeze, diff e preservação

Depois:82.284 bytes/870 linhas, SHA
`e45cf7a49339a0139b7438d58e5bb1c264e77da8570220558e2a0073ae6a72d3`.
Prefixo anterior completo recuperado por corte no marker do append: SHA b396 exato;
os34 grupos anteriores e seus bytes não foram modificados. Acrescentados75 linhas/
5.755 bytes, três grupos A01/A02/A03: **37 autorados,0 executados nesta autoria**.

Diff completo UTF8 n=3 reconstruível pelo JSON:6.122 bytes, SHA
`fc5f6500f7c72aa5bf38324be56e7a47a7ab838f1121420ed06c9610f44adc71`.
Fonte completo depois está no target real, não apenas no record. Receita de append
e hashes permitem recuperar baseline e todos os hunks em RAM sem Git/mtime/WIP.

Entry preservado `bb720552…4e8d8fc`, fixes JSON9c80811d preservado por hash; QA407190,
contratos2470/8438/old records, suporte/wrappers/manifests/23 negativos/templates11,
AGENTS/README/story/ledger/plano/status não alterados. Nenhuma API compartilhada
ou import de biblioteca novo. Não se congelou a frente Dev3 em edição.

## Documentação, execuções e parada

**Nenhuma API externa nova usada.** Lógica interna/fixture bytes/asserções sobre
API privada inalterada: consulta grounded-docs dispensada pela exceção expressa.
Node26.13.0 built-ins e TS7.0.2 já consumidos, sem mudança de API/pins. Referência
npm11 `https://docs.npmjs.com/cli/v11/commands/npm-pack`, informada como já consultada
via MCP na tarefa, reutilizada como contexto; nenhuma consulta/rede nova ou comando
npm pack foi feito. Bijeção/closure são os guards internos sob teste.

Execuções, todas **finding**: A1 QA/baseline/proteções/ausências; A2 append dos três
grupos; A3 texto/hash/reconstrução e inventário37; A4 estes dois reports/readback.
Sem falha de coleta/hunk, retry de gate ou retrabalho de prompt. Nenhum autor QA,
subagente/poll/supervisor/publicação/push/PR/consumidor externo write. Uma QA conjunta após
fan-in Dev+Test pertence ao coordenador/revisor; não iniciada por este autor.

**Zero Node/JS/npm/TSC/lint/test/build/pack/install/audit/network/DB/resources**.
Cleanup0 por não alocação: zero TMP/produto child/Pool/socket/HTTP/PG/container/rede;
sem inspeção de recursos de outros owners. Só o fonte e dois reports pretendidos.
G3 exact7/native1 não PASS; G5 zero obrigatório/NOT_RUN, sem novo waiver.
**Memória consultada: sim, por reuso** de407190/2470/8438/fixes aceitos. Sem página
ou handoff. Parada no fonte congelado+2 records, sem aprovação ou fechamento de finding.
