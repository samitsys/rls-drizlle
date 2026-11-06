# Evidências versionadas

Por decisão do usuário no primeiro commit do produto, este repositório inclui o
código, testes, documentação e evidências finais necessárias, não o histórico
completo de investigações locais. Nenhum arquivo histórico foi apagado.

São mantidos aqui o parecer conjunto001/015–017, a coleta final014 e sua cadeia de
artefato/receipts/consumidor/exemplo, as revisões Q8/Q7 e a validação externa017.
Os arquivos de `docs/implementation/evidence/` consumidos diretamente pelos testes
também são versionados; não são logs opcionais.

Arquivos brutos antigos, stdout/stderr, logs de probes e instalações locais do AIOX/
IDE ficam fora do commit conforme `.gitignore`. Links dos relatórios históricos
podem apontar para essas retenções locais; sua ausência em outro checkout não é
resultado de teste nem nova aprovação. Não fabricar arquivos para satisfazer links
históricos nem adotar receipts antigos para executar código novo.

O artefato final permanece byte-idêntico ao validado: SHA256
`08d00b5ad3a87d2e36f14ab374677f21dd169f1233849e60cec41536d0efecf2`.
As evidências preservam seus hashes e alcances originais. Quatro TS2420 upstream
continuam admitidos pelo ADR0010, não corrigidos ou convertidos em TSC strict PASS.
