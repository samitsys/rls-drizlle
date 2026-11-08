# 006 — índice portátil das evidências históricas

Este índice corrige referências correntes a brutos locais não versionados. **Não
substitui nem reproduz os JSONs integrais, não é nova execução do probe e não
reclassifica seus resultados.** O relatório histórico está em
[006 — validação isolada RC.5](006-drizzle-rc5-validation.md), com o
[parecer independente](../qa/006-drizzle-rc5-validation-review.md).

Na conferência documental de07/11/2026, os três arquivos originais foram localizados
no checkout retentor da árvore principal. Seus hashes coincidem com `sourceDigests`
da auditoria independente006. Não foram alterados, reconsultados no registry,
copiados para a distribuição ou executados. Permanecem locais/ignorados pelo Git;
incluem respostas e headers HTTP e não devem ser publicados indiscriminadamente.

Auditoria original: `docs/qa/evidence/006-independent-verification.json`, SHA256
`83b4e14dfb1a84a92ad3cb71b07ca7f4493503818703e495c3333c1a047b1076`.
Esse JSON também é um bruto local, não um download versionado deste índice.

## Registry

- Arquivo original: `docs/implementation/evidence/006-rc5-registry.json`.
- Tamanho:436102 bytes.
- SHA256: `a365339f4e338f194c255989c390db3a37dcb93e54f84c3a7c4eaf1695c3f514`.
- Conteúdo: consultas npm, URLs/UTC/headers, tags e metadata das versões observadas
  em04/11/2026. Não descreve o registry atual nem comprova suporte.
- Resumo versionado: [relatório006, Registry e pins](006-drizzle-rc5-validation.md#2-registry-e-pins).

## Fixtures

- Arquivo original: `docs/implementation/evidence/006-rc5-fixtures.json`.
- Tamanho:7139038 bytes.
- SHA256: `910a3017130d1b935c9e90ce1bd703815fe7090ee78cbf8d5e74a886e7a516bb`.
- Conteúdo: fontes/configs, documentação adquirida, manifests/artefatos e inputs
  dos grafos preservados. Inclui a candidata `adapted-v2`; é contrato histórico,
  não a API implementada posteriormente.
- Resumo versionado: [relatório006, Fontes e correções](006-drizzle-rc5-validation.md#3-fontes-originais-mudança-documentada-e-correções-próprias).

## Diagnosticos

- Arquivo original: `docs/implementation/evidence/006-rc5-diagnostics.json`.
- Tamanho:6913879 bytes.
- SHA256: `70b553f23e8a28bbc1b329cce88e4fac6ddd6f581a8a5b7c865f2ced9f0d8427`.
- Conteúdo: diagnósticos, grafos, comparação com003 e oracles. Os três TS2307
  observados naquela etapa não são os quatro TS2420 posteriores nem o resultado
  PATCHED/CLEAN de020. Não transformar exit0 de auditor em exit0 de compiler.
- Resumo versionado: [relatório006, Diagnósticos e grafo](006-drizzle-rc5-validation.md#4-diagnósticos-e-grafo-versus-003).

## Uso e limites

Uma cópia dos brutos só é a evidência referenciada quando seu SHA256 coincide com
o valor acima. O índice comprova a localização e a identidade conferida, não
disponibilidade dos payloads em todo clone. Reprodução exige obter os brutos do
retentor e revisar a receita histórica; esta manutenção não autoriza executá-la.
Os links correntes levam a este índice versionável, não fingem oferecer os JSONs.
