import { Router } from 'express';
import multer from 'multer';
import {
  listExtensions,
  createExtension,
  updateExtension,
  deleteExtension,
  previewPdfImport,
  applyPdfImport,
  getImportHistory,
} from './extensions.controller.js';
import { authMiddleware, requireRole } from '../../middlewares/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
});

const router = Router();

// Consultas gerais autenticadas
router.get('/', authMiddleware, listExtensions);

// Rotas administrativas exclusivas do Administrador Master
router.post('/', authMiddleware, requireRole(['master']), createExtension);
router.put('/:id', authMiddleware, requireRole(['master']), updateExtension);
router.delete('/:id', authMiddleware, requireRole(['master']), deleteExtension);

// Atualização e Importação de PDF
router.post('/preview-pdf', authMiddleware, requireRole(['master']), upload.single('file'), previewPdfImport);
router.post('/apply-pdf', authMiddleware, requireRole(['master']), applyPdfImport);
router.get('/history', authMiddleware, requireRole(['master']), getImportHistory);

export default router;
