# Contrato

- CA-001: reconhecer `VA Vmáx 4.06 m/s` e `VA PG máx 66.96 mmHg`, incluindo vírgula decimal, como candidatos aórticos; manter valor, unidade, rótulo e evidência. Não recalcular o gradiente informado.
- CA-002: na revisão de imagem/PDF, oferecer escolha explícita entre manter o fluxo aórtico e direcionar seu par velocidade/gradiente à VSVE. Padrão aórtico; não inferir SAM, diagnóstico ou Doppler contínuo pelo rótulo.
- CA-003: ao direcionar, mover os valores e metadados de origem, sem duplicá-los na aorta nem modificar VSVD, mitral ou demais campos. Conservar conflitos como não resolvidos. Se houver qualquer candidato/medida da VSVE na extração, impedir o direcionamento para evitar sobrescrita.
- CA-004: nenhum dado é aplicado antes do botão de revisão; limpar ou importar outro estudo reinicia a escolha. Ambos os editores usam o componente compartilhado.
- CA-005: preservar proteção para rótulos anatomicamente ambíguos e reconhecer `PG max` também na ordem pós-fixada. Incrementar versão do extrator para não reutilizar extração anterior em cache.
