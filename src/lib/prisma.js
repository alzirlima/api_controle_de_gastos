import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.ts';

// Adapter do driver mariadb, compatível com MySQL (exigido pelo Prisma 7)
const adapter = new PrismaMariaDb({
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  connectionLimit: 5,
  allowPublicKeyRetrieval: true, // necessário para a autenticação padrão do MySQL 8
});

// Instância única, compartilhada por toda a aplicação
const prisma = new PrismaClient({ adapter });

export default prisma;
