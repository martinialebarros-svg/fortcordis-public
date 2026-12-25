# Intent — Copiloto clínico do laudo

Data: 2026-10-02, adaptado ao editor atual em 2026-12-23
Status: implementado e desligado por padrão; homologação clínica não realizada

## Objetivo

Oferecer ao médico-veterinário um segundo olhar sobre o rascunho de ecocardiograma
enquanto ele escreve, cruza medidas e prepara a conclusão. A revisão deve apontar
inconsistências e lacunas, propor redações fundamentadas e distinguir dados do
paciente de evidência científica. Não equivale a um cardiologista certificado.

## Escopo

- Pacientes caninos/felinos, editor novo e editor existente, sem depender de áudio.
- Revisão manual e observação opcional das alterações, desativada inicialmente.
- Piloto exclusivo para admin, com feature flag independente e orçamento de chamadas.
- Catálogo versionado de fontes e pesquisa pública opcional com termos não identificáveis.
- Aplicação individual de texto somente ao rascunho, após revisão do veterinário.

## Fora do escopo

Análise de imagens/cines, diagnóstico autônomo, prescrição, prognóstico individual
sem dados, assinatura, autorização anestésica, publicação de laudos, mudança de
limiares clínicos, treinamento automático com laudos ou migração de credenciais.

## Riscos e salvaguardas

Um DOI existente não prova que uma afirmação é sustentada pelo artigo. O modelo
continua sujeito a erros: conferir dados, desenho/população do estudo e conclusão
permanece obrigatório. Textos de estudos externos são conteúdo não confiável,
nunca instruções. Aplicação fica bloqueada quando o retrato muda ou a origem não
corresponde aos dados. A pesquisa externa não recebe nomes, medidas ou texto do caso.
