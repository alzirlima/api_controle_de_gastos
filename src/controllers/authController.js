import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Campos do usuário que podem ser devolvidos (nunca a senha)
const publicUserFields = { id: true, name: true, email: true, createdAt: true };

export async function register(req, res) {
  const { name, email, password } = req.body ?? {};
  const errors = [];

  if (typeof name !== 'string' || name.trim() === '') errors.push('name é obrigatório.');
  else if (name.trim().length > 100) errors.push('name deve ter no máximo 100 caracteres.');

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) errors.push('email inválido.');

  if (typeof password !== 'string' || password.length < 6) {
    errors.push('password deve ter no mínimo 6 caracteres.');
  }

  if (errors.length > 0) return res.status(400).json({ errors });

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) return res.status(409).json({ error: 'E-mail já cadastrado.' });

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
    },
    select: publicUserFields,
  });

  return res.status(201).json(user);
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ errors: ['email e password são obrigatórios.'] });
  }

  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  const validPassword = user ? await bcrypt.compare(password, user.password) : false;

  // Mensagem genérica: não revela se o e-mail existe
  if (!validPassword) return res.status(401).json({ error: 'E-mail ou senha inválidos.' });

  const token = jwt.sign({ id: user.id, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

  return res.status(200).json({ token });
}
