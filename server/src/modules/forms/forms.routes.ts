import { Router } from 'express';
import {
  listFormOptions,
  createFormOption,
  updateFormOption,
  deleteFormOption,
} from './forms.controller.js';
import { authMiddleware, requireRole } from '../../middlewares/auth.js';

const router = Router();

// Listar opções (público / colaboradores logados veem opções ativas; Master vê tudo)
router.get('/options', authMiddleware, listFormOptions);

// Gerenciamento restrito ao Master
router.post('/options', authMiddleware, requireRole(['master']), createFormOption);
router.put('/options/:id', authMiddleware, requireRole(['master']), updateFormOption);
router.delete('/options/:id', authMiddleware, requireRole(['master']), deleteFormOption);

export default router;
