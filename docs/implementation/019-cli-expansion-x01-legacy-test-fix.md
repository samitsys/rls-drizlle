# 019/X01 — reconciliação do teste legado doctor

Finding **X01-REC1-01**: a lista legada de comandos inválidos incluía `init` e
`check` e exigia schema1, contrariando o contrato X01 aprovado de schema3.
O coordenador separou somente esses dois casos e acrescentou assertivas fechadas
de raiz, status, scope, findings, checks e details para os erros de input schema3.
`assertJsonReport` V1/V2, seus negativos e os comandos realmente desconhecidos
permanecem sem relaxamento. Nenhum código de produto/harness foi alterado.

Path: `packages/tenancy/tests/doctor.integration.ts`.
SHA256 atual: `ce642ef9e13d72f445bf1da85b09a6965213174a2dd5d35df81dfa76f4e4cad3`.
Freeze31: `24c49ea8930745860564aaafb6df09b7f073e027fc62cd3ce9b77b0495ecd8cc`;
os30 arquivos do freeze R3 permanecem idênticos. Mudança pequena exclusivamente
de expectativa de teste, conforme regra de execução direta do coordenador.
Sem gate/teste/DB executado pelo autor; QA independente reavaliará.
R3/recovery1 e seus61 positivos conectados permanecem evidência histórica própria,
não são nova aprovação. Motivo da reavaliação: finding real de contrato de teste.
