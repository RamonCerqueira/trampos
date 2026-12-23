# Guia de Configuração - Missão Cumprida
**Data:** 18/03/2026

Este documento resume as etapas necessárias para configurar e rodar o sistema localmente.

## 1. Variáveis de Ambiente
O arquivo [.env](file:///c:/Users/Ramon%20DevTec/Desktop/Projetos/MissaoCumprida/.env) na raiz do projeto deve conter as seguintes configurações:

```env
# Configurações do Banco de Dados
DATABASE_URL="postgresql://postgres:4321@localhost:5432/MissaoCumprida"

# Autenticação
JWT_SECRET="segredo-muito-seguro-123"

# Portas das Aplicações
API_URL="http://localhost:3001"
PORT=3000
```

## 2. Banco de Dados
Certifique-se de que seu PostgreSQL local está rodando na porta **5432** com o usuário `postgres` e senha `4321` (conforme configurado no seu `.env`).

## 3. Configuração do Projeto (pnpm)
O projeto foi migrado para utilizar o **pnpm**, que é mais eficiente para gerenciar este monorepo.

- **Instalar dependências:**
  ```bash
  pnpm install
  ```

- **Configuração do Prisma:**
  Sincronize o banco de dados com os comandos abaixo:
  ```bash
  npx prisma generate
  npx prisma db push
  ```

- **Popular Dados Iniciais (Seed):**
  ```bash
  npm run db:seed
  ```

## 4. Como Rodar o Sistema

### Opção A: Rodar tudo simultaneamente (Raiz)
Para rodar tanto o Frontend (Web) quanto o Backend (API) de uma só vez:

```bash
pnpm run dev
```

### Opção B: Rodar aplicações individualmente
Caso prefira rodar apenas um dos módulos:

- **Backend (API):**
  ```bash
  cd apps/api
  pnpm run dev
  ```

- **Frontend (Web):**
  ```bash
  cd apps/web
  pnpm run dev
  ```

## 5. Resolução de Problemas (Troubleshooting)

### Erro: `'turbo' não é reconhecido`
Este erro ocorre quando o Turbo não está no PATH global. No pnpm, você deve usar o comando configurado no root:
```bash
pnpm run dev
```

### Erro Prisma: `url is no longer supported`
Se você ver este erro, é porque o Prisma foi atualizado para a versão 7 (que mudou a forma de configurar o banco). O projeto foi fixado na versão **6.4.1** no `package.json` para manter a compatibilidade com o formato atual.

---
*Guia atualizado para utilizar pnpm e resolver conflitos de versão do Prisma.*
