# Intenção

Reduzir o custo de localizar e alterar regras de agenda e de atendimento clínico. Os dois módulos de endpoints de `stage` somam 13.867 linhas e concentram consultas, escrita transacional, regras de domínio e apresentação HTTP.

Integrações como laudos, portal, WhatsApp e o assistente chamam funções desses módulos diretamente. A extração precisa preservar tanto o contrato Python quanto o contrato HTTP.
