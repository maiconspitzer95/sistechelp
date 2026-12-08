import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const STATUS_LABELS: Record<string, string> = {
  aberto: 'Aberto',
  em_triagem: 'Em Triagem',
  em_atendimento: 'Em Atendimento',
  aguardando_usuario: 'Aguardando Usuário',
  aguardando_terceiro: 'Aguardando Terceiro',
  resolvido: 'Resolvido',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

const PRIORITY_LABELS: Record<string, string> = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
};

function resolveLogoPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'client/src/assets/login/logo-santa-casa.png'),
    path.resolve(__dirname, '../../../../client/src/assets/login/logo-santa-casa.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function fmtDateTime(value: any): string {
  if (!value) return '—';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function fmtDate(value: any): string {
  if (!value) return '____/____/________';
  const d = new Date(value);
  if (isNaN(d.getTime())) return '____/____/________';
  return d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

export function generateServiceOrderPdf(ticket: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'portrait',
      margin: 40,
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const blue = '#17365d';
    const accent = '#1d4ed8';
    const dark = '#1e293b';
    const muted = '#475569';
    const border = '#cbd5e1';
    const lightBg = '#f8fafc';
    const pageWidth = doc.page.width - 80;
    const left = 40;
    const bottomLimit = doc.page.height - 65;

    const ensureSpace = (neededHeight: number) => {
      if (doc.y + neededHeight > bottomLimit) {
        doc.addPage();
      }
    };

    // === CABEÇALHO ===
    const headerTop = doc.y;
    const logoPath = resolveLogoPath();
    if (logoPath) {
      try {
        doc.image(logoPath, left, headerTop, { fit: [64, 52] });
      } catch {
        // Ignora erro de imagem se arquivo estiver inacessível
      }
    }

    const groupName = String(ticket.grupo_atendimento_nome || ticket.categoria_nome || 'ATENDIMENTO').toUpperCase();
    const textStart = logoPath ? left + 76 : left;
    doc.fillColor(blue).font('Helvetica-Bold').fontSize(15).text('ORDEM DE SERVIÇO', textStart, headerTop + 2);
    doc.fillColor(dark).font('Helvetica-Bold').fontSize(10).text('SIC — Sistema Integrado de Chamados', textStart, headerTop + 21);
    doc.fillColor(muted).font('Helvetica').fontSize(9).text(`Santa Casa de Misericórdia de Pelotas • Grupo: ${groupName}`, textStart, headerTop + 35);

    // Caixa do Protocolo à direita
    const protoW = 148;
    const protoX = left + pageWidth - protoW;
    doc.roundedRect(protoX, headerTop, protoW, 48, 4).fillAndStroke(lightBg, blue);
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(7.5).text('PROTOCOLO', protoX + 8, headerTop + 7, { width: protoW - 16, align: 'center' });
    doc.fillColor(accent).font('Helvetica-Bold').fontSize(11).text(String(ticket.protocolo || '—'), protoX + 8, headerTop + 20, { width: protoW - 16, align: 'center' });

    doc.y = headerTop + 58;
    doc.moveTo(left, doc.y).lineTo(left + pageWidth, doc.y).lineWidth(1.5).strokeColor(blue).stroke();
    doc.y += 10;

    // === IDENTIFICAÇÃO DA OS ===
    const sectionHeader = (title: string) => {
      ensureSpace(36);
      const y = doc.y;
      doc.rect(left, y, pageWidth, 20).fill(blue);
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9.5).text(title, left + 8, y + 5);
      doc.y = y + 26;
    };

    const statusLabel = STATUS_LABELS[ticket.status] || ticket.status || '—';
    const priorityLabel = PRIORITY_LABELS[ticket.prioridade] || ticket.prioridade || '—';
    const techLabel = ticket.tecnico_nome || 'Não atribuído';
    const isMaint = ticket.categoria_slug === 'manutencao';
    const areaLabel = ticket.area_manutencao && String(ticket.area_manutencao).trim()
      ? String(ticket.area_manutencao).trim()
      : 'Não informado';

    sectionHeader('IDENTIFICAÇÃO DA OS');

    const drawPairRow = (lLabel: string, lVal: string, rLabel: string, rVal: string) => {
      const colW = pageWidth / 2 - 6;
      const hL = doc.heightOfString(lVal, { width: colW - 8 });
      const hR = doc.heightOfString(rVal, { width: colW - 8 });
      const rowH = Math.max(hL, hR, 12) + 18;
      ensureSpace(rowH + 4);
      const y = doc.y;

      doc.fillColor(muted).font('Helvetica-Bold').fontSize(7.5).text(lLabel.toUpperCase(), left, y);
      doc.fillColor(dark).font('Helvetica').fontSize(9.5).text(lVal, left, y + 10, { width: colW - 8 });

      const rightX = left + colW + 12;
      doc.fillColor(muted).font('Helvetica-Bold').fontSize(7.5).text(rLabel.toUpperCase(), rightX, y);
      doc.fillColor(dark).font('Helvetica').fontSize(9.5).text(rVal, rightX, y + 10, { width: colW - 8 });

      doc.y = y + rowH;
      doc.moveTo(left, doc.y - 3).lineTo(left + pageWidth, doc.y - 3).lineWidth(0.5).strokeColor(border).stroke();
    };

    drawPairRow('Data e Horário de Abertura', fmtDateTime(ticket.created_at), 'Situação Atual', statusLabel);
    drawPairRow('Solicitante', String(ticket.solicitante_nome || '—'), 'Setor / Unidade Solicitante', String(ticket.setor_solicitante_nome || '—'));
    drawPairRow('Categoria', String(ticket.categoria_nome || '—'), 'Prioridade', priorityLabel);
    if (isMaint) {
      drawPairRow('Área de Manutenção', areaLabel, 'Profissional Responsável', techLabel);
    } else if (ticket.vnc_ou_ip) {
      drawPairRow('VNC / IP / Equipamento', String(ticket.vnc_ou_ip), 'Profissional Responsável', techLabel);
    } else {
      drawPairRow('Grupo de Atendimento', String(ticket.grupo_atendimento_nome || '—'), 'Profissional Responsável', techLabel);
    }
    doc.y += 6;

    // === DADOS DA SOLICITAÇÃO ===
    sectionHeader('DADOS DA SOLICITAÇÃO');

    ensureSpace(34);
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('TÍTULO DO CHAMADO', left, doc.y);
    doc.y += 11;
    doc.fillColor(dark).font('Helvetica-Bold').fontSize(10.5).text(String(ticket.titulo || '—'), left, doc.y, { width: pageWidth });
    doc.y += 8;

    ensureSpace(30);
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('DESCRIÇÃO COMPLETA DA SOLICITAÇÃO', left, doc.y);
    doc.y += 12;
    doc.fillColor(dark).font('Helvetica').fontSize(9.5).text(String(ticket.descricao || '—'), left, doc.y, {
      width: pageWidth,
      lineGap: 2.5,
    });
    doc.y += 14;

    // === DADOS DA EXECUÇÃO ===
    sectionHeader('DADOS DA EXECUÇÃO');

    const isDone = ['concluido', 'resolvido'].includes(ticket.status);
    const hasSolution = Boolean(ticket.solucao && String(ticket.solucao).trim());

    ensureSpace(75);
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('SERVIÇO EXECUTADO', left, doc.y);
    doc.y += 12;
    if (hasSolution) {
      doc.fillColor(dark).font('Helvetica').fontSize(9.5).text(String(ticket.solucao).trim(), left, doc.y, {
        width: pageWidth,
        lineGap: 2.5,
      });
      doc.y += 10;
    } else {
      for (let i = 0; i < 3; i++) {
        const lineY = doc.y + 14;
        doc.moveTo(left, lineY).lineTo(left + pageWidth, lineY).lineWidth(0.6).strokeColor(border).stroke();
        doc.y = lineY + 4;
      }
      doc.y += 6;
    }

    ensureSpace(58);
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('MATERIAIS / RECURSOS UTILIZADOS', left, doc.y);
    doc.y += 12;
    for (let i = 0; i < 2; i++) {
      const lineY = doc.y + 14;
      doc.moveTo(left, lineY).lineTo(left + pageWidth, lineY).lineWidth(0.6).strokeColor(border).stroke();
      doc.y = lineY + 4;
    }
    doc.y += 8;

    ensureSpace(34);
    const execDate = isDone ? fmtDate(ticket.data_conclusao || ticket.data_resolucao) : '____/____/________';
    const endHour = isDone && (ticket.data_conclusao || ticket.data_resolucao)
      ? new Date(ticket.data_conclusao || ticket.data_resolucao).toLocaleTimeString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '____:____';
    const execY = doc.y;
    const thirdW = pageWidth / 3;
    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('DATA DE EXECUÇÃO', left, execY);
    doc.fillColor(dark).font('Helvetica').fontSize(10).text(execDate, left, execY + 12);

    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('HORÁRIO INICIAL', left + thirdW, execY);
    doc.fillColor(dark).font('Helvetica').fontSize(10).text('____:____', left + thirdW, execY + 12);

    doc.fillColor(muted).font('Helvetica-Bold').fontSize(8).text('HORÁRIO FINAL', left + thirdW * 2, execY);
    doc.fillColor(dark).font('Helvetica').fontSize(10).text(endHour, left + thirdW * 2, execY + 12);
    doc.y = execY + 34;

    // === ASSINATURAS ===
    ensureSpace(74);
    doc.y += 14;
    const sigY = doc.y + 24;
    const sigW = (pageWidth - 40) / 2;

    doc.moveTo(left, sigY).lineTo(left + sigW, sigY).lineWidth(0.8).strokeColor(dark).stroke();
    doc.fillColor(muted).font('Helvetica').fontSize(8.5).text('Assinatura do responsável pela execução', left, sigY + 6, {
      width: sigW,
      align: 'center',
    });

    const rightSigX = left + sigW + 40;
    doc.moveTo(rightSigX, sigY).lineTo(rightSigX + sigW, sigY).lineWidth(0.8).strokeColor(dark).stroke();
    doc.fillColor(muted).font('Helvetica').fontSize(8.5).text('Assinatura do responsável pelo setor solicitante', rightSigX, sigY + 6, {
      width: sigW,
      align: 'center',
    });

    // === RODAPÉ EM TODAS AS PÁGINAS ===
    const issuedAt = fmtDateTime(new Date());
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 42;
      doc.moveTo(left, footerY - 6).lineTo(left + pageWidth, footerY - 6).lineWidth(0.5).strokeColor(border).stroke();
      doc.fillColor(muted).font('Helvetica').fontSize(7.5).text(
        `Emitido em ${issuedAt}  •  SIC — Santa Casa de Pelotas  •  Documento de uso interno`,
        left,
        footerY,
        { width: pageWidth - 70, align: 'left' }
      );
      doc.text(
        `Página ${i + 1} de ${range.count}`,
        left + pageWidth - 70,
        footerY,
        { width: 70, align: 'right' }
      );
    }

    doc.end();
  });
}

export const generateMaintenanceOrderPdf = generateServiceOrderPdf;
