# 019/X01 — isolamento da fixture instalada

Finding **X01-R4-01**: o setup legado e o helper offline X01 usavam `invalid.json`
no mesmo diretório. A criação exclusiva recusou corretamente a segunda escrita.

Correção mínima do coordenador em `tests/support/cli-x01-installed.ts`:
depois do help, criar um subdiretório único `x01-offline-*` com `mkdtempSync`
dentro do sandbox já owned e usar esses ports locais para todos os casos offline.
Isso também segrega inventários, outputs e symlinks próprios desses testes.
Inputs conectados legados continuam read-only e não mudam de path.

Preservados O_EXCL/O_NOFOLLOW, arquivos0600, goldens independentes, todas as
asserções e os dois faults BLOCKED. O teardown central existente continua dono
do sandbox completo, inclusive do novo subdiretório; QA comprovará a remoção.
Nenhum código distribuído, harness PostgreSQL, pin/config ou artefato anterior
foi alterado. Não houve teste/gate/DB executado pelo autor.

R4 validou1043 units,162 doctor e53 PG X01; essas provas mantêm seus alcances
e hashes históricos. Próxima QA deve revalidar o delta do harness e o instalado,
sem repetir as matrizes PG inalteradas por uma colisão exclusivamente offline.
Documentação Node26 `fs` da mesma tarefa reutilizada; sem API pública nova.
