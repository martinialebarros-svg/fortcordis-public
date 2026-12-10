# Plano

1. Backend `backend/app/utils/echo_feline_pediatric_reference.py`: tabela de Häggström 2–3,5 kg, `is_juvenile_approximation_age`, `feline_juvenile_approx_reference`; `feline_pediatric_reference` devolve a aproximação quando a idade passa de 16 semanas e é menor que 12 meses. O resolver já chama essa função para felinos jovens, então nada muda nele.
2. PDF `backend/app/utils/pdf_laudo.py`: texto "Aprox." na coluna Referência, citação de Häggström, nota de aproximação; separar o caso da coorte (`tem_referencia_pediatrica`) do caso aproximado (`tem_aproximacao_juvenil`) para não mexer nas citações de Gunther-Harrington e Domanjko Petric.
3. Frontend `frontend/lib/echo-feline-pediatric-reference.ts`: mesma tabela e regra (paridade). `ReferenciaComparison.tsx` mostra "Aprox." sem cor; `FelinePediatricProtocol.tsx` mostra painel próprio da aproximação, sem o seletor do protocolo pediátrico. Tipos em `referencia-eco.ts`.
4. Testes: `backend/tests/test_echo_feline_juvenile_approx.py`, `frontend/lib/echo-feline-juvenile-approximation.test.ts` e casos novos em `ReferenciaComparison.pediatric.test.tsx`; atualizar testes antigos que afirmavam ausência total de faixa aos 7 meses com 2,25–3 kg.
5. PR para `stage`, homologação com laudo fictício, depois promoção pelo PR `stage -> main`.
