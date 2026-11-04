import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { Request, Response, NextFunction } from 'express';

// Diretório de armazenamento seguro de anexos
export function getAttachmentsDir(): string {
  const uploadDirName = process.env.UPLOAD_DIR || 'uploads';
  const dir = path.resolve(process.cwd(), uploadDirName, 'attachments');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

// Configuração do multer diskStorage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      const dir = getAttachmentsDir();
      cb(null, dir);
    } catch (err: any) {
      cb(err, '');
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext) ? ext : '.png';
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    cb(null, `anexo_${unique}${safeExt}`);
  },
});

const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];

export const multerUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Limite de 10 MB por imagem
    files: 5,                   // Máximo de 5 imagens
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    if (!allowedExtensions.includes(ext) || !allowedMimes.includes(mime)) {
      const err: any = new Error(
        `O arquivo "${file.originalname}" possui formato inválido. Apenas imagens PNG, JPG, JPEG e WEBP são aceitas.`
      );
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }
    cb(null, true);
  },
});

// Middleware seguro que intercepta erros do Multer e retorna mensagens amigáveis
export function uploadTicketAttachments(req: Request, res: Response, next: NextFunction) {
  multerUpload.array('imagens', 5)(req, res, (err: any) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            error: 'O tamanho da imagem não pode ultrapassar 10 MB. Selecione arquivos menores.',
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(400).json({
            error: 'Você pode anexar no máximo 5 imagens de referência por chamado.',
          });
        }
        return res.status(400).json({ error: `Erro no upload de arquivos: ${err.message}` });
      }
      return res.status(400).json({ error: err.message || 'Arquivo inválido para upload' });
    }
    next();
  });
}

/**
 * Validação rigorosa dos magic bytes do arquivo em disco
 * Garante que o arquivo é realmente uma imagem PNG, JPEG ou WEBP,
 * e não um executável ou script renomeado com extensão de imagem.
 */
export function isValidImageMagicBytes(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;

    const buffer = Buffer.alloc(16);
    const fd = fs.openSync(filePath, 'r');
    const bytesRead = fs.readSync(fd, buffer, 0, 16, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) return false;

    // 1. PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return true;
    }

    // 2. JPEG / JPG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return true;
    }

    // 3. WEBP: RIFF (bytes 0..3) e WEBP (bytes 8..11)
    const isRiff =
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46; // 'RIFF'
    const isWebp =
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50; // 'WEBP'
    if (isRiff && isWebp) {
      return true;
    }

    return false;
  } catch (err) {
    console.error('Erro ao verificar magic bytes da imagem:', err);
    return false;
  }
}

/**
 * Exclui arquivos em disco para evitar arquivos órfãos em caso de erro
 */
export function cleanupUploadedFiles(files?: Express.Multer.File[] | null) {
  if (!files || !Array.isArray(files)) return;
  for (const file of files) {
    try {
      if (file.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    } catch (err: any) {
      console.warn(`Aviso ao remover arquivo órfão (${file.path}): ${err.message}`);
    }
  }
}
