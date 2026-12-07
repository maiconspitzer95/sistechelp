import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { Request, Response, NextFunction } from 'express';

// Anexos do módulo de Desenvolvimento: uploads/dev (acesso direto bloqueado; somente via API)
export function getDevUploadDir(): string {
  const dir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads', 'dev');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

type Kind = 'pdf' | 'png' | 'jpeg' | 'webp' | 'gif' | 'zip' | 'ole' | 'text';
const ALLOWED: Record<string, Kind> = {
  '.pdf': 'pdf', '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.gif': 'gif',
  '.docx': 'zip', '.xlsx': 'zip', '.pptx': 'zip', '.odt': 'zip', '.ods': 'zip', '.odp': 'zip', '.vsdx': 'zip', '.zip': 'zip',
  '.doc': 'ole', '.xls': 'ole', '.ppt': 'ole', '.vsd': 'ole',
  '.txt': 'text', '.csv': 'text', '.md': 'text', '.drawio': 'text', '.xml': 'text', '.json': 'text',
};
export const MAX_FILE_MB = 20;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => { try { cb(null, getDevUploadDir()); } catch (e: any) { cb(e, ''); } },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `dev_${Date.now()}_${crypto.randomBytes(10).toString('hex')}${ALLOWED[ext] ? ext : '.bin'}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 10, fields: 60, fieldSize: 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED[ext]) {
      const err: any = new Error(`Formato não permitido: ${file.originalname}. Envie PDF, Word, Excel, PowerPoint, imagens, diagramas (.drawio/.vsdx) ou texto.`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

/** Valida o conteúdo real do arquivo (assinatura), impedindo executáveis renomeados. */
export function validFileContent(filePath: string, originalName: string): boolean {
  const kind = ALLOWED[path.extname(originalName).toLowerCase()];
  if (!kind) return false;
  const fd = fs.openSync(filePath, 'r');
  const head = Buffer.alloc(4096);
  const n = fs.readSync(fd, head, 0, 4096, 0);
  fs.closeSync(fd);
  const b = head.subarray(0, n);
  if (n < 4 && kind !== 'text') return false;
  switch (kind) {
    case 'pdf': return b.subarray(0, 5).toString('latin1') === '%PDF-';
    case 'png': return b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    case 'jpeg': return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'gif': return b.subarray(0, 4).toString('latin1') === 'GIF8';
    case 'webp': return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP';
    case 'zip': return b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05);
    case 'ole': return b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
    case 'text': return !b.includes(0x00) && !/^(MZ|\x7fELF)/.test(b.subarray(0, 4).toString('latin1'));
  }
}

export function cleanupFiles(files?: Express.Multer.File[] | null) {
  for (const f of files || []) { try { if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path); } catch { /* ignora */ } }
}

/** Middleware multipart: campo "anexos" (até 10 arquivos). Valida assinatura após o upload. */
export function devUpload(req: Request, res: Response, next: NextFunction) {
  upload.array('anexos', 10)(req, res, (err: any) => {
    if (err) {
      const message = err instanceof multer.MulterError
        ? (err.code === 'LIMIT_FILE_SIZE' ? `Cada arquivo pode ter no máximo ${MAX_FILE_MB} MB.` : err.code === 'LIMIT_FILE_COUNT' ? 'Envie no máximo 10 arquivos por vez.' : `Erro no upload: ${err.message}`)
        : err.message || 'Arquivo inválido';
      return res.status(400).json({ error: message });
    }
    const files = (req.files as Express.Multer.File[]) || [];
    const bad = files.find((f) => !validFileContent(f.path, f.originalname));
    if (bad) {
      cleanupFiles(files);
      return res.status(400).json({ error: `O conteúdo do arquivo "${bad.originalname}" não corresponde ao formato informado.` });
    }
    next();
  });
}

/** Lê campos de formulário multipart que chegam como JSON em "dados". */
export function bodyData(req: Request): any {
  if (typeof req.body?.dados === 'string') {
    try { return JSON.parse(req.body.dados); } catch { const e: any = new Error('Dados do formulário inválidos'); e.status = 400; throw e; }
  }
  return req.body || {};
}

export function sendStoredFile(res: Response, filePath: string, originalName: string, mime: string | null, download: boolean) {
  const base = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(base + path.sep) || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'Arquivo não encontrado no servidor' });
  }
  const inline = !download && /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(mime || '');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', inline ? (mime as string) : 'application/octet-stream');
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(originalName)}`);
  fs.createReadStream(resolved).pipe(res);
}
