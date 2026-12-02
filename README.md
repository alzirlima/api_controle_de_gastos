# API de Controle de Gastos

API REST em **Node.js + Express 5 + Prisma 7 + MySQL** em que cada usuário se cadastra, faz login e registra as próprias despesas, classificadas em categorias. As rotas de categorias e despesas são protegidas por **JWT**, e cada usuário só vê e altera as próprias despesas.

Trabalho da disciplina T242 - Desenvolvimento de Plataformas Web (UNIFOR).

## Tecnologias

- Node.js **22.18 ou superior**
- Express 5
- Prisma 7 com MySQL, por meio do adapter `@prisma/adapter-mariadb`
- bcryptjs (hash das senhas)
- jsonwebtoken (autenticação JWT)
- Docker (opcional, para subir o MySQL)

## Usuário de teste

Criado pelo seed:

| Campo  | Valor             |
|--------|-------------------|
| E-mail | `teste@email.com` |
| Senha  | `123456`          |

O seed também cadastra as categorias **Alimentação, Transporte, Moradia, Lazer, Saúde e Educação** e 5 despesas do usuário de teste.

## Como executar

### 1. Instalar as dependências

```bash
npm install
```

### 2. Configurar as variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

| Variável            | Descrição                                     | Valor padrão       |
|---------------------|-----------------------------------------------|--------------------|
| `DATABASE_HOST`     | Host do MySQL                                 | `localhost`        |
| `DATABASE_PORT`     | Porta do MySQL                                | `3306`             |
| `DATABASE_USER`     | Usuário do MySQL                              | `root`             |
| `DATABASE_PASSWORD` | Senha do MySQL                                | `root`             |
| `DATABASE_NAME`     | Nome do banco                                 | `controle_gastos`  |
| `JWT_SECRET`        | Segredo usado para assinar os tokens          | (troque o valor)   |
| `JWT_EXPIRES_IN`    | Tempo de expiração do token (ex.: `1d`, `2h`) | `1d`               |
| `PORT`              | Porta da API                                  | `3000`             |

### 3. Subir o banco de dados

**Opção A: com Docker (recomendado).** O `docker-compose.yml` já cria o MySQL com o banco `controle_gastos`, usuário `root` e senha `root`, os mesmos valores do `.env.example`:

```bash
docker compose up -d
```

Aguarde cerca de 15 segundos na primeira execução, enquanto o MySQL inicializa.

**Opção B: MySQL já instalado.** Crie o banco e ajuste no `.env` os dados de conexão:

```sql
CREATE DATABASE controle_gastos;
```

### 4. Gerar o Prisma Client, criar as tabelas e popular o banco

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

- `prisma generate` gera o client em `src/generated/prisma`.
- `prisma migrate deploy` cria todas as tabelas a partir das migrations em `prisma/migrations`.
- `prisma db seed` cadastra as categorias, o usuário de teste e as despesas iniciais (também pode ser executado com `npm run seed`).

### 5. Iniciar a API

```bash
npm start
```

Para desenvolvimento, com reinício automático: `npm run dev`.

A API ficará disponível em `http://localhost:3000`.

## Testando com o Postman

Importe o arquivo **`postman_collection.json`** no Postman (*Import → File*). A collection usa a variável `baseUrl` (padrão `http://localhost:3000`).

1. Execute **Auth → Login (200)**. O token é salvo automaticamente na variável `token` e passa a ser usado pelas demais requisições.
2. As requisições estão agrupadas por rota, e cada uma indica no nome o status esperado: os casos de sucesso e os erros **400, 401, 404 e 409**.
3. **Despesas → Cadastrar despesa (201)** salva o id criado na variável `expenseId`, que é usado pelas requisições de detalhar, atualizar e remover.
4. Para testar o 404 de despesa de outro usuário, execute antes **Auth → Cadastrar outro usuário** e **Auth → Login do outro usuário**.

A collection inteira pode ser executada em ordem com o *Collection Runner* do Postman.

## Rotas

| Método | Rota              | Autenticação | Descrição                                                      |
|--------|-------------------|:------------:|----------------------------------------------------------------|
| POST   | `/auth/register`  | Não          | Cadastra um usuário (`name`, `email`, `password`)              |
| POST   | `/auth/login`     | Não          | Faz login e retorna o token JWT                                |
| GET    | `/categories`     | Sim          | Lista as categorias                                            |
| GET    | `/expenses`       | Sim          | Lista as despesas do usuário logado (filtro `?categoryId=`)    |
| GET    | `/expenses/:id`   | Sim          | Detalha uma despesa do usuário logado                          |
| POST   | `/expenses`       | Sim          | Cadastra uma despesa                                           |
| PUT    | `/expenses/:id`   | Sim          | Atualiza uma despesa                                           |
| DELETE | `/expenses/:id`   | Sim          | Remove uma despesa (responde 204, sem corpo)                   |

As rotas autenticadas exigem o cabeçalho:

```
Authorization: Bearer <token>
```

### Exemplos de corpo

`POST /auth/register`

```json
{ "name": "Maria Silva", "email": "maria@email.com", "password": "abcdef" }
```

`POST /auth/login`

```json
{ "email": "teste@email.com", "password": "123456" }
```

`POST /expenses` e `PUT /expenses/:id`

```json
{ "description": "Farmácia", "amount": 35.8, "date": "2026-12-01", "categoryId": 5 }
```

### Validações das despesas

- `description`: obrigatória, até 100 caracteres.
- `amount`: número maior que zero.
- `date`: data válida no formato `AAAA-MM-DD`.
- `categoryId`: id de uma categoria existente.

O usuário dono da despesa é sempre obtido do token (`req.user`). Um `userId` enviado no corpo é ignorado.

### Códigos de status

| Código | Quando ocorre                                                                       |
|--------|-------------------------------------------------------------------------------------|
| 200    | Consulta, login ou atualização realizados com sucesso                               |
| 201    | Usuário ou despesa criados                                                          |
| 204    | Despesa removida                                                                    |
| 400    | Dados inválidos ou JSON mal formado                                                 |
| 401    | Token ausente, mal formatado, inválido ou expirado; ou credenciais inválidas        |
| 404    | Despesa inexistente ou pertencente a outro usuário; rota inexistente                |
| 409    | E-mail já cadastrado                                                                |

## Estrutura do projeto

```
├── prisma/
│   ├── migrations/           # migrations versionadas
│   ├── schema.prisma         # models User, Category e Expense
│   └── seed.js               # categorias, usuário de teste e despesas
├── src/
│   ├── controllers/          # validação de entrada, acesso ao banco e respostas HTTP
│   │   ├── authController.js
│   │   ├── categoryController.js
│   │   └── expenseController.js
│   ├── lib/
│   │   └── prisma.js         # instância única do Prisma Client
│   ├── middlewares/
│   │   └── auth.js           # validação do JWT e preenchimento de req.user
│   ├── routes/               # definição das rotas e aplicação do middleware
│   │   ├── authRoutes.js
│   │   ├── categoryRoutes.js
│   │   └── expenseRoutes.js
│   └── server.js             # configuração do Express e registro das rotas
├── docker-compose.yml        # MySQL 8.4
├── prisma.config.js          # configuração do Prisma 7 (URL do banco, migrations, seed)
├── postman_collection.json   # collection do Postman
└── .env.example
```

## Modelo de dados

- **User** (`id`, `name`, `email` único, `password` em hash, `createdAt`)
- **Category** (`id`, `name` único)
- **Expense** (`id`, `description`, `amount`, `date`, `createdAt`, `userId`, `categoryId`)

Relacionamentos: **User 1:N Expense** e **Category 1:N Expense**.
# api_controle_de_gastos
