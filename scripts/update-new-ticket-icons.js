const fs = require('fs');
const path = require('path');

const filePath = path.resolve(__dirname, '../client/src/pages/tickets/NewTicketPage.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Add Megaphone and Wrench to imports if not present
if (!content.includes('Megaphone')) {
  content = content.replace('  Code,', '  Code,\n  Megaphone,\n  Wrench,');
}

// Update getCatIcon
const targetIconCode = `  const getCatIcon = (slug: string) => {
    switch (slug) {
      case 'software':
        return <Monitor className="w-5 h-5" />;
      case 'hardware-rede':
        return <Wifi className="w-5 h-5" />;
      case 'solicitar-login':
        return <UserPlus className="w-5 h-5" />;
      case 'relatorio':
        return <FileSpreadsheet className="w-5 h-5" />;
      case 'novo-programa':
        return <Code className="w-5 h-5" />;
      default:
        return <HelpCircle className="w-5 h-5" />;
    }
  };`;

const newIconCode = `  const getCatIcon = (slug: string) => {
    switch (slug) {
      case 'software':
        return <Monitor className="w-5 h-5" />;
      case 'hardware-rede':
        return <Wifi className="w-5 h-5" />;
      case 'solicitar-login':
        return <UserPlus className="w-5 h-5" />;
      case 'relatorio':
        return <FileSpreadsheet className="w-5 h-5" />;
      case 'novo-programa':
        return <Code className="w-5 h-5" />;
      case 'marketing':
        return <Megaphone className="w-5 h-5" />;
      case 'manutencao':
        return <Wrench className="w-5 h-5" />;
      default:
        return <HelpCircle className="w-5 h-5" />;
    }
  };`;

content = content.replace(targetIconCode.replace(/\r\n/g, '\n'), newIconCode.replace(/\r\n/g, '\n'));
content = content.replace(targetIconCode.replace(/\n/g, '\r\n'), newIconCode.replace(/\n/g, '\r\n'));

// Update text description
content = content.replace(
  'Selecione a categoria e preencha os detalhes para a equipe de TI da Santa Casa',
  'Selecione a categoria e preencha os detalhes para a equipe de atendimento da Santa Casa'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('NewTicketPage.tsx icons atualizados com sucesso!');
