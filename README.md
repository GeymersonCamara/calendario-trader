# Calendário Trader

Registro diário de lucro e prejuízo de operações. Cada pessoa entra com e-mail e senha e só vê os próprios lançamentos.

O "hoje" do sistema é sempre o dia corrente em `America/Sao_Paulo`, mesmo que o navegador esteja em outro fuso.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL no Neon, driver `@neondatabase/serverless` e Drizzle ORM
- Sessão em cookie `httpOnly` com JWT (`jose`, HS256) e senha em bcrypt (`bcryptjs`, compatível com a Vercel)
- Gráfico com Recharts
- Validação com Zod

No Next.js 16 a proteção de rotas fica em `src/proxy.ts` (o arquivo que substitui o `middleware.ts`). Ele exige sessão para `/` e `/dashboard` e manda quem já entrou para fora das telas de login e cadastro.

## Testar nesta máquina

O cadastro e o login locais não precisam do Neon. Com `DATABASE_URL=pglite` no `.env.local`, o app cria um Postgres embutido em `.data/pglite` e as tabelas na primeira gravação.

```powershell
Copy-Item .env.example .env.local
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
npm install
npm run dev
```

Cole o segredo gerado em `AUTH_SECRET`. Abra [http://localhost:3000/cadastro](http://localhost:3000/cadastro).

## Pré-requisitos

- Node.js 20 ou superior
- Conta no [Neon](https://neon.tech) apenas para publicar. O teste local usa o banco embutido.

## 1. Criar o banco no Neon

1. Crie um projeto no Neon (região `sa-east-1` fica mais perto do Brasil).
2. Em **Connect**, copie a connection string. Ela precisa incluir `sslmode=require`.
3. O banco pode ficar vazio. As tabelas entram no passo da migração.

## 2. Variáveis de ambiente

```powershell
Copy-Item .env.example .env.local
```

Edite `.env.local`:

- `DATABASE_URL`: deixe `pglite` para testar aqui. No Neon, use a connection string.
- `AUTH_SECRET`: um segredo longo, com pelo menos 32 caracteres

Para gerar o segredo:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Na Vercel, cadastre as mesmas duas variáveis em **Settings → Environment Variables**. Não commite o `.env.local`.

## 3. Rodar localmente

Com `DATABASE_URL=pglite`, basta `npm run dev`. O `npm run db:push` só é necessário quando `DATABASE_URL` aponta para o Neon: ele cria as tabelas `users` e `entries` (com a chave única `user_id + date`).

Se preferir criar as tabelas pelo editor SQL do Neon, cole o conteúdo de `sql/init.sql`. Use um dos dois caminhos, não precisa dos dois.

## 4. Dados de exemplo (só desenvolvimento)

O seed cria o usuário `demo@calendariotrader.local` com a senha `senha12345`, banca inicial de R$ 10.000,00 e lançamentos dos últimos 90 dias. Ele recusa `NODE_ENV=production`.

```powershell
$env:SEED_DEMO="1"; npm run db:seed
```

## 5. Deploy na Vercel

1. Envie o projeto para um repositório Git e importe na Vercel.
2. Defina `DATABASE_URL` e `AUTH_SECRET` no projeto.
3. O build padrão (`npm run build`) já serve. Rode `npm run db:push` uma vez, na sua máquina, apontando para o mesmo banco, antes de usar o site no ar.
4. Não rode o seed em produção.

## O que a tela faz

- No cadastro, a pessoa informa como quer ser chamada. Esse nome aparece no painel dela. Quem já tinha conta continua identificado pelo e-mail.
- Se a banca inicial ainda não foi salva, um modal pede o saldo. Depois disso ele não volta; o lápis ao lado do saldo permite corrigir.
- Se o dia de hoje (São Paulo) não tiver lançamento, outro modal pede o resultado, com **Zerar dia (R$ 0,00)** e **Preencher depois**. Preencher depois só vale para aquela visita: ao entrar de novo, a pergunta volta se o dia continuar vazio.
- O calendário começa no domingo. O dia inteiro abre o lançamento. No celular o valor fica dentro do dia, sem o lápis; em telas maiores o lápis continua no canto. Deslizar para o lado troca o mês.
- O cabeçalho mostra a banca inicial, o saldo atual (inicial + todos os lançamentos) e o resultado do mês que está aberto, com a diferença para o mês anterior. O olho de cada cartão oculta só aquele número neste navegador.
- Abaixo do calendário ficam o total do mês, a sequência de dias preenchidos, o melhor dia e a média.
- O gráfico de colunas soma cada mês do ano escolhido. Ao passar o mouse, aparece a diferença para o mês anterior.
- A meta semanal começa em R$ 650,00 e considera só dias úteis, de segunda a sexta, mesmo quando a semana atravessa dois meses. Ela recomeça na segunda. A meta mensal começa como a semanal vezes as semanas daquele mês e pode ser editada só para o mês aberto. O resultado do mês zera no dia 1.
- A conta do administrador tem a aba Parceiros. Cada parceiro entra com nome, e-mail e valor investido. O e-mail liga a conta dele. A participação é esse valor dividido pelo saldo atual somado a todos os investimentos. No calendário do parceiro, cada dia publicado depois da entrada mostra a parte dele e a porcentagem daquele dia.
- Quem não é administrador entra em Meus Rendimentos. Se for parceiro, vê a parte dele. Se não for, a tela diz “Você não é parceiro” e oferece o botão para falar no WhatsApp. Meus Trades é o calendário dos investimentos próprios, onde a banca inicial e o resultado do dia são pedidos.
- Ao digitar um resultado, o modal mostra como ficariam a meta da semana e o saldo. Depois de salvar, o calendário atualiza na hora.

## Scripts

| Comando | Uso |
| --- | --- |
| `npm run dev` | Servidor local |
| `npm run build` | Build de produção |
| `npm run db:push` | Aplica o schema no Neon |
| `npm run db:seed` | Dados de exemplo (exige `SEED_DEMO=1`) |
| `npm run check` | Conferências de dinheiro e de data, sem banco |
