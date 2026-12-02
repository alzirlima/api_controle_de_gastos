import bcrypt from 'bcryptjs';
import prisma from '../src/lib/prisma.js';

const CATEGORIES = ['Alimentação', 'Transporte', 'Moradia', 'Lazer', 'Saúde', 'Educação'];

async function main() {
  // Categorias (upsert permite rodar o seed mais de uma vez sem duplicar)
  for (const name of CATEGORIES) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }
  const categories = await prisma.category.findMany();
  const categoryId = (name) => categories.find((c) => c.name === name).id;

  // Usuário de teste
  const password = await bcrypt.hash('123456', 10);
  const user = await prisma.user.upsert({
    where: { email: 'teste@email.com' },
    update: { password },
    create: { name: 'Usuário Teste', email: 'teste@email.com', password },
  });

  // Despesas iniciais do usuário de teste (recriadas a cada execução)
  await prisma.expense.deleteMany({ where: { userId: user.id } });
  await prisma.expense.createMany({
    data: [
      { description: 'Supermercado do mês', amount: 452.9, date: new Date('2026-11-05'), categoryId: categoryId('Alimentação'), userId: user.id },
      { description: 'Aluguel', amount: 1200, date: new Date('2026-11-10'), categoryId: categoryId('Moradia'), userId: user.id },
      { description: 'Uber para o trabalho', amount: 23.5, date: new Date('2026-11-12'), categoryId: categoryId('Transporte'), userId: user.id },
      { description: 'Cinema', amount: 60, date: new Date('2026-11-20'), categoryId: categoryId('Lazer'), userId: user.id },
      { description: 'Curso online de Node.js', amount: 89.9, date: new Date('2026-11-25'), categoryId: categoryId('Educação'), userId: user.id },
    ],
  });

  console.log(`Seed concluído: ${categories.length} categorias, usuário ${user.email} e 5 despesas.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
