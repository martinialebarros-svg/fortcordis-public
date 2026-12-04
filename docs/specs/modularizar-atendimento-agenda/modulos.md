# Módulos de atendimento e agenda

Os arquivos originais em `backend/app/api/v1/endpoints/` reuniam 162 funções de atendimento, 155 funções de agenda e sete classes de entrada. Os pacotes de mesmo nome mantêm os pontos de importação anteriores. As tabelas listam os módulos irmãos importados diretamente. A indicação `pacote público` identifica os módulos que, ao executar uma operação, consultam colaboradores por seu caminho de importação original. Uma substituição em `agenda` ou `atendimento` fica restrita àquele domínio.

O [inventário anterior à extração](inventario.md) identifica cada função e classe, sua linha original e as dependências diretas entre definições.

## Atendimento clínico

Diretório `backend/app/api/v1/endpoints/atendimento/`.

| Módulo | Responsabilidade | Dependências internas diretas |
| --- | --- | --- |
| [adendos.py](../../../backend/app/api/v1/endpoints/atendimento/adendos.py) | Evoluções clínicas, tipos de adendo, anexos associados e registro pós-consulta. | `arquivos_anexos`, `conclusao`, `datas`, `pacote público` |
| [alertas.py](../../../backend/app/api/v1/endpoints/atendimento/alertas.py) | Consulta e manutenção de alertas clínicos do paciente. | `datas`, `pacote público` |
| [anexos.py](../../../backend/app/api/v1/endpoints/atendimento/anexos.py) | Listagem, upload, deduplicação, download e exclusão de anexos. | `adendos`, `arquivos_anexos`, `exames`, `metricas_upload`, `pacote público` |
| [arquivos_anexos.py](../../../backend/app/api/v1/endpoints/atendimento/arquivos_anexos.py) | Representação, verificação de PDF e remoção dos arquivos vinculados. | `datas`, `pacote público` |
| [catalogos.py](../../../backend/app/api/v1/endpoints/atendimento/catalogos.py) | Catálogo de exames e painéis personalizados. | Nenhuma |
| [conclusao.py](../../../backend/app/api/v1/endpoints/atendimento/conclusao.py) | Normalização clínica, pendências documentais, vínculo com agendamento e garantias de integridade da conclusão. | `datas`, `pacote público` |
| [consultas.py](../../../backend/app/api/v1/endpoints/atendimento/consultas.py) | Listagem, detalhe clínico, histórico de edições e contexto do agendamento. | `adendos`, `arquivos_anexos`, `conclusao`, `datas`, `exames`, `medicamentos`, `prescricoes`, `pacote público` |
| [datas.py](../../../backend/app/api/v1/endpoints/atendimento/datas.py) | Conversão de datas clínicas, fuso operacional e formatação. | Nenhuma |
| [documentos.py](../../../backend/app/api/v1/endpoints/atendimento/documentos.py) | Templates e documentos do atendimento, persistência e restauração. | `pacote público` |
| [exames.py](../../../backend/app/api/v1/endpoints/atendimento/exames.py) | Sincronização, ajustes, status e integridade das solicitações de exame. | `arquivos_anexos`, `datas` |
| [finalizacao.py](../../../backend/app/api/v1/endpoints/atendimento/finalizacao.py) | Finalização e exclusão do atendimento, ordem de serviço, reversões e notificações. | `arquivos_anexos`, `conclusao`, `pacote público` |
| [frases.py](../../../backend/app/api/v1/endpoints/atendimento/frases.py) | Biblioteca de frases clínicas e operações de manutenção. | Nenhuma |
| [historico.py](../../../backend/app/api/v1/endpoints/atendimento/historico.py) | Histórico clínico e linha do tempo por paciente. | `adendos`, `datas`, `exames`, `prescricoes` |
| [medicamentos.py](../../../backend/app/api/v1/endpoints/atendimento/medicamentos.py) | Consulta, cadastro, edição e desativação no banco de medicamentos. | Nenhuma |
| [metricas_upload.py](../../../backend/app/api/v1/endpoints/atendimento/metricas_upload.py) | Registro e consulta da deduplicação e execução da limpeza. | `pacote público` |
| [pdf_comum.py](../../../backend/app/api/v1/endpoints/atendimento/pdf_comum.py) | Autenticação de downloads, identidade visual, cabeçalho e formatação dos PDFs. | `datas`, `prescricoes` |
| [pdf_documentos.py](../../../backend/app/api/v1/endpoints/atendimento/pdf_documentos.py) | Marcação do texto clínico, composição e emissão de documentos em PDF. | `pdf_comum`, `pacote público` |
| [pdf_exames.py](../../../backend/app/api/v1/endpoints/atendimento/pdf_exames.py) | Composição e download da solicitação de exames em PDF. | `pdf_comum`, `prescricoes`, `pacote público` |
| [pdf_prescricoes.py](../../../backend/app/api/v1/endpoints/atendimento/pdf_prescricoes.py) | Composição, prévia e download de receitas em PDF. | `pdf_comum`, `prescricoes`, `pacote público` |
| [portal_exames.py](../../../backend/app/api/v1/endpoints/atendimento/portal_exames.py) | Liberação e revogação de exames no portal da clínica e sua auditoria. | `arquivos_anexos`, `datas`, `exames`, `pacote público` |
| [prescricoes.py](../../../backend/app/api/v1/endpoints/atendimento/prescricoes.py) | Itens de receita, sincronização, histórico de ajustes, emissão e receitas complementares. | `adendos`, `datas`, `medicamentos`, `pacote público` |
| [prontuario.py](../../../backend/app/api/v1/endpoints/atendimento/prontuario.py) | Criação e atualização da consulta, identificação do paciente e auditoria das alterações clínicas. | `conclusao`, `datas`, `prescricoes`, `pacote público` |
| [rotas.py](../../../backend/app/api/v1/endpoints/atendimento/rotas.py) | Registra os handlers no FastAPI na ordem original, com os modelos de resposta, métodos e códigos HTTP. | `adendos`, `alertas`, `anexos`, `catalogos`, `consultas`, `documentos`, `finalizacao`, `frases`, `historico`, `medicamentos`, `metricas_upload`, `pdf_documentos`, `pdf_exames`, `pdf_prescricoes`, `portal_exames`, `prescricoes`, `prontuario` |
| [__init__.py](../../../backend/app/api/v1/endpoints/atendimento/__init__.py) | Reexporta o roteador, os modelos, as funções e os nomes do módulo original para consumidores externos. | `adendos`, `alertas`, `anexos`, `arquivos_anexos`, `catalogos`, `conclusao`, `consultas`, `datas`, `documentos`, `exames`, `finalizacao`, `frases`, `historico`, `medicamentos`, `metricas_upload`, `pdf_comum`, `pdf_documentos`, `pdf_exames`, `pdf_prescricoes`, `portal_exames`, `prescricoes`, `prontuario`, `rotas` |

A escrita do prontuário coordena consultas e regras clínicas. A finalização aciona a ordem de serviço, a auditoria e as notificações. Documentos e catálogos usam os serviços existentes em `app.services.atendimento`. Os PDFs usam ReportLab e os auxiliares de `app.utils.pdf_laudo`. Os modelos persistidos continuam em `app.models` e os payloads clínicos em `app.schemas.atendimento`.

## Agenda

Diretório `backend/app/api/v1/endpoints/agenda/`.

| Módulo | Responsabilidade | Dependências internas diretas |
| --- | --- | --- |
| [agendamentos.py](../../../backend/app/api/v1/endpoints/agenda/agendamentos.py) | Criação, edição e exclusão de agendamentos. | `auditoria`, `constantes`, `consultas`, `destinos`, `excecoes`, `funcionamento`, `horarios`, `operacao`, `realtime`, `relacionados`, `reservas`, `validacao_deslocamento`, `pacote público` |
| [auditoria.py](../../../backend/app/api/v1/endpoints/agenda/auditoria.py) | Registro de exceções operacionais e de deslocamento, eventos do funil e leitura de detalhes. | `constantes`, `horarios`, `relacionados`, `pacote público` |
| [conflitos.py](../../../backend/app/api/v1/endpoints/agenda/conflitos.py) | Detecção de sobreposição e validação de disponibilidade do horário. | `constantes`, `excecoes`, `horarios`, `operacao`, `relacionados`, `pacote público` |
| [constantes.py](../../../backend/app/api/v1/endpoints/agenda/constantes.py) | Fuso, estados, limites operacionais e parâmetros padrão da agenda. | Nenhuma |
| [consultas.py](../../../backend/app/api/v1/endpoints/agenda/consultas.py) | Listagem, filtros, registros relacionados, configuração e consulta de agendamentos. | `constantes`, `excecoes`, `funcionamento`, `horarios`, `relacionados`, `reservas`, `pacote público` |
| [contexto_assistente.py](../../../backend/app/api/v1/endpoints/agenda/contexto_assistente.py) | Acesso de leitura do assistente, período autorizado e resumo operacional. | `constantes`, `consultas`, `disponibilidade`, `funcionamento`, `horarios`, `relacionados`, `pacote público` |
| [destinos.py](../../../backend/app/api/v1/endpoints/agenda/destinos.py) | Localização de clínicas e domicílios, estimativas de viagem e comparação entre destinos. | `constantes`, `relacionados`, `pacote público` |
| [disponibilidade.py](../../../backend/app/api/v1/endpoints/agenda/disponibilidade.py) | Agenda ativa por período, janelas operacionais, vizinhos, âncoras e preferências. | `constantes`, `destinos`, `funcionamento`, `horarios`, `relacionados`, `reservas`, `pacote público` |
| [excecoes.py](../../../backend/app/api/v1/endpoints/agenda/excecoes.py) | Escopo, concessão e invalidação de exceções de deslocamento. | `constantes`, `horarios` |
| [financeiro.py](../../../backend/app/api/v1/endpoints/agenda/financeiro.py) | Previsão de preços em lote e resumo financeiro da agenda. | `constantes`, `consultas`, `horarios`, `relacionados` |
| [funcionamento.py](../../../backend/app/api/v1/endpoints/agenda/funcionamento.py) | Regras de funcionamento e exceções para horários de agenda fechada. | `horarios` |
| [horarios.py](../../../backend/app/api/v1/endpoints/agenda/horarios.py) | Conversão de instantes e datas locais, intervalos e arredondamento da grade. | `constantes`, `pacote público` |
| [modelos.py](../../../backend/app/api/v1/endpoints/agenda/modelos.py) | Os sete modelos Pydantic de entrada para sugestões, ofertas e reabilitação de reservas. | `constantes` |
| [ofertas.py](../../../backend/app/api/v1/endpoints/agenda/ofertas.py) | Orquestração de ofertas, métricas do funil e registro de encerramento. | `auditoria`, `constantes`, `destinos`, `horarios`, `modelos`, `operacao`, `relacionados`, `pacote público` |
| [operacao.py](../../../backend/app/api/v1/endpoints/agenda/operacao.py) | Permissões, bloqueios ativos, compatibilidade de schema, duração de serviço, lock e commit de escrita. | `constantes`, `horarios`, `pacote público` |
| [primeira_saida.py](../../../backend/app/api/v1/endpoints/agenda/primeira_saida.py) | Configuração de rota, geocodificação da base e viabilidade do primeiro deslocamento. | `constantes`, `destinos`, `disponibilidade`, `horarios`, `relacionados`, `pacote público` |
| [proximidade.py](../../../backend/app/api/v1/endpoints/agenda/proximidade.py) | Política de oferta por clínica, busca de âncoras e sugestões por proximidade. | `constantes`, `destinos`, `disponibilidade`, `horarios`, `modelos`, `relacionados`, `pacote público` |
| [realtime.py](../../../backend/app/api/v1/endpoints/agenda/realtime.py) | Publicação de alterações e stream de eventos da agenda. | `horarios`, `relacionados` |
| [relacionados.py](../../../backend/app/api/v1/endpoints/agenda/relacionados.py) | Identificação de paciente, clínica e tutor, origem, status e campos desnormalizados. | `constantes` |
| [reservas.py](../../../backend/app/api/v1/endpoints/agenda/reservas.py) | Expiração, prazo de reabilitação e confirmação de reativação de reservas. | `constantes`, `horarios` |
| [sugestoes.py](../../../backend/app/api/v1/endpoints/agenda/sugestoes.py) | Oportunidades do dia, motor de sugestão de horários e revalidação de ofertas. | `constantes`, `destinos`, `disponibilidade`, `horarios`, `modelos`, `operacao`, `relacionados`, `pacote público` |
| [transicoes.py](../../../backend/app/api/v1/endpoints/agenda/transicoes.py) | Mudanças de status e reabilitação de reservas expiradas. | `auditoria`, `constantes`, `consultas`, `destinos`, `excecoes`, `funcionamento`, `horarios`, `modelos`, `operacao`, `realtime`, `relacionados`, `reservas`, `validacao_deslocamento`, `pacote público` |
| [validacao_deslocamento.py](../../../backend/app/api/v1/endpoints/agenda/validacao_deslocamento.py) | Captura do contexto regional e validação da rota entre agendamentos. | `constantes`, `destinos`, `disponibilidade`, `excecoes`, `horarios`, `primeira_saida`, `pacote público` |
| [rotas.py](../../../backend/app/api/v1/endpoints/agenda/rotas.py) | Registra os handlers no FastAPI na ordem original, com os modelos de resposta, métodos e códigos HTTP. | `agendamentos`, `consultas`, `contexto_assistente`, `financeiro`, `ofertas`, `proximidade`, `realtime`, `sugestoes`, `transicoes` |
| [__init__.py](../../../backend/app/api/v1/endpoints/agenda/__init__.py) | Reexporta o roteador, os modelos, as funções e os nomes do módulo original para consumidores externos. | `agendamentos`, `auditoria`, `conflitos`, `constantes`, `consultas`, `contexto_assistente`, `destinos`, `disponibilidade`, `excecoes`, `financeiro`, `funcionamento`, `horarios`, `modelos`, `ofertas`, `operacao`, `primeira_saida`, `proximidade`, `realtime`, `relacionados`, `reservas`, `rotas`, `sugestoes`, `transicoes`, `validacao_deslocamento` |

A escrita e as transições de status consultam disponibilidade, conflitos e regras de deslocamento antes do commit. O motor de sugestões usa as mesmas regras. Logística, geocodificação, controle de custos do Google Maps, preços, auditoria e notificações vêm dos serviços existentes em `app.services`. A rota de oportunidades carrega o serviço de oportunidades do dia sob demanda.

## Consumidores

- O FastAPI monta os dois roteadores. Os caminhos estáticos e os caminhos com ID mantêm a precedência definida nos arquivos `rotas.py`.
- Laudos reutiliza as regras de exclusão de anexos e exames e a revogação no portal. O portal usa o lock de escrita da agenda.
- O assistente, a estimativa de custos, as oportunidades do dia e o WhatsApp consultam no pacote público as operações de agenda que seus consumidores substituem. Os demais imports apontam para os módulos responsáveis.
