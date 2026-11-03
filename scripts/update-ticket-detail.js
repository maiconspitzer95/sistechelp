const fs = require('fs');

let code = fs.readFileSync('client/src/pages/tickets/TicketDetailPage.tsx', 'utf8');

const groupBadge = `            {getStatusBadge(ticket.status)}
            <span
              className={\`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider \${
                ticket.grupo_atendimento_slug === 'marketing'
                  ? 'bg-pink-100 text-pink-800'
                  : ticket.grupo_atendimento_slug === 'manutencao'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-blue-100 text-blue-800'
              }\`}
            >
              {ticket.grupo_atendimento_nome || 'TI'}
            </span>
            <span className="text-xs text-slate-400">•</span>`;

code = code.replace(
  '            {getStatusBadge(ticket.status)}\n            <span className="text-xs text-slate-400">•</span>',
  groupBadge
);

fs.writeFileSync('client/src/pages/tickets/TicketDetailPage.tsx', code, 'utf8');
console.log('TicketDetailPage.tsx updated successfully');
