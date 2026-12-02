import { Router } from 'express';
import auth from '../middlewares/auth.js';
import { listCategories } from '../controllers/categoryController.js';

const router = Router();

router.use(auth); // todas as rotas de /categories exigem token

router.get('/', listCategories);

export default router;
