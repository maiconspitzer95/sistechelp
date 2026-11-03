const fs = require('fs');

let code = fs.readFileSync('client/src/pages/tickets/NewTicketPage.tsx', 'utf8');

// 1. Add Megaphone and Wrench to imports
code = code.replace(
  '  Code,\n  ArrowLeft,',
  '  Code,\n  Megaphone,\n  Wrench,\n  ArrowLeft,'
);

// 2. Update isNoVnc
code = code.replace(
  "const isNoVnc = ['solicitar-login', 'relatorio', 'novo-programa'].includes(selectedCatSlug);",
  "const isNoVnc = ['solicitar-login', 'relatorio', 'novo-programa', 'marketing', 'manutencao'].includes(selectedCatSlug);"
);

// 3. Update getCatIcon
const iconCases = `      case 'marketing':
        return <Megaphone className="w-5 h-5" />;
      case 'manutencao':
        return <Wrench className="w-5 h-5" />;`;

code = code.replace(
  "      case 'novo-programa':\n        return <Code className=\"w-5 h-5\" />;",
  `      case 'novo-programa':\n        return <Code className="w-5 h-5" />;\n${iconCases}`
);

// 4. Update Category buttons grid
code = code.replace(
  '<div className="grid grid-cols-2 sm:grid-cols-5 gap-3">',
  '<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">'
);

// 5. Update VNC input condition
code = code.replace(
  "{/* VNC não aparece em Solicitar Login */}\n            {selectedCatSlug !== 'solicitar-login' && (",
  "{/* VNC não aparece em Solicitar Login, Relatório, Novo Software, Marketing ou Manutenção */}\n            {!isNoVnc && ("
);

// 6. Update grid cols for common fields when VNC is hidden
code = code.replace(
  "selectedCatSlug === 'solicitar-login' ? 'sm:grid-cols-2' : 'sm:grid-cols-3'",
  "isNoVnc ? 'sm:grid-cols-2' : 'sm:grid-cols-3'"
);

// 7. Update Placeholders for Title and Description
code = code.replace(
  'placeholder="Ex: Impressora de etiquetas não responde no Bloco Cirúrgico"',
  `placeholder={
                  selectedCatSlug === 'marketing'
                    ? 'Ex: Solicitação de arte para campanha de vacinação'
                    : selectedCatSlug === 'manutencao'
                    ? 'Ex: Ar-condicionado não está funcionando'
                    : 'Ex: Impressora de etiquetas não responde no Bloco Cirúrgico'
                }`
);

code = code.replace(
  'placeholder="Descreva detalhadamente o que está ocorrendo, horário de início e pessoas afetadas..."',
  `placeholder={
                  selectedCatSlug === 'marketing'
                    ? 'Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.'
                    : selectedCatSlug === 'manutencao'
                    ? 'Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.'
                    : 'Descreva detalhadamente o que está ocorrendo, horário de início e pessoas afetadas...'
                }`
);

code = code.replace(
  '<label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">\n                Descrição Detalhada do Problema *\n              </label>',
  `<label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {selectedCatSlug === 'marketing' || selectedCatSlug === 'manutencao' ? 'Descrição do Chamado *' : 'Descrição Detalhada do Problema *'}
              </label>`
);

fs.writeFileSync('client/src/pages/tickets/NewTicketPage.tsx', code, 'utf8');
console.log('NewTicketPage.tsx updated successfully');
