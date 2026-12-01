# Backend de IA — Devocional diário

## Implantação no Cloudflare Workers

1. Crie uma conta em https://dash.cloudflare.com/ e abra **Workers & Pages**.
2. Crie um Worker chamado `devocional-ai`.
3. Cole o conteúdo de `src/index.js` no editor do Worker e publique.
4. Em **Settings → Variables and Secrets**, crie estes secrets:
   - `APP_TOKEN`: uma senha/token longo e aleatório que você mesmo cria.
   - `OPENAI_API_KEY`: chave da OpenAI (opcional, se for usar OpenAI).
   - `GEMINI_API_KEY`: chave do Google AI Studio (opcional).
   - `ANTHROPIC_API_KEY`: chave da Anthropic (opcional).
5. Em Variables, ajuste `ALLOWED_ORIGIN` para o domínio onde o app será hospedado. Enquanto o app for aberto por diferentes origens, `*` funciona com o token de acesso; em produção, prefira restringir ao domínio do app.
6. No app, abra **Estudo + IA**, informe a URL HTTPS do Worker, o mesmo `APP_TOKEN` e escolha o provedor cuja chave foi cadastrada.

## Modelos opcionais

Os nomes de modelo podem ser alterados nas variáveis `OPENAI_MODEL`, `GEMINI_MODEL` e `ANTHROPIC_MODEL`. Os padrões são modelos econômicos; disponibilidade e nomes podem mudar conforme a conta/provedor.

## Segurança e custos

- Nunca coloque chaves de provedor no HTML, APK, repositório ou campo do aplicativo.
- Cadastre as chaves como **Secrets** do Worker.
- O token do app é uma barreira simples de acesso, não substitui autenticação individual nem limitação de uso. Antes de disponibilizar publicamente, adicione autenticação, rate limiting e limites de orçamento no provedor.
- Cada geração consome créditos/cota da API escolhida.
- Conteúdo gerado é apoio ao estudo, não substitui a leitura do texto bíblico nem o discernimento da comunidade de fé.

## Rotas

- `GET /health`: verifica se o Worker está publicado.
- `POST /api/devotional`: recebe `mode`, `days`, `theme`, `passage`, `level`, `audience`, `date` e `provider`.
