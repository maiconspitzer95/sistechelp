import { Response } from 'express';
import { query } from '../../config/database.js';
import { AuthRequest } from '../../middlewares/auth.js';
import { logAudit } from '../../utils/audit.js';
// @ts-ignore
import { PDFParse } from 'pdf-parse';

// Função de normalização para buscas insensíveis a acentos e maiúsculas
export function normalizeText(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 1. Extração estruturada a partir do buffer do PDF
export async function parseRamaisFromPdfBuffer(buf: Buffer) {
  const parser: any = new PDFParse(new Uint8Array(buf));
  if (typeof parser.load === 'function') {
    await parser.load();
  }
  const textRes = await parser.getText();
  const rawText = textRes.text;

  const lines = rawText.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
  const records: Array<{ setor: string; ramal: string; pagina: number }> = [];

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (line.startsWith('SETOR RAMAL') || line.startsWith('-- ') || line.includes('of 1 --')) {
      continue;
    }

    const matches: Array<{ ramal: string; start: number; end: number }> = [];
    let match: RegExpExecArray | null;
    const regex = /\s+(\d{1,4}(?:\s*-\s*\d{1,4})*)(?=\s+[A-Za-zÀ-ÿ]|$)/g;
    while ((match = regex.exec(line)) !== null) {
      matches.push({
        ramal: match[1].trim(),
        start: match.index,
        end: regex.lastIndex,
      });
    }

    if (matches.length === 0) continue;

    let lastEnd = 0;
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const setorRaw = line.substring(lastEnd, m.start).trim();
      const ramal = m.ramal;
      lastEnd = m.end;

      if (setorRaw) {
        records.push({
          setor: setorRaw,
          ramal: ramal,
          pagina: 1,
        });
      }
    }
  }

  return records;
}

// 2. Listar ramais para a interface administrativa do Master (e consulta geral)
export async function listExtensions(req: AuthRequest, res: Response) {
  try {
    const { search, status, page = '1', limit = '50' } = req.query;
    const isMaster = req.user?.perfil_codigo === 'master';

    let sql = `
      SELECT id, setor, descricao, ramal, observacoes, pagina_origem, ativo, created_at, updated_at
      FROM ramais_internos
      WHERE 1=1
    `;
    const params: any[] = [];

    // Se não for master, só lista os ativos
    if (!isMaster) {
      sql += ` AND ativo = true`;
    } else if (status === 'ativo') {
      sql += ` AND ativo = true`;
    } else if (status === 'inativo') {
      sql += ` AND ativo = false`;
    }

    if (search && typeof search === 'string' && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(setor) LIKE $${params.length} OR LOWER(ramal) LIKE $${params.length} OR LOWER(COALESCE(descricao, '')) LIKE $${params.length})`;
    }

    // Contagem total
    const countSql = `SELECT count(*)::int as total FROM (${sql}) as filtered`;
    const countRes = await query(countSql, params);
    const total = countRes.rows[0]?.total || 0;

    sql += ` ORDER BY setor ASC, ramal ASC`;

    const pageNum = Math.max(1, parseInt(String(page)) || 1);
    const limitNum = Math.max(1, Math.min(200, parseInt(String(limit)) || 50));
    const offset = (pageNum - 1) * limitNum;

    params.push(limitNum);
    sql += ` LIMIT $${params.length}`;
    params.push(offset);
    sql += ` OFFSET $${params.length}`;

    const result = await query(sql, params);

    // Estatísticas adicionais para o topo da tela
    const statsRes = await query(`
      SELECT 
        count(*)::int as total_geral,
        count(*) FILTER (WHERE ativo = true)::int as total_ativos,
        count(*) FILTER (WHERE ativo = false)::int as total_inativos,
        MAX(updated_at) as ultima_atualizacao
      FROM ramais_internos
    `);

    return res.json({
      extensions: result.rows,
      data: result.rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      stats: statsRes.rows[0] || {},
    });
  } catch (error) {
    console.error('Erro ao listar ramais:', error);
    return res.status(500).json({ error: 'Erro ao listar ramais internos' });
  }
}

// 3. Criar ramal manualmente (Apenas Master)
export async function createExtension(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { setor, ramal, descricao, observacoes, pagina_origem = 1, ativo = true } = req.body;

    if (!setor || !setor.trim()) {
      return res.status(400).json({ error: 'O nome do setor é obrigatório' });
    }
    if (!ramal || !ramal.trim()) {
      return res.status(400).json({ error: 'O número do ramal é obrigatório' });
    }

    const insertRes = await query(
      `INSERT INTO ramais_internos (setor, ramal, descricao, observacoes, pagina_origem, ativo, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [
        setor.trim(),
        ramal.trim(),
        descricao ? descricao.trim() : null,
        observacoes ? observacoes.trim() : null,
        pagina_origem ? parseInt(String(pagina_origem)) : 1,
        Boolean(ativo),
      ]
    );

    const novoRamal = insertRes.rows[0];

    await logAudit(req, user.id, 'criacao_ramal', 'ramais_internos', novoRamal.id, null, novoRamal);

    return res.status(201).json({ extension: novoRamal, data: novoRamal });
  } catch (error) {
    console.error('Erro ao criar ramal:', error);
    return res.status(500).json({ error: 'Erro ao cadastrar novo ramal' });
  }
}

// 4. Editar ramal (Apenas Master)
export async function updateExtension(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { id } = req.params;
    const { setor, ramal, descricao, observacoes, pagina_origem, ativo } = req.body;

    const existingRes = await query(`SELECT * FROM ramais_internos WHERE id = $1`, [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Ramal não encontrado' });
    }

    const atual = existingRes.rows[0];
    const novoSetor = setor !== undefined ? setor.trim() : atual.setor;
    const novoRamal = ramal !== undefined ? ramal.trim() : atual.ramal;
    const novaDescricao = descricao !== undefined ? (descricao ? descricao.trim() : null) : atual.descricao;
    const novasObservacoes = observacoes !== undefined ? (observacoes ? observacoes.trim() : null) : atual.observacoes;
    const novaPagina = pagina_origem !== undefined ? parseInt(String(pagina_origem)) : atual.pagina_origem;
    const novoAtivo = ativo !== undefined ? Boolean(ativo) : atual.ativo;

    if (!novoSetor) {
      return res.status(400).json({ error: 'O nome do setor não pode ficar vazio' });
    }
    if (!novoRamal) {
      return res.status(400).json({ error: 'O número do ramal não pode ficar vazio' });
    }

    const updateRes = await query(
      `UPDATE ramais_internos
       SET setor = $1, ramal = $2, descricao = $3, observacoes = $4, pagina_origem = $5, ativo = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [novoSetor, novoRamal, novaDescricao, novasObservacoes, novaPagina, novoAtivo, id]
    );

    const atualizado = updateRes.rows[0];

    await logAudit(req, user.id, 'atualizacao_ramal', 'ramais_internos', id, atual, atualizado);

    return res.json({ extension: atualizado, data: atualizado });
  } catch (error) {
    console.error('Erro ao atualizar ramal:', error);
    return res.status(500).json({ error: 'Erro ao atualizar ramal' });
  }
}

// 5. Excluir ramal com confirmação (Apenas Master)
export async function deleteExtension(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { id } = req.params;

    const optRes = await query(`SELECT * FROM ramais_internos WHERE id = $1`, [id]);
    if (optRes.rows.length === 0) {
      return res.status(404).json({ error: 'Ramal não encontrado' });
    }

    const ramal = optRes.rows[0];

    await query(`DELETE FROM ramais_internos WHERE id = $1`, [id]);

    await logAudit(req, user.id, 'exclusao_ramal', 'ramais_internos', id, ramal, null);

    return res.json({ message: 'Ramal excluído com sucesso' });
  } catch (error) {
    console.error('Erro ao excluir ramal:', error);
    return res.status(500).json({ error: 'Erro ao excluir ramal' });
  }
}

// 6. Prévia da importação de PDF (compara PDF com banco e gera diff sem salvar)
export async function previewPdfImport(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Nenhum arquivo PDF foi enviado' });
    }

    const pdfBuffer = req.file.buffer;
    const extracted = await parseRamaisFromPdfBuffer(pdfBuffer);

    if (extracted.length === 0) {
      return res.status(400).json({
        error: 'Não foi possível extrair ramais do documento enviado. Certifique-se de que é um PDF com a estrutura padrão de ramais da Santa Casa.',
      });
    }

    // Buscar lista atual no banco
    const dbRes = await query(`SELECT id, setor, ramal, ativo FROM ramais_internos`);
    const currentDb = dbRes.rows;

    const currentMap = new Map<string, typeof currentDb[0]>();
    currentDb.forEach((r) => {
      currentMap.set(normalizeText(r.setor), r);
    });

    const pdfSetorNorms = new Set<string>();

    const novos: any[] = [];
    const alterados: any[] = [];
    const inalterados: any[] = [];

    extracted.forEach((item) => {
      const norm = normalizeText(item.setor);
      pdfSetorNorms.add(norm);

      if (currentMap.has(norm)) {
        const existing = currentMap.get(norm)!;
        if (existing.ramal !== item.ramal) {
          alterados.push({
            id: existing.id,
            setor: item.setor,
            ramal_anterior: existing.ramal,
            ramal_novo: item.ramal,
            pagina: item.pagina,
          });
        } else {
          inalterados.push({
            id: existing.id,
            setor: item.setor,
            ramal: item.ramal,
          });
        }
      } else {
        novos.push({
          setor: item.setor,
          ramal: item.ramal,
          pagina: item.pagina,
        });
      }
    });

    // Registros que estavam no banco mas não vieram no novo PDF
    const removidos: any[] = [];
    currentDb.forEach((existing) => {
      const norm = normalizeText(existing.setor);
      if (!pdfSetorNorms.has(norm)) {
        removidos.push({
          id: existing.id,
          setor: existing.setor,
          ramal: existing.ramal,
          ativo: existing.ativo,
        });
      }
    });

    return res.json({
      filename: req.file.originalname,
      filesize: req.file.size,
      total_pdf: extracted.length,
      total_banco_atual: currentDb.length,
      resumo: {
        novos: novos.length,
        alterados: alterados.length,
        removidos: removidos.length,
        inalterados: inalterados.length,
      },
      diff: {
        novos,
        alterados,
        removidos,
        inalterados,
      },
      extracted,
    });
  } catch (error: any) {
    console.error('Erro na prévia do PDF:', error);
    return res.status(500).json({ error: error.message || 'Erro ao processar PDF' });
  }
}

// 7. Aplicar atualização confirmada do PDF na base de dados
export async function applyPdfImport(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const { filename, filesize, extracted, desativar_removidos = true } = req.body;

    if (!Array.isArray(extracted) || extracted.length === 0) {
      return res.status(400).json({ error: 'Nenhum registro para importar' });
    }

    // Buscar lista atual para calcular diff definitivo
    const dbRes = await query(`SELECT id, setor, ramal, ativo FROM ramais_internos`);
    const currentDb = dbRes.rows;

    const currentMap = new Map<string, typeof currentDb[0]>();
    currentDb.forEach((r) => {
      currentMap.set(normalizeText(r.setor), r);
    });

    const pdfSetorNorms = new Set<string>();
    let novosCount = 0;
    let alteradosCount = 0;
    let removidosCount = 0;

    for (const item of extracted) {
      const norm = normalizeText(item.setor);
      pdfSetorNorms.add(norm);

      if (currentMap.has(norm)) {
        const existing = currentMap.get(norm)!;
        if (existing.ramal !== item.ramal || !existing.ativo) {
          await query(
            `UPDATE ramais_internos 
             SET ramal = $1, ativo = true, pagina_origem = $2, updated_at = NOW()
             WHERE id = $3`,
            [item.ramal, item.pagina || 1, existing.id]
          );
          alteradosCount++;
        }
      } else {
        await query(
          `INSERT INTO ramais_internos (setor, ramal, pagina_origem, ativo, updated_at)
           VALUES ($1, $2, $3, true, NOW())`,
          [item.setor, item.ramal, item.pagina || 1]
        );
        novosCount++;
      }
    }

    // Tratar removidos (desativação segura por padrão para não corromper histórico)
    for (const existing of currentDb) {
      const norm = normalizeText(existing.setor);
      if (!pdfSetorNorms.has(norm)) {
        if (desativar_removidos) {
          await query(
            `UPDATE ramais_internos SET ativo = false, updated_at = NOW() WHERE id = $1`,
            [existing.id]
          );
        } else {
          await query(`DELETE FROM ramais_internos WHERE id = $1`, [existing.id]);
        }
        removidosCount++;
      }
    }

    // Registrar no histórico de importações
    await query(
      `INSERT INTO historico_importacoes_ramais 
        (nome_arquivo, tamanho_bytes, total_registros, novos, alterados, removidos, usuario_id, dados_diff)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        filename || 'Lista de Ramal.pdf',
        filesize || null,
        extracted.length,
        novosCount,
        alteradosCount,
        removidosCount,
        user.id,
        JSON.stringify({
          novosCount,
          alteradosCount,
          removidosCount,
          data: new Date().toISOString(),
        }),
      ]
    );

    await logAudit(req, user.id, 'importacao_pdf_ramais', 'ramais_internos', null, null, {
      filename,
      total: extracted.length,
      novosCount,
      alteradosCount,
      removidosCount,
    });

    return res.json({
      message: 'Lista de ramais atualizada com sucesso!',
      total: extracted.length,
      novos: novosCount,
      alterados: alteradosCount,
      removidos: removidosCount,
    });
  } catch (error: any) {
    console.error('Erro ao aplicar importação de ramais:', error);
    return res.status(500).json({ error: error.message || 'Erro ao aplicar importação' });
  }
}

// 8. Histórico de importações (Apenas Master)
export async function getImportHistory(req: AuthRequest, res: Response) {
  try {
    const user = req.user!;
    if (user.perfil_codigo !== 'master') {
      return res.status(403).json({ error: 'Acesso restrito ao Administrador Master' });
    }

    const histRes = await query(`
      SELECT h.*, u.nome as usuario_nome
      FROM historico_importacoes_ramais h
      LEFT JOIN usuarios u ON u.id = h.usuario_id
      ORDER BY h.created_at DESC
      LIMIT 20
    `);

    return res.json({ history: histRes.rows });
  } catch (error) {
    console.error('Erro ao buscar histórico de importações:', error);
    return res.status(500).json({ error: 'Erro ao buscar histórico de importações' });
  }
}

// 9. FUNÇÃO DE LIMPEZA E FORMATAÇÃO AMIGÁVEL DE NOMES DE SETOR
export function cleanSectorName(raw: string): string {
  if (!raw) return '';
  let s = raw.trim();

  // Substituição de abreviações técnicas da lista para visual limpo
  s = s.replace(/marc\.?\s*exames(\s*conv\/?\s*part)?/gi, 'Marcação de Exames');
  s = s.replace(/\bconv\/?\s*part\b/gi, 'Convênios / Particular');
  s = s.replace(/\bP\.?\s*Enf(\.?|ermagem)\b/gi, 'Posto de Enfermagem');
  s = s.replace(/\bMarc\.?\s*Cirurgia\b/gi, 'Marcação de Cirurgia');
  s = s.replace(/\bMéd\.?\s*Enf\b/gi, 'Médicos / Enfermagem');
  s = s.replace(/\bSup\.?\s*Enf\b/gi, 'Supervisão de Enfermagem');
  s = s.replace(/\bServiço de Educação de Enf\.?\b/gi, 'Serviço de Educação de Enfermagem');
  s = s.replace(/\bLab\.?\s+Análises/gi, 'Laboratório de Análises');
  s = s.replace(/\bLaboratório Anatomia Pat\.?\b/gi, 'Laboratório de Anatomia Patológica');
  s = s.replace(/\bLog\.?\s*Suprimentos\b/gi, 'Logística e Suprimentos');
  s = s.replace(/\bCoord\.?\s*/gi, 'Coordenação ');
  s = s.replace(/Contas Médicas - Conv\.?/gi, 'Contas Médicas - Convênios');
  s = s.replace(/T\.I\s*\(CPD\)/gi, 'TI (CPD)');
  s = s.replace(/[\.\s]+$/, '').trim();

  return s;
}

// 10. FUNÇÃO DE CONSULTA INTELIGENTE DE RAMAIS USADA PELO CHIP
export async function searchRamalForChip(question: string): Promise<{ reply: string; suggestions?: string[] } | null> {
  const qNorm = normalizeText(question);

  // Verificar se há intenção explícita de ramal ou contato
  const isRamalIntent =
    /\b(ramal|ramais|telefone|telefones|ligar|contato|contatar|falar com|numero|número)\b/i.test(question);

  // Termo limpo de busca
  let term = qNorm
    .replace(/\b(qual|quais|o|os|a|as|de|do|da|dos|das|para|por|favor|me|passa|informe|diga|sabe|dizer|numero|setor|unidade|setores|interno|internos)\b/gi, ' ')
    .replace(/\b(ramal|ramais|telefone|telefones|ligar|contato|contatar)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Mapeamento de sinônimos comuns da Santa Casa
  const synonyms: Record<string, string> = {
    'rh': 'gestao de pessoas',
    'recursos humanos': 'gestao de pessoas',
    'dp': 'gestao de pessoas',
    'ti': 't i cpd',
    'cpd': 't i cpd',
    'informatica': 't i cpd',
    'bloco cirurgico': 'centro cirurgico',
    'arquivo': 'same arquivo hospitalar',
    'direcao': 'adm direcao provedoria',
    'provedoria': 'adm direcao provedoria',
    'almoxarifado': 'logistica e suprimentos',
    'faturamento': 'faturamento',
  };

  for (const [syn, mapped] of Object.entries(synonyms)) {
    if (term === syn || term.startsWith(syn + ' ') || term.endsWith(' ' + syn) || term.includes(' ' + syn + ' ')) {
      term = mapped;
      break;
    }
  }

  // Buscar todos os ramais ativos no PostgreSQL
  const res = await query('SELECT id, setor, ramal, descricao FROM ramais_internos WHERE ativo = true');
  const all = res.rows;

  if (all.length === 0) return null;

  // Detectar se a mensagem é a seleção direta de um setor (ex: clique no botão de sugestão ou envio do nome exato)
  const isDirectSelection =
    !isRamalIntent &&
    all.some((r) => {
      const rawNorm = normalizeText(r.setor);
      const cleanNorm = normalizeText(cleanSectorName(r.setor));
      return qNorm === rawNorm || qNorm === cleanNorm || term === rawNorm || term === cleanNorm;
    });

  // 1. Correspondência exata do setor (pelo nome original ou pelo nome limpo)
  const exactMatches = all.filter((r) => {
    const rawNorm = normalizeText(r.setor);
    const cleanNorm = normalizeText(cleanSectorName(r.setor));
    return rawNorm === term || cleanNorm === term || rawNorm === qNorm || cleanNorm === qNorm;
  });

  if (exactMatches.length > 0) {
    return formatResponse(exactMatches, isDirectSelection);
  }

  // 2. Se não foi intenção explícita nem correspondência exata, verificar se term é muito vago
  if (!isRamalIntent && term.length < 3) {
    return null;
  }

  // 3. Correspondência onde o setor contém o termo ou todas as palavras-chave
  const words = term.split(' ').filter((w) => w.length > 1);
  const matched = all.filter((r) => {
    const sNorm = normalizeText(r.setor);
    const cleanNorm = normalizeText(cleanSectorName(r.setor));
    if (sNorm.includes(term) || cleanNorm.includes(term)) return true;
    return (
      words.length > 0 &&
      (words.every((w) => sNorm.includes(w)) || words.every((w) => cleanNorm.includes(w)))
    );
  });

  if (matched.length > 0) {
    return handleCandidates(matched, isDirectSelection);
  }

  // 4. Correspondência parcial para termos relevantes (>= 4 letras)
  const partial = all.filter((r) => {
    const sNorm = normalizeText(r.setor);
    const cleanNorm = normalizeText(cleanSectorName(r.setor));
    return words.some((w) => w.length >= 4 && (sNorm.includes(w) || cleanNorm.includes(w)));
  });

  if (partial.length > 0) {
    return handleCandidates(partial, isDirectSelection);
  }

  // 5. Se o usuário explicitamente pediu um ramal e não encontramos:
  if (isRamalIntent) {
    return {
      reply: 'Não encontrei esse setor na lista de ramais disponível. Você pode tentar outro nome.',
      suggestions: ['TI (CPD)', 'Manutenção', 'Farmácia', 'Telefonista'],
    };
  }

  return null;
}

function handleCandidates(candidates: any[], isDirectSelection: boolean) {
  // Agrupar por nome do setor
  const groups = new Map<string, any[]>();
  for (const c of candidates) {
    if (!groups.has(c.setor)) {
      groups.set(c.setor, []);
    }
    groups.get(c.setor)!.push(c);
  }

  // Se houver apenas 1 setor (que pode ter 1 ou múltiplos ramais)
  if (groups.size === 1) {
    const firstEntry = groups.entries().next().value;
    if (firstEntry) {
      const [, items] = firstEntry;
      return formatResponse(items, isDirectSelection);
    }
  }

  // Se houver mais de um setor diferente (múltiplos resultados)
  const sectorNames = Array.from(groups.keys());
  const cleanedNames = Array.from(new Set(sectorNames.map(cleanSectorName)));

  return {
    reply: 'Encontrei mais de um setor com esse nome. Qual deles você procura?',
    suggestions: cleanedNames.slice(0, 6),
  };
}

function formatResponse(items: any[], isDirectSelection: boolean) {
  const setor = items[0].setor;
  const cleanedSetor = cleanSectorName(setor);

  if (items.length === 1) {
    const ramalNum = items[0].ramal;
    if (isDirectSelection) {
      return {
        reply: `O ramal do setor selecionado é **${ramalNum}**.`,
        suggestions: ['Outro ramal', 'Consultar meus chamados', 'Abrir um chamado'],
      };
    }
    return {
      reply: `O ramal do ${cleanedSetor} é **${ramalNum}**.`,
      suggestions: ['Outro ramal', 'Consultar meus chamados', 'Abrir um chamado'],
    };
  } else {
    // Múltiplos ramais para o mesmo setor
    const ramaisFormatted = items.map((i) => `**${i.ramal}**`).join(' e ');
    if (isDirectSelection) {
      return {
        reply: `Os ramais do setor selecionado são ${ramaisFormatted}.`,
        suggestions: ['Outro ramal', 'Consultar meus chamados', 'Abrir um chamado'],
      };
    }
    return {
      reply: `Os ramais do ${cleanedSetor} são ${ramaisFormatted}.`,
      suggestions: ['Outro ramal', 'Consultar meus chamados', 'Abrir um chamado'],
    };
  }
}
