"""Fuso, estados, limites operacionais e parâmetros padrão da agenda."""

from datetime import timedelta, timezone

# Horario de Brasilia (UTC-3). Evita dependencia de tzdata no Windows local.
LOCAL_TZ = timezone(timedelta(hours=-3))

AGENDA_STATUS_PERMITIDOS = ["Agendado", "Reservado", "Confirmado", "Em atendimento", "Realizado", "Cancelado", "Faltou", "Expirado"]

AGENDA_STATUS_PRE_AGENDADOS = {"Agendado", "Reservado", "Confirmado"}

AGENDA_STATUS_BLOQUEIAM_SLOT = {"Agendado", "Reservado", "Confirmado", "Em atendimento"}

AGENDA_STATUS_NAO_ANCORA = {"Cancelado", "Faltou", "Expirado"}

ORIGENS_ATENDIMENTO_PERMITIDAS = {"clinica_parceira", "domiciliar"}

ORIGEM_ATENDIMENTO_PADRAO = "clinica_parceira"

ORIGEM_ATENDIMENTO_DOMICILIAR = "domiciliar"

MIN_MARGEM_SEGURA_DESLOCAMENTO_MIN = 5

MAX_DESLOCAMENTO_TRECHO_VIZINHO_MIN = 45

# Janela operacional da excecao de ancora, independente da grade visual/de busca.
JANELA_OPERACIONAL_ADJACENCIA_ANCORA_MIN = 30

# Reabilitacao de reserva expirada: a clinica volta a pedir o mesmo horario
# depois do vencimento e o slot segue livre, entao a reserva ganha um novo
# prazo ate a chegada dos dados do paciente.
PRAZO_REABILITACAO_RESERVA_HORAS_PADRAO = 3.0

PRAZO_REABILITACAO_RESERVA_HORAS_MIN = 0.5

PRAZO_REABILITACAO_RESERVA_HORAS_MAX = 72.0

MARGEM_MINIMA_PRAZO_RESERVA_MIN = 5

AGENDA_WRITE_LOCK_KEY = 24052301

ASSISTENTE_BUSCA_PROGRESSIVA_MAX_DIAS = 30

ASSISTENTE_BUSCA_DIA_VAZIO_EXTRA_MAX_DIAS = 7

ASSISTENTE_HIERARQUIA_MAX_DATAS = 3

ASSISTENTE_HIERARQUIA_MAX_ITENS_POR_DATA = 2

ASSISTENTE_AGENDA_TOKEN_ENV = "ASSISTENTE_AGENDA_TOKEN"

ASSISTENTE_AGENDA_MAX_WINDOW_ENV = "ASSISTENTE_AGENDA_MAX_WINDOW_DAYS"

ASSISTENTE_AGENDA_DEFAULT_WINDOW_DAYS = 7

ASSISTENTE_AGENDA_DEFAULT_MAX_WINDOW_DAYS = 14

ASSISTENTE_AGENDA_HARD_MAX_WINDOW_DAYS = 31

AGENDA_RELACIONADOS_MAX_IDS = 100

DIAS_SEMANA_PT = [
    "segunda-feira",
    "terca-feira",
    "quarta-feira",
    "quinta-feira",
    "sexta-feira",
    "sabado",
    "domingo",
]
