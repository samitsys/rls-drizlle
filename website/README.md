# Documentação — RLS Drizzle

Site em português do Brasil com [Docusaurus](https://docusaurus.io/pt-BR/) 3.10.2 e configuração TypeScript.

Execute os comandos a partir da raiz do projeto, usando Node.js v26.13.0:

```bash
npm --prefix website ci
npm --prefix website start
```

Acesse <http://localhost:3000>. Edite `website/docs/` para atualizar a documentação; a sidebar é gerada automaticamente.

## Validação e build

```bash
npm --prefix website run typecheck
npm --prefix website test
npm --prefix website run build
npm --prefix website run serve
```

O build estático fica em `website/build/`.

Antes de publicar, configure `url` e, se necessário, `baseUrl` em `website/docusaurus.config.ts`. Nenhum deploy está configurado.

## Dependências de segurança

- O tema clássico, o plugin de documentação e o sitemap são configurados diretamente. Isso evita instalar o plugin SVG não utilizado e sua dependência `deepmerge`, sem versão corrigida publicada na auditoria de 04/11/2026.
- `overrides` fixa versões corrigidas de `tinypool`, `serialize-javascript` e `uuid`.
- `serve-handler` ainda espera o export CommonJS antigo de `minimatch`. O adapter privado em `website/vendor/minimatch-compat/` mantém essa assinatura usando `minimatch` 11.0.4, sem modificar `node_modules`. `.npmrc` garante que o pacote local seja instalado, não apenas vinculado.
- Os testes cobrem as versões resolvidas, o adapter, o serializer, UUID, workers e o servidor HTTP. O template não inclui um linter; `typecheck` valida a configuração TypeScript.

Para repetir a auditoria completa:

```bash
npm --prefix website audit
```

Revise os overrides quando o Docusaurus incorporar as correções upstream. Uma auditoria sem alertas não equivale a uma garantia geral de segurança.
