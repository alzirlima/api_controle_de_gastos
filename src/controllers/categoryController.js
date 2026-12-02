import prisma from '../lib/prisma.js';

export async function listCategories(req, res) {
  const categories = await prisma.category.findMany({ orderBy: { name: 'asc' } });
  return res.status(200).json(categories);
}
