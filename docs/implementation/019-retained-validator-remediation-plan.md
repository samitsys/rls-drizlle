# 019 — remediação do custo da validação independente

Finding **X01-R7-01**, não problema de RLS: todos os77 casos funcionais do consumidor
passaram, mas o entry não finalizou a checagem independente das emissões retidas.
Uma análise offline confirmou report-check concluído e emission-check sem conclusão
no budget30s; não é perfil de CPU nem prova de causalidade pelo erro DNS.

Há dois padrões de custo estático: `canonical` chama `field` por chave e `field`
revalida todos os descriptors; `graphPairs` repete a mesma varredura por input.
Nos mapas reais5771/10051 isso compõe inspeção quadrática de descriptors.

## Delta autorizado do validador privado

- Validar dados próprios/prototype/symbols/descriptors uma vez por objeto/snapshot.
- Canonicalizar em ordem de chaves idêntica, lendo somente descriptor values
  validados; sem invocar getters ou substituir a prova por hashes declarados.
- Graph lookup sobre snapshot local validado, sem uma varredura inteira por nome.
- Sem cache global que confie em objetos mutáveis em chamadas futuras.
- Preservar todos os checks de bytes/preimages/graph/config/native exits/pins/
  ordinais/TSFILE/identidade/ownership/negativos. Sem relaxar limites ou budgets.
- Somente `tests/installed-consumer.integration.ts` e `package-content.test.ts`;
  nenhuma API pública, produto, driver, schema ou dependência nova.

Testes devem exercer mapas grandes e equivalência dos hashes, além de rejeitar
descriptors/inputs/provas alterados; counters determinísticos quando apropriados,
sem benchmarks inventados ou limiar de CPU flaky como substituto de integridade.

Autor não executa gates/testes/DB. QA após freeze executa os gates uma vez,
primeiro verifica o validator corrigido sobre os preimages R7 já preservados
offline e só então consumidor/exemplo, evitando repetir todos os faults contra
o mesmo bloqueio conhecido. Sem restaurar receipts, bypass ou timeout aumentado.
Reutilizar provas source/PG intactas com seus hashes e alcances. Todos os processos
e recursos próprios continuam sujeitos a cleanup comprovado na mesma execução.

Históricos R1–R7 imutáveis; R7 permanece FAIL até novo parecer. Motivo da nova
execução: finding real do tooling e código de teste corrigido, não retry de coleta.
Memória/docs da tarefa reaproveitadas; refactor interno sem API externa nova.
