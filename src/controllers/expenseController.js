import prisma from '../lib/prisma.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// Categoria incluída nas respostas de despesa (relacionamento Category 1:N Expense)
const includeCategory = { category: { select: { id: true, name: true } } };

// Devolve a data no formato AAAA-MM-DD e omite o userId da resposta
function formatExpense({ userId, ...expense }) {
  return { ...expense, date: expense.date.toISOString().slice(0, 10) };
}

// Converte um id (parâmetro de rota ou query) para inteiro positivo; null se inválido
function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejeita datas inexistentes como 2026-02-30
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

// Valida o corpo do POST/PUT. Retorna { errors } ou { data } pronto para o Prisma.
async function validateExpenseBody(body) {
  const { description, amount, date, categoryId } = body ?? {};
  const errors = [];

  if (typeof description !== 'string' || description.trim() === '') {
    errors.push('description é obrigatória.');
  } else if (description.trim().length > 100) {
    errors.push('description deve ter no máximo 100 caracteres.');
  }

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    errors.push('amount deve ser um número maior que zero.');
  }

  if (!isValidDate(date)) {
    errors.push('date deve ser uma data válida no formato AAAA-MM-DD.');
  }

  const parsedCategoryId = Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null;
  if (parsedCategoryId === null) {
    errors.push('categoryId deve ser um número inteiro positivo.');
  } else {
    const category = await prisma.category.findUnique({ where: { id: parsedCategoryId } });
    if (!category) errors.push('categoryId não corresponde a uma categoria existente.');
  }

  if (errors.length > 0) return { errors };

  return {
    data: {
      description: description.trim(),
      amount,
      date: new Date(`${date}T00:00:00Z`),
      categoryId: parsedCategoryId,
    },
  };
}

// Busca a despesa garantindo que pertence ao usuário logado
function findUserExpense(id, userId) {
  return prisma.expense.findFirst({ where: { id, userId }, include: includeCategory });
}

export async function listExpenses(req, res) {
  const where = { userId: req.user.id };

  if (req.query.categoryId !== undefined) {
    const categoryId = parseId(req.query.categoryId);
    if (categoryId === null) {
      return res.status(400).json({ errors: ['categoryId deve ser um número inteiro positivo.'] });
    }
    where.categoryId = categoryId;
  }

  const expenses = await prisma.expense.findMany({
    where,
    include: includeCategory,
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });

  return res.status(200).json(expenses.map(formatExpense));
}

export async function getExpense(req, res) {
  const id = parseId(req.params.id);
  const expense = id && (await findUserExpense(id, req.user.id));

  if (!expense) return res.status(404).json({ error: 'Despesa não encontrada.' });

  return res.status(200).json(formatExpense(expense));
}

export async function createExpense(req, res) {
  const { errors, data } = await validateExpenseBody(req.body);
  if (errors) return res.status(400).json({ errors });

  // O dono da despesa vem sempre do token, nunca do corpo da requisição
  const expense = await prisma.expense.create({
    data: { ...data, userId: req.user.id },
    include: includeCategory,
  });

  return res.status(201).json(formatExpense(expense));
}

export async function updateExpense(req, res) {
  const id = parseId(req.params.id);
  const existing = id && (await findUserExpense(id, req.user.id));
  if (!existing) return res.status(404).json({ error: 'Despesa não encontrada.' });

  const { errors, data } = await validateExpenseBody(req.body);
  if (errors) return res.status(400).json({ errors });

  const expense = await prisma.expense.update({
    where: { id },
    data,
    include: includeCategory,
  });

  return res.status(200).json(formatExpense(expense));
}

export async function deleteExpense(req, res) {
  const id = parseId(req.params.id);
  const { count } = id
    ? await prisma.expense.deleteMany({ where: { id, userId: req.user.id } })
    : { count: 0 };

  if (count === 0) return res.status(404).json({ error: 'Despesa não encontrada.' });

  return res.status(204).send();
}
