import { Router } from 'express';
import {
  listTickets,
  getTicket,
  createTicket,
  assignTicket,
  updateStatus,
  resolveTicket,
  completeTicket,
  getQueueStats,
  getMyAssignedStats,
  getMyAssignedTickets,
  getTicketAttachment,
  exportTicketPdf,
  reclassifyTicket,
  returnTicketToQueue,
  reopenTicket,
  rateTicket,
} from './tickets.controller.js';
import { listCategories, getCategoryBySlug } from './categories.controller.js';
import { authMiddleware } from '../../middlewares/auth.js';
import { uploadTicketAttachments } from './attachments.js';

const router = Router();

// Categorias públicas / autenticadas
router.get('/categories', listCategories);
router.get('/categories/:slug', getCategoryBySlug);

// Chamados autenticados
router.get('/', authMiddleware, listTickets);
router.get('/queue-stats', authMiddleware, getQueueStats);
router.get('/my-stats', authMiddleware, getMyAssignedStats);
router.get('/my-assigned', authMiddleware, getMyAssignedTickets);
router.get('/:id', authMiddleware, getTicket);
router.get('/:id/pdf', authMiddleware, exportTicketPdf);
router.get('/:id/attachments/:attachmentId', authMiddleware, getTicketAttachment);
router.get('/:id/attachments/:attachmentId/preview', authMiddleware, getTicketAttachment);
router.get('/:id/attachments/:attachmentId/download', authMiddleware, getTicketAttachment);
router.post('/', authMiddleware, uploadTicketAttachments, createTicket);
router.post('/:id/assign', authMiddleware, assignTicket);
router.post('/:id/return-to-queue', authMiddleware, returnTicketToQueue);
router.post('/:id/status', authMiddleware, updateStatus);
router.post('/:id/resolve', authMiddleware, resolveTicket);
router.post('/:id/complete', authMiddleware, completeTicket);
router.post('/:id/reopen', authMiddleware, reopenTicket);
router.post('/:id/rate', authMiddleware, rateTicket);
router.post('/:id/reclassify', authMiddleware, reclassifyTicket);

export default router;
