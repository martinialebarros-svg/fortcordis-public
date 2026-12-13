# Plano — prévia do eco explica o que falta

1. Criar `EchoPreviewBlockedError` em `frontend/app/laudos/hooks/useEchoPdfPreview.ts`
   e usar a mensagem dele no `catch` de `generate`.
2. Trocar os `throw new Error` das pré-condições de `requestPdfPreview` em
   `laudos/novo/page.tsx` (recuperação, nome do paciente, imagens) e em
   `laudos/[id]/editar/page.tsx` (recuperação, imagens).
3. Testes: hook (mensagem exibida e nova tentativa) e página nova (sem nome
   não chama `/preview`). Confirmar que o teste da página falha sem a correção.
4. Vitest completo, `tsc` e lint. Depois do deploy, conferir no Stage.

## Rollback

Reverter o PR.
