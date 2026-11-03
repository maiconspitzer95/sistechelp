const fs = require('fs');

let code = fs.readFileSync('client/src/pages/collaborator/CollaboratorDashboard.tsx', 'utf8');

// Add Megaphone and Wrench to lucide imports
code = code.replace(
  '  Code,\n  ArrowRight,',
  '  Code,\n  Megaphone,\n  Wrench,\n  ArrowRight,'
);

// Add the two cards to quickCards
const newCards = `    {
      title: 'Comunicação e Marketing',
      slug: 'marketing',
      desc: 'Solicitações de divulgação, materiais gráficos, campanhas e comunicação institucional.',
      icon: Megaphone,
      color: 'from-pink-500 to-rose-600',
      badge: 'MARKETING',
    },
    {
      title: 'Manutenção',
      slug: 'manutencao',
      desc: 'Solicitações de reparos, instalações e manutenção predial.',
      icon: Wrench,
      color: 'from-amber-500 to-orange-600',
      badge: 'MANUTENÇÃO',
    },
  ];`;

code = code.replace('    {\n      title: \'Novo Software\',\n      slug: \'novo-programa\',\n      desc: \'Propostas de novos softwares e automações\',\n      icon: Code,\n      color: \'from-purple-600 to-pink-700\',\n      badge: \'Inovação\',\n    },\n  ];',
`    {
      title: 'Novo Software',
      slug: 'novo-programa',
      desc: 'Propostas de novos softwares e automações',
      icon: Code,
      color: 'from-purple-600 to-pink-700',
      badge: 'Inovação',
    },
${newCards}`);

// Update grid class
code = code.replace(
  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4',
  'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7 gap-4'
);

fs.writeFileSync('client/src/pages/collaborator/CollaboratorDashboard.tsx', code, 'utf8');
console.log('CollaboratorDashboard.tsx updated successfully');
