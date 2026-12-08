import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Monitor, Megaphone, Wrench, Package, AppWindow, Cpu, FileSpreadsheet, UserPlus, Code, ArrowLeft, ArrowRight,
} from 'lucide-react';
import { NewTicketPage } from './NewTicketPage';

/**
 * Navegação de abertura de chamados por macrogrupo de atendimento:
 * Portal Principal → Macrogrupo → Formulário.
 *
 * Somente apresentação: cada card abre o formulário existente da categoria pelo slug (identificador interno),
 * sem alterar nomes no banco nem as regras de encaminhamento (grupo de atendimento da categoria).
 */
type IconType = React.ComponentType<{ className?: string }>;
export interface ServiceCard { key: string; title: string; desc: string; icon: IconType; color: string; to: string }

/** Categorias da T.I., na ordem de apresentação. `slug` é o identificador interno da categoria. */
export const TI_CATEGORIES: { slug: string; title: string; desc: string; icon: IconType; color: string }[] = [
  { slug: 'pedidos', title: 'Pedidos', desc: 'Solicitação de materiais e equipamentos de informática.', icon: Package, color: 'from-sky-600 to-blue-700' },
  { slug: 'software', title: 'Software', desc: 'SISHOS, PEP, travamentos ou erros em sistemas.', icon: AppWindow, color: 'from-blue-600 to-indigo-700' },
  { slug: 'hardware-rede', title: 'Hardware', desc: 'Computadores, impressoras e pontos de rede.', icon: Cpu, color: 'from-cyan-600 to-blue-600' },
  { slug: 'relatorio', title: 'Relatórios', desc: 'Exportação de dados, planilhas e relatórios.', icon: FileSpreadsheet, color: 'from-amber-600 to-orange-600' },
  { slug: 'solicitar-login', title: 'Logins', desc: 'Acessos para novos colaboradores ou setores.', icon: UserPlus, color: 'from-emerald-600 to-teal-700' },
  { slug: 'novo-programa', title: 'Novo Software', desc: 'Propostas de novos sistemas e automações.', icon: Code, color: 'from-purple-600 to-pink-700' },
];
export const TI_SLUGS = TI_CATEGORIES.map((c) => c.slug);

/** Macrogrupos de abertura de chamados (Minhas Reuniões é agenda, não categoria, e fica fora desta lista). */
export const SERVICE_GROUPS: ServiceCard[] = [
  { key: 'ti', title: 'T.I.', desc: 'Suporte a sistemas, equipamentos, acessos e solicitações de tecnologia.', icon: Monitor, color: 'from-blue-600 to-indigo-700', to: '/tickets/new/ti' },
  { key: 'marketing', title: 'Comunicação e Marketing', desc: 'Solicitação de materiais gráficos, divulgação e comunicação institucional.', icon: Megaphone, color: 'from-pink-500 to-rose-600', to: '/tickets/new?cat=marketing' },
  { key: 'manutencao', title: 'Manutenção', desc: 'Solicitações de reparos, instalações e manutenção predial.', icon: Wrench, color: 'from-amber-500 to-orange-600', to: '/tickets/new?cat=manutencao' },
];

/** Card grande e uniforme do portal (Liquid Glass). */
export const BigServiceCard: React.FC<{ title: string; desc?: React.ReactNode; icon: IconType; color: string; onClick: () => void; cta?: string; children?: React.ReactNode }> =
  ({ title, desc, icon: Icon, color, onClick, cta = 'Abrir chamado', children }) => (
    <button
      type="button"
      onClick={onClick}
      className="sic-glass sic-glass-interactive rounded-2xl p-6 cursor-pointer group flex flex-col text-left h-full min-h-[190px] focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-300/70"
    >
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition`}>
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="mt-4 font-bold text-slate-800 text-base group-hover:text-blue-700 transition">{title}</h3>
      {desc && <div className="text-xs text-slate-500 mt-1 leading-relaxed">{desc}</div>}
      {children}
      <div className="mt-auto pt-4 flex items-center justify-between text-xs font-semibold text-blue-600 group-hover:text-blue-800">
        <span>{cta}</span>
        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
      </div>
    </button>
  );

/** Classes do grid conforme a quantidade de cards visíveis (3 ou 4), sem espaços vazios. */
export const groupGridClass = (count: number) =>
  `grid grid-cols-1 sm:grid-cols-2 gap-4 ${count >= 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'}`;

/** Cards dos três macrogrupos. `from` informa a tela de origem para o botão de voltar do formulário. */
export const ServiceGroupCards: React.FC<{ from: string; extra?: React.ReactNode }> = ({ from, extra }) => {
  const navigate = useNavigate();
  return (
    <div className={groupGridClass(SERVICE_GROUPS.length + (extra ? 1 : 0))}>
      {SERVICE_GROUPS.map((g) => (
        <BigServiceCard key={g.key} title={g.title} desc={g.desc} icon={g.icon} color={g.color} onClick={() => navigate(g.to, { state: { from } })} />
      ))}
      {extra}
    </div>
  );
};

const BackButton: React.FC<{ to: string; label: string; state?: any }> = ({ to, label, state }) => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate(to, { state })}
      className="inline-flex items-center space-x-1.5 p-2 px-3 bg-white border border-slate-200 hover:bg-slate-50 hover:text-blue-700 rounded-xl transition text-slate-600 text-xs font-semibold shadow-2xs group cursor-pointer shrink-0"
      title={label}
    >
      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
      <span>{label}</span>
    </button>
  );
};
export { BackButton as ServiceBackButton };

/** /tickets/new sem categoria: escolha do macrogrupo (mesma tela para o menu "Novo Chamado" e demais atalhos). */
const NewTicketHub: React.FC = () => (
  <div className="max-w-5xl mx-auto space-y-6">
    <div className="flex items-center gap-3">
      <BackButton to="/collaborator" label="Portal Principal" />
      <div>
        <h1 className="text-xl font-bold text-slate-800">Abrir Novo Chamado</h1>
        <p className="text-xs text-slate-500">Selecione o setor responsável pelo atendimento.</p>
      </div>
    </div>
    <ServiceGroupCards from="/tickets/new" />
  </div>
);

/** /tickets/new/ti: categorias da Tecnologia da Informação. */
export const TiServicePage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <BackButton to="/collaborator" label="Voltar ao Portal Principal" />
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Monitor className="w-5 h-5 text-blue-600" />T.I. — Tecnologia da Informação</h1>
          <p className="text-xs text-slate-500">Selecione o tipo de atendimento para preencher o formulário.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {TI_CATEGORIES.map((c) => (
          <BigServiceCard key={c.slug} title={c.title} desc={c.desc} icon={c.icon} color={c.color}
            onClick={() => navigate(`/tickets/new?cat=${c.slug}`, { state: { from: '/tickets/new/ti' } })} />
        ))}
      </div>
    </div>
  );
};

/** Rota /tickets/new: sem categoria mostra os macrogrupos; com ?cat= abre o formulário existente. */
export const NewTicketRoute: React.FC = () => {
  const [params] = useSearchParams();
  const cat = params.get('cat');
  return cat ? <NewTicketPage key={cat} /> : <NewTicketHub />;
};
