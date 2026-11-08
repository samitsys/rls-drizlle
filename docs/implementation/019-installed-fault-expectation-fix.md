# 019 — correção da expectativa individual em CLEANUP

Finding QA **X01-R6-01**. O batch aborta o doctor retido ao atingir o deadline;
o contrato legado desse target produz cancelled5. A falha do root rollback do
probe tem prioridade **global3/CLEANUP_FAILED**, sem reescrever o resultado
individual do doctor. R6 observou ambos os faults aplicados e cleanup físico real.

Coordenador corrigiu somente helper/validator/fixture sintética para `[1,3,5,null]`,
com assertivas explícitas de status cancelled e código CANCELLED no target2.
Acrescentada contraprova de um relatório interno coerente mas incorretamente3.
Global3, probe3, finding anterior, witnesses reais e cleanup físico obrigatório
permanecem intactos. Nenhum produto ou harness PG foi alterado, nenhum cast/flag
relaxado. Mudança pequena de expectativa interna, sem API externa nova.

R6 mantém FAIL e não foi reescrita. QA independente executará R7; não houve
gate/teste/DB pelo autor. Motivo: finding real de contrato de teste; não waiver,
retry de parser ou conversão dos resultados R6 em PASS. Docs/memória reutilizadas.
