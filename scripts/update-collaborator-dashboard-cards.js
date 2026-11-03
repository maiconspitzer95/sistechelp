const fs = require('fs');
const path = require('path');

const filePath = path.resolve(__dirname, '../client/src/pages/collaborator/CollaboratorDashboard.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Replace lucide imports
content = content.replace(
  "  Code,\n  ArrowRight,",
  "  Code,\n  Megaphone,\n  Wrench,\n  ArrowRight,"
).replace(
  "  Code,\r\n  ArrowRight,",
  "  Code,\r\n  Megaphone,\r\n  Wrench,\r\n  ArrowRight,"
);

// Add the two cards to quickCards
const targetOldCards = `    {
      title: 'Novo Software',
      slug: 'novo-programa',
      desc: 'Propostas de novos softwares e automações',
      icon: Code,
      color: 'from-purple-600 to-pink-700',
      badge: 'Inovação',
    },
  ];`;

const newCardsBlock = `    {
      title: 'Novo Software',
      slug: 'novo-programa',
      desc: 'Propostas de novos softwares e automações',
      icon: Code,
      color: 'from-purple-600 to-pink-700',
      badge: 'Inovação',
    },
    {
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

if (content.includes("slug: 'marketing'")) {
  console.log("Cards já adicionados.");
} else {
  content = content.replace(targetOldCards.replace(/\r\n/g, '\n'), newCardsBlock.replace(/\r\n/g, '\n'));
  // also try CRLF if needed
  content = content.replace(targetOldCards.replace(/\n/g, '\r\n'), newCardsBlock.replace(/\n/g, '\r\n'));
}

// Update banner badge and text to reflect multi-department central
content = content.replace(
  '<span>Santa Casa de Pelotas • Atendimento de TI</span>',
  '<span>Santa Casa de Pelotas • Central de Chamados</span>'
);
content = content.replace(
  'Abra chamados para suporte a sistemas, impressoras, computadores ou solicite novos logins com facilidade.\n              Nossa equipe técnica e o assistente Chip estão à sua disposição!',
  'Abra chamados para suporte a TI, Comunicação e Marketing, Manutenção e solicitações gerais com facilidade.\n              Nossas equipes e o assistente Chip estão à sua disposição!'
);
content = content.replace(
  'Abra chamados para suporte a sistemas, impressoras, computadores ou solicite novos logins com facilidade.\r\n              Nossa equipe técnica e o assistente Chip estão à sua disposição!',
  'Abra chamados para suporte a TI, Comunicação e Marketing, Manutenção e solicitações gerais com facilidade.\r\n              Nossas equipes e o assistente Chip estão à sua disposição!'
);

// Update grid for balanced look: 7 cards
// grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7
// On 2xl: 7 cards in single row. On lg/xl: 4 + 3 cards nicely sized.
content = content.replace(
  'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7 gap-4',
  'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-7 gap-4'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('CollaboratorDashboard.tsx atualizado com sucesso!');
