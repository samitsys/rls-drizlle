# 014 — Triagem evidencial das pendências de licença

Data: 2026-11-04. DevOps/auditor, preparação da etapa11/AC5 da story014.
**Não é QA, aprovação jurídica, exceção de risco ou aceite do candidato.** Draft
preservado. O [inventário original](014-dependency-license-inventory.md) não foi
alterado nem reexecutado; esta entrega aprofunda somente seus findings de texto
Drizzle/binding oxlint e termos adicionais do NOTICE TypeScript.

## Resultado

Quatro tarballs exatos foram obtidos por HTTP GET e **todos conferiram com o
SHA-512/SRI do lock antes de abrir o archive**. O quarto é o compilador nativo
TypeScript: necessário para verificar o segundo NOTICE, não expansão do inventário.
Manifest/textos selecionados são byte-identical aos instalados.

| Alvo | Declaração em lock/instalado/tarball/registry | Texto identificado no tarball | Fonte exata |
| --- | --- | --- | --- |
| `drizzle-orm@1.0.0-rc.5` | Apache-2.0 nas quatro fontes | Nenhum LICENSE/NOTICE/etc. identificado pelo scan | `gitHead` ausente em metadata e manifest: commit upstream não comprovado |
| `@oxlint/binding-darwin-arm64@1.91.0` | MIT nas quatro fontes | Nenhum LICENSE/NOTICE/etc. identificado pelo scan | `gitHead` ausente; repository/directory não identificam commit |
| `typescript@7.0.2` | Apache-2.0 nas quatro fontes | LICENSE Apache, NOTICE e licença MIT de `vendor/vscode-jsonrpc` | `gitHead` publicado; lookup do repo/commit declarado retorna HTTP404 |
| `@typescript/typescript-darwin-arm64@7.0.2` | Apache-2.0 nas quatro fontes | LICENSE Apache e NOTICE idênticos aos do compiler | Mesmo repo/`gitHead`, mesma pendência de fonte; sem repetir a consulta |

**Missing text não é unknown do campo de licença.** Apache-2.0/MIT estão declarados
nos pins examinados. O que falta em Drizzle/oxlint é texto suplementar identificado
no payload e uma ligação comprovada a uma fonte exata para supri-lo. Não substituir
por licença de parent, referência, tag ou `main`, nem chamar isso de compliance PASS.
Também não há evidência para dizer que a ausência decorre de instalação defeituosa:
ela se repete no archive verificado.

## Aquisição e integridade

Fontes: URLs exatas `resolved` de `package-lock.json`; GET de cada versão no
`registry.npmjs.org`; um GET do commit publicado no GitHub. Sem dist-tags flutuantes,
`npm view`, install/ci/audit, clone, execução de tarball ou scripts lifecycle.
URLs, SRI integral, HTTP status/Date/ETag, hashes das respostas, campos pertinentes
e paths/hashes dos membros estão no [JSON](evidence/014-license-findings-triage.json).
`Date` HTTP **não** é data de publicação; o endpoint de versão não forneceu `time`.

| Archive | Bytes comprimidos | Membros / bytes declarados expandidos | SHA-256 dos bytes baixados |
| --- | --- | --- | --- |
| Drizzle RC.5 | 3.060.689 | 4.985 / 17.842.566 | `1fb4358a42bb41ab672bd5b34cc6a03ebe1ec7509875d22c6a3accdd20e9c842` |
| binding oxlint arm64 | 5.706.045 | 3 / 12.381.704 | `428aa70f098ee5c91be3d7ba5a3938039d806d432b93fcc4783690b8fe85c169` |
| TypeScript | 365.612 | 416 / 2.497.498 | `da2513f4b95176d6dde8b51aab7afe8a927656c9d277369793f77f7e59371c08` |
| TypeScript arm64 | 9.270.373 | 113 / 27.498.111 | `902e2fe1cf0799198ef902c6b8c310a450fef629a6baba41d45641ef75c04ebd` |

Os `fileCount`/`unpackedSize` publicados coincidem com a enumeração dos archives.
Todos os oito GETs registry/tarball retornaram200. Nenhum nome absoluto/`..` ou link
foi encontrado. Nenhum archive foi extraído no filesystem; somente leitura de
membros regulares por `tarfile`/`BytesIO`, sem carregar código ou binários.

Limites efetivos: metadata 2MiB, tarball 96MiB, até 100.000 membros/512MiB de soma
de tamanhos declarados, até 1MiB por membro selecionado, timeouts45s registry/30s
GitHub. Redirect de registry para outro host é recusado. O scan seleciona nomes
LICENSE/LICENCE/COPYING/COPYRIGHT/NOTICE/THIRD-PARTY e manifest; não é análise de
copyright dentro de todo código/binário. Os READMEs sem texto de licença já tinham
sido examinados no inventário, sem necessidade de relê-los nesta rodada.

SRI prova correspondência dos bytes ao lock, **não** autoria, reproducible build,
assinatura, attestation ou correspondência completa de source. Corpos baixados
ficaram somente em memória; não se retiveram tarballs nem arquivos temporários.

### Upstream exato

- Drizzle publica repository `drizzle-team/drizzle-orm`, mas não `gitHead`.
- binding oxlint publica `oxc-project/oxc`, directory `npm/oxlint`, sem `gitHead`.
  Isso não autoriza atribuir um commit do parent ao binário do binding.
- Ambos os TypeScript publicam `microsoft/TypeScript` e
  `2bd066d87f5bafd315be9f40889d0a60b9e58e0b`, também nos manifests verificados.
  O GET
  `https://api.github.com/repos/microsoft/TypeScript/git/trees/2bd066d87f5bafd315be9f40889d0a60b9e58e0b`
  retornou **404 / Not Found** às `2026-11-04T23:08:52.365584Z`; corpo de110 bytes,
  SHA-256 `8c177a38af7c68d455e9554231def022cc2bcf62c1d3dab3626aaf5c319a5e04`.
  O processo registrou a falha HTTP e terminou exit0; **não** é sucesso de proveniência.

Não concluir que o commit nunca existiu, nem adivinhar outro repositório por ser
um compilador nativo. Não houve fallback para branch/tag ou fonte sem vínculo.
**Proveniência source-commit continua não comprovada**; a evidência de licença
efetivamente disponível é a contida nos tarballs identificados pelo lock.

## TypeScript: licença própria, LicenseRef e material incorporado

`package/LICENSE` contém Apache License2.0, hash
`a7d00bfd54525bc694b6e32f64c7ebcf5e6b7ae3657be5cc12767bce74654a47`.
`NOTICE.txt` tem48.860 bytes/436 linhas e hash
`f5c708b59114507b8b27b48181b6883d106bbca0c1634bbee45b5e344237b66b`,
igual no compiler, no binário arm64 e nas respectivas instalações.
O NOTICE afirma na linha4: **“This software incorporates material from third parties.”**
Ele não é uma nova licença única para todo compiler, muito menos para esta biblioteca.

### O único LicenseRef, em quatro componentes

| Componente declarado pelo NOTICE | Versão | Heading / repetição da expressão |
| --- | --- | --- |
| `golang.org/x/sync` | v0.21.0 | linhas254 /263 |
| `golang.org/x/sys` | v0.46.0 | linhas269 /291 |
| `golang.org/x/term` | v0.44.0 | linhas297 /306 |
| `golang.org/x/text` | v0.38.0 | linhas312 /335 |

As oito ocorrências são da expressão
`BSD-3-Clause AND LicenseRef-scancode-google-patent-license-golang`.
Essas quatro seções apresentam heading/copyrights e repetem a expressão, **não o
texto da licença de patentes referenciada nem uma definição do LicenseRef**.
`AND` não pode ser apagado para concluir “apenas BSD”. O nome do identifier não
substitui o texto e não demonstra seu alcance. Resolução/normalização SPDX e fonte
efetiva dos componentes permanecem **PENDING**. O lookup exato publicado não permitiu
buscar uma definição na fonte; não foi consultado catálogo ou repo de scanner alheio
para presumir que a definição seria a mesma.

### Demais termos: escopo observado, não interpretação jurídica conclusiva

| Trecho do NOTICE | Material/termos e obrigação textual para triagem |
| --- | --- |
| DefinitelyTyped,19–31 | MIT/copyright e permissão. Boilerplate “informational”/EULA na linha20 não comprova licença alternativa do pacote; EULA não foi identificada nesta triagem. |
| Unicode,32–91 | “LICENSE AGREEMENT - DATA FILES AND SOFTWARE”; retenção de copyright/permissão nas cópias ou documentação. Variante SPDX exata não estabelecida. |
| DOM/WHATWG,92–122 | W3C License: notice visível, disclaimers e identificação de alterações; texto WHATWG aponta Creative Commons Attribution4.0. Aplicação ao material incorporado, não a todo output do compilador por inferência. |
| Web Background Synchronization,123–178 | Título efetivo **W3C Community Final Specification Agreement**; referência a Contributor License Agreement. Atribuição de nome/versão da Specification em derivative work baseado nela e compromissos de patentes condicionais; não atribuir o título da referência a todo o trecho. |
| WebGL,179–203 | Copyright Khronos e texto de permissão/retenção para Materials; mapeamento SPDX exato pendente. |
| `zeebo/xxh3 v1.1.0`,204–223 | BSD-2-Clause: retenção de notice/disclaimer em source/binário. |
| `go-json-experiment/json` no pseudo-version indicado,224–253 | BSD-3-Clause: retenção source/binário e no-endorsement. |
| Quatro módulos Go acima,254–340 | Expressão composta não resolvida; não completar texto nem descartar o LicenseRef. |
| `klauspost/cpuid/v2 v2.2.10`,341–363 | MIT; contém placeholders no copyright genérico, não corrigi-los silenciosamente. |
| `Microsoft/go-winio v0.6.2`,364–383 | MIT; presença em NOTICE multiplataforma não prova código Windows linkado em darwin. |
| `mackerelio/go-osstat v0.2.7`,384–404 | Atribuição Apache-2.0/URL; não foi inspecionada sua source upstream. |
| `parcel-bundler/watcher` no commit textual indicado,405–436 | MIT; commit é declaração do NOTICE, não source obtida e verificada nesta triagem. |

O JSON preserva hashes LF-normalizados de **15 grupos** e os limites de linhas,
incluindo `go-winio` e watcher que não constavam do índice parcial anterior. Não
altera retroativamente o inventário. Os copyrights visivelmente malformados de
`x/text` e placeholders reforçam limite de completude do texto, não prova de licença
ausente ou defeito runtime. A cláusula genérica LGPL do preâmbulo (15–16) não
identifica componente LGPL. Não converter boilerplates em obrigações universais.

`vendor/vscode-jsonrpc/License.txt` contém MIT, hash
`ec9ee83580841e8eb687aca9867f221503809ba6426c7f876ede17d91b9fcfd0`;
é evidência de material vendorizado no tooling, não dependência runtime nova da lib.
Não há SBOM/link map/binário analisado que prove presença/ausência de cada componente
em cada plataforma. O escopo **comprovado** é o NOTICE que acompanha o tooling,
não toda a cadeia de fonte ou todo software gerado pelo compilador.

## Desenvolvimento, candidato local e publicação

O manifest atual mantém `files:["dist"]`, sem `dependencies` ou
`bundledDependencies`/`bundleDependencies`. Drizzle é **peer runtime externo** e dev
local; linter/compiler/bindings são tooling dev, não peers runtime do produto.
Não são automaticamente incorporados ao tgz porque instalados/usados no build.
Isso é o contrato de packaging observado; **não houve pack, inspeção de dist ou
source WIP**, logo a ausência material deles no futuro tgz precisa de prova014.

- Não foi demonstrado novo bloqueio **técnico** ao desenvolvimento já autorizado.
  Isso não concede autorização jurídica, waiver de risco ou AC5 aprovado.
- Se distribuir node_modules, imagens de build, compiler/bindings, vender payload
  vendorizado ou passar a bundle, revisar os materiais/obrigações efetivamente
  redistribuídos. Não transferir todos os termos TypeScript para JS gerado por mera
  suposição; não ignorá-los numa redistribuição do próprio tooling.
- Texto ausente/fonte não comprovada e LicenseRef continuam pendências evidenciais;
  não marcar legal compliance nem candidato accepted. O candidato local ainda
  exige os próprios inputs/tgz, delta de deps e os demais critérios014.
- Nome/escopo/licença **do pacote novo** continuam humanos: `private:true`,
  `UNLICENSED`. Bloqueiam publicação futura, não trabalho dev atual. **Não é preciso
  solicitar essa decisão agora.** Licenças das dependências não decidem a licença
  nova, nem autorizam copiar MIT da referência. Nenhuma publicação foi autorizada.

## Comandos, reprodução e preservação

Execuções T1–T6, descritas no JSON: baseline Node26; aquisição Python3.11.9;
lookup exato404; análise focal do NOTICE; hashes do inventário original/alvos;
validação documental offline final. São aprofundamentos por **findings novos**,
não repetição de audit/gates/inventário. Sem falha própria ou retrabalho de prompt
nesta rodada; HTTP404 é finding de consulta, mantido como tal.

Reprodução da aquisição T2 por `python3 -` na raiz, somente quando houver motivo
novo para revalidar. **Não foi reexecutada após os resultados acima.** O código
abaixo reproduz verificação/download/leitura; não grava ou executa conteúdo remoto:

```python
import base64, hashlib, io, json, pathlib, re, tarfile, urllib.request, urllib.parse
lock = json.loads(pathlib.Path('package-lock.json').read_text())
names = ['drizzle-orm', '@oxlint/binding-darwin-arm64',
         'typescript', '@typescript/typescript-darwin-arm64']
class SameHost(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlparse(newurl).hostname != 'registry.npmjs.org':
            raise ValueError('cross-host redirect rejected')
        return super().redirect_request(req, fp, code, msg, headers, newurl)
opener = urllib.request.build_opener(SameHost())
def get(url, cap):
    request = urllib.request.Request(url, headers={'User-Agent': 'rls-drizzle-readonly-license-triage/014'})
    with opener.open(request, timeout=45) as response:
        data = response.read(cap + 1)
        if len(data) > cap: raise ValueError('read limit exceeded')
        print(json.dumps({'url':url, 'status':response.status, 'bytes':len(data),
                          'sha256':hashlib.sha256(data).hexdigest()}))
        return data
for name in names:
    item = lock['packages']['node_modules/' + name]
    url = 'https://registry.npmjs.org/' + urllib.parse.quote(name, safe='@') + '/' + item['version']
    metadata = json.loads(get(url, 2*1024*1024))
    assert metadata['dist']['tarball'] == item['resolved']
    assert metadata['dist']['integrity'] == item['integrity']
    data = get(item['resolved'], 96*1024*1024)
    sri = 'sha512-' + base64.b64encode(hashlib.sha512(data).digest()).decode()
    assert sri == item['integrity']  # before parsing any archive
    rows, count, expanded = [], 0, 0
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for member in archive:
            count += 1; expanded += member.size
            if count > 100000 or expanded > 512*1024*1024:
                raise ValueError('archive metadata limit exceeded')
            p = pathlib.PurePosixPath(member.name)
            if p.is_absolute() or '..' in p.parts:
                raise ValueError('unsafe archive member')
            if not member.isfile(): continue  # never follow links
            if (member.name == 'package/package.json' or
                re.match(r'^(licen[cs]e|copying|copyright|notice|third[-_ ]?party)([._ -]|$)',p.name,re.I)):
                if member.size > 1024*1024: raise ValueError('member read limit exceeded')
                content = archive.extractfile(member).read(1024*1024+1)
                rows.append([member.name, len(content), hashlib.sha256(content).hexdigest()])
    print(json.dumps({'name':name, 'license':metadata.get('license'),
                      'gitHead':metadata.get('gitHead'), 'sriMatches':True,
                      'members':count, 'expanded':expanded, 'selected':rows}))
```

Este reprodutor é focado nos checks; T2 também registrou datas/ETags e comparou os
membros com a instalação. O GitHub404 foi uma consulta separada T3 com URL/corpo/hash
preservados. Nenhum parser ou script remoto foi executado. Hash de seção no JSON:
`sha256("\n".join(notice.splitlines()[start-1:end]).encode())`, sem newline final;
hash do arquivo inteiro usa bytes originais.

Preservação final T6: **exit0** às `2026-11-04T23:15:28.593128Z`, resultado
`TRIAGE_EVIDENCE_CONSISTENT_PRESERVED_NO_OWNED_TMP_OR_CHILDREN`.
Os14 inputs/alvos permaneceram iguais, incluindo manifests/locks, os dois documentos
originais e os arquivos instalados examinados. Quatro pacotes/15 grupos de NOTICE
conferidos, zero requests de rede na validação. SHA-256 antes/depois integrais no
JSON. Somente este relatório e seu JSON são novos.
Sem TMP criado/extract no filesystem, filhos, servidores, sockets, containers,
redes ou bancos; os processos foreground terminaram. Não há paths temporários
próprios para remover. Não houve leitura/edição de source/outputs WIP, change de
story/README/manifests/lock/node_modules, QA/Done, audit, install, pack, Git ou spawn.

Memória consultada: **sim**, inventário/conversa e resumo do coordenador
reaproveitados; **zero chamadas MCP nesta rodada**, sem escrever memória ou consumir
handoff. Parada após triagem, sem pedir decisão humana futura agora.
