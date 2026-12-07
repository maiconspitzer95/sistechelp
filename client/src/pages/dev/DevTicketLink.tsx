import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2 } from 'lucide-react';
import { apiRequest } from '../../services/api';

/** Faixa exibida no chamado original "Novo Software" quando ele foi integrado a um projeto de desenvolvimento. */
export const DevTicketLink: React.FC<{ ticketId: string }> = ({ ticketId }) => {
  const [project, setProject] = useState<{ protocolo: string; link: string } | null>(null);
  useEffect(() => {
    apiRequest<{ project: any }>(`/dev/tickets/${ticketId}/link`).then((r) => setProject(r.project)).catch(() => setProject(null));
  }, [ticketId]);
  if (!project) return null;
  return (
    <div className="p-3 bg-purple-50 border border-purple-200 text-purple-800 text-sm rounded-xl flex items-center gap-2">
      <Code2 className="w-4 h-4 shrink-0" />
      <span>Este chamado foi integrado ao módulo de Desenvolvimento como <b>{project.protocolo}</b>. O acompanhamento continua por lá.</span>
      <Link className="ml-auto font-bold underline" to={project.link}>Abrir projeto</Link>
    </div>
  );
};
