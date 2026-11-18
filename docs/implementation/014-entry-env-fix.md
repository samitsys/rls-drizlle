# 014 — Reconciliação ENV wrapper → entry

**AUTHOR_PENDING_QA — F014-ENTRY-01 HIGH.** Frente registrada
`local-candidate-entry-env-fix`. Finding não fechado; sem contrato/waiver novo.

QA reutilizado: `3a322ab662fa3e4895d32f131a06c935bbef937b38e79fdee268a56b5a2f10e4`.
39/39 focal,569/569 full e receipts52/88 são fatos históricos9148/3a322, não
resultados deste delta. A tentativa anterior parou antes de pack/G5 por ENV.

## Delta focado

- O entry conserva a fence original, mas permite nomes exatos case-insensitive de
  userconfig/globalconfig **somente após** reobservar arquivo canônico sob TMP
  aprovado, regular/nlink1, vazio e sem symlinks. Usa `readBoundFile(path,0)` já
  existente: O_NOFOLLOW, bound de crescimento e consistência FD/named dev/ino/
  size/mtime/ctime. O leitor não foi alterado.
- `assertEntryEnvironment()` é o guard real usado por `main` e contraprovas,
  extraído como export **privado do arquivo de teste**, não do pacote. Sem env/FS
  fake, callback, flag de teste ou mudança de RuntimeReport/IPC/authority.
- Wrapper rejeita configs não canônicos/links e tamanho diferente de0 antes da
  lease. SECRET também é rejeitado ali, alinhando a fence já existente no entry.
  Identidade Node real e PATH fechado permanecem intactos.
- Os seletores validados **não são removidos**: supervisor009 herda os mesmos
  nomes/valores explícitos. Entry valida cada alias, sem retornar após o primeiro
  válido; alias ruim ou secret posterior continua bloqueado.

## Autocheck estático de filho/fallback

Wrapper valida → mantém ENV → supervisor original herda → entry relê configs
independentemente → parse/ownership/asserts existentes continuam obrigatórios.
Não se exige que os configs do collector estejam no novo runRoot do wrapper.

Sem remoção de seletores, não se introduz fallback para user/global externos.
As operações npm posteriores já constroem ENV próprio com HOME/cache e configs
vazios explícitos; esses call-sites foram lidos apenas para esta conferência e
não alterados. Não houve import/execução de entry/runtime pelo autor.

## Contraprovas autoradas — NOT_RUN

- **T014-E01:** wrapper real com argv inválido pré-lease → filho real com ENV
  herdado → guard real do entry. Uppercase/lowercase/aliases mistos e cache devem
  admitir configs vazios e preservar cada seletor; apagar chaves falha o teste.
- **T014-E02:** guard real e wrapper rejeitam arquivo não vazio, symlink, hardlink
  nlink2, diretório, missing, `./`, fora-TMP e relativo; aliases bons não ocultam
  outro ruim. Secrets e NODE_OPTIONS/NODE_PATH/RLS014 mantêm rejeição.
- Fixtures serão criadas **somente pelo QA ao executar testes**, em root exclusivo
  `014-entry-env-unit-*`; cleanup verifica dev/ino e confirma ENOENT. Nenhum recurso
  retido do QA atual foi lido, adotado ou manipulado. Saída: códigos/booleans, nunca
  bytes de config, env, paths ou Error bruto.

## Freeze e evidência reversível

| Arquivo | Before SHA-256 | After SHA-256 |
| --- | --- | --- |
| `packages/tenancy/scripts/run-consumer.mjs` | `f6bd076809174f48fc5628238962a194347cc390fec9f7c42e5f185346cb6d66` | `dc36f4c877cb5dd6e80c4a4c8595e1333d5b0dcb61ddbe39b7e7480ec191dac4` |
| `packages/tenancy/tests/installed-consumer.integration.ts` | `bb72055288d720c95b4413352c5916b0a3ee2acf3b33421b72a7b383b4e8d8fc` | `43dbfa02106fa32f92d7df23f4997c0c2191138e428488cd3af49ebea4500c82` |
| `packages/tenancy/tests/package-content.test.ts` | `98e3b4ecdc8fdf9c3f169109b498b88fd819b2100146691d7002eeca04d56d77` | `2d5fb276642400b1d2e65bab10f6943cd4462cc23ed21316243513bcf9754413` |

Baselines/no-symlink conferidos antes do patch. Inversão exata dos edits recupera
os três hashes; readers/assertInstalledReport/41IDs/parse/authority/23 negativos
fora do delta preservados. Sem suporte/produção/manifests/pins/flags/009 alterados.

[JSON curto](014-entry-env-fix.json), sem fontes antigas integrais ou old records:
`1386aa874d33de9fdfe3c7957e301cec6b3df40e49beb9309ccbfa51abc6cf73`.

Execuções: baseline/hash+QA3a322; patches/contraprovas/autocheck textual; inversão/
serialização/readback. Motivo: finding novo, sem reabrir10 grupos. Docs Node26
child_process/fs/test e npm11 scripts válidas da tarefa reutilizadas; nenhuma API
externa não documentada, nem certificação de patch inferida.

**Zero Node/JS/import/runtime/npm/compiler/gates/pack/rede/DB autorais.** Tudo novo
NOT_RUN; QA independente executará. Cleanup autoral: **0 recursos criados, 0 resíduos
próprios**; **não** se declara cleanup global0 dos recursos retidos pelo QA.
Sem subagentes/polling/autoaprovação ou escrita em ledger/story/AGENTS/consumidor externo.

Memória consultada: **sim**,3a322/9148/7e7f/612d/83aef e query de ENV reutilizados.
**Exatas7/native1 não é PASS; G5 strict0 obrigatório.** Parada no delta + dois reports,
AUTHOR_PENDING_QA, sem tocar lease/TMP/cleanup paralelo.
