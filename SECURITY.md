# Política de Segurança

## Reportar uma vulnerabilidade

Se você encontrar uma vulnerabilidade de segurança neste projeto, não abra uma issue pública.
Entre em contato com o mantenedor pelo GitHub (perfil `flavioptu2007-svg`) descrevendo o problema,
os passos para reproduzir e o impacto estimado. Você receberá uma confirmação de recebimento e,
após a correção, o crédito pela descoberta, se desejar.

## Boas práticas

- Nunca commite segredos (tokens, senhas, chaves de API). Use variáveis de ambiente e arquivos
  `.env` locais, que já estão no `.gitignore`.
- Mantenha as dependências atualizadas (o Dependabot está configurado neste repositório).
