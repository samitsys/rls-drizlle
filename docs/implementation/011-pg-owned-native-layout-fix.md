# 011 — Delta de layout do snapshot privado

**NATIVE_LAYOUT_FIX_READY_FOR_DELTA_QA.** Correção documental/instrumental pelo
coordenador: quatro linhas no provision privado, sem alterar produto, testes,
verifiers ou configuração. Não é fechamento QA nem autorização de runtime.

## Finding e alteração

`PG-NATIVE-ADMIT-LAYOUT-01`, do
[`QA nativo`](../qa/011-pg-owned-native-validation.md), é incompatibilidade do
materializador com o contrato original de `snapshot()`/`walk()`: o shared não
materializava `packages/tenancy/src` quando não havia arquivos nesse diretório.
O stderr capturado era genérico; não se afirma ter capturado ENOENT ou stack.

Depois de escrever os arquivos congelados e antes de copiar dependências, o
provision agora cria explicitamente os diretórios `src`, `tests` e `scripts` do
pacote em ambas as árvores, conferindo diretório real, não symlink. Não adiciona
arquivo TS fictício, exclui inputs ou torna `walk()` permissivo. Diretórios já
existentes são preservados. Todos os arquivos, flags e cinco outros artifacts
continuam iguais; o full14 permanece `0f400f31…f428299`.

## Reconstrução e identidade

Base imutável: `011-pg-owned-native-binding-fix.json`, SHA
`86ad24b0a4f112f7b8ece008db916311e23adc4f847830ff4f89106ce55b6beb`.
O [JSON deste delta](evidence/011-pg-owned-native-layout-fix.json) contém o provision
integral, diff e receita: copiar `/reboundRecord` da base e atualizar somente
`sourceUtf8`, `sha256`, `utf8Bytes` e `lines` do artifact `provision.py`.

- Provision before: `822d96f2b8ad38b6944b5ae1858d3a032113c417b5fead1a2868552876edcc72`.
- Provision after: `17dee6276d9224e8306a4e4d59bb935ef00fd5ebe9917395f937ad6f9c99fb38`.
- Record reconstruído, JSON compacto UTF-8 sem newline:
  `fe92ecebbf6baa27eff1c6bee4e7781a53f34f7327fcc4b806b8b722eef528f8`.

Não modificar o record base, parent, binding, receipts ou guards. QA independente
deve conferir o delta e o layout antes de nova admissão/execução despachada.

## Evidência anterior reutilizada e limite

O QA `7d3daf05…358ab9` preserva o preparo new completo, sete tuplas exatas e zero
novas, mas nenhuma admissão shared ou cenário nativo. Seus 149 arquivos arquivados
são evidência histórica suficiente para revisar a parte new, não autorização para
relocar/reescrever o receipt antigo ou executar sem admissão do snapshot efetivo.
O TMP anterior foi removido; uma nova admissão ligada ao novo path privado deve
usar verifiers originais, preservando esse motivo e os raw anteriores. Não repetir
501 testes, SQL21, handoff2 ou probe upstream.

Execuções desta correção: leitura do QA/base; transformação de texto e hashes em
RAM; patch dos dois records; conferência de reconstrução e preservação. Zero JS,
compiler, gate, DB, Pool, proxy, subprocesso gerenciado ou TMP criado. Nenhum recurso
próprio residual. Próximo passo: revisão independente e admissão condicional.

**Memória consultada: sim** — QA7d3daf, FINAL86ad e contrato original009 reaproveitados.
