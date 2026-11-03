const fs = require('fs');

let code = fs.readFileSync('client/src/pages/tickets/NewTicketPage.tsx', 'utf8');

code = code.replace(
  'const currentCategory = categories.find((c) => c.slug === selectedCatSlug) || categories[0];',
  `const currentCategory = categories.find((c) => c.slug === selectedCatSlug) || categories[0];
  const isNoVnc = ['solicitar-login', 'relatorio', 'novo-programa', 'marketing', 'manutencao'].includes(selectedCatSlug);`
);

fs.writeFileSync('client/src/pages/tickets/NewTicketPage.tsx', code, 'utf8');
console.log('NewTicketPage.tsx fixed');
