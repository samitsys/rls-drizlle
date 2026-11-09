# 019/X01 — correção mínima após QA R2

Finding: **X01-R2-01**, dois TS18046 no sanitizer do suporte instalado.
O coordenador aplicou uma linha de controle de fluxo interno: `return fail()`
em vez de `fail()` no guard de `summary`. A função `fail` continua lançando
o mesmo erro fixo; o retorno explícito torna o ramo terminal para o narrowing.
Nenhum cast, supressão, relaxamento de flags ou mudança da validação em runtime:
string obrigatória, limite256 e rejeição0x00–0x1f permanecem idênticos.

Path alterado: `packages/tenancy/tests/support/cli-x01-installed.ts`.
Nenhum outro código/teste, receipt ou evidência histórica foi alterado.
Correção interna inferior a20 linhas, sem API externa ou mudança de segurança;
execução direta do coordenador conforme regra de proporcionalidade do projeto.
Não houve gate, compiler, teste, produto ou recurso de DB executado nesta correção.

QA independente reavaliará no freeze R3. R2 continua **FAIL** até novo parecer;
a alteração não constitui autoaprovação. Motivo da nova rodada: finding real e
código novo, não retry de coleta. Memória e evidências R1/R2 reaproveitadas.
