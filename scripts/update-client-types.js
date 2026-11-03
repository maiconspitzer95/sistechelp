const fs = require('fs');

let code = fs.readFileSync('client/src/types/index.ts', 'utf8');

code = code.replace(
  'setor_nome?: string;',
  'setor_nome?: string;\n  grupo_atendimento_id?: string;\n  grupo_atendimento_nome?: string;'
);

code = code.replace(
  'tecnico_nome?: string | null;',
  'tecnico_nome?: string | null;\n  grupo_atendimento_id?: string;\n  grupo_atendimento_nome?: string;\n  grupo_atendimento_slug?: string;'
);

const newTypes = `
export interface GroupMember {
  relacao_id: string;
  papel: 'atendente' | 'gestor';
  ativo: boolean;
  vinculado_em: string;
  usuario_id: string;
  nome: string;
  login: string;
  re: string;
  email: string | null;
  cargo?: string;
  pode_atender: boolean;
  perfil_codigo: string;
  perfil_nome: string;
  chamados_em_andamento?: number;
}

export interface Group {
  id: string;
  nome: string;
  slug: string;
  descricao?: string;
  ativo: boolean;
  created_at: string;
  setor_id?: string;
  setor_nome?: string;
  setor_sigla?: string;
  gestor_id?: string;
  gestor_nome?: string;
  gestor_login?: string;
  total_integrantes?: number;
  total_chamados?: number;
  chamados_abertos?: number;
  categorias?: Category[];
  integrantes?: GroupMember[];
  estatisticas?: {
    total: number;
    abertos: number;
    em_triagem: number;
    em_atendimento: number;
    aguardando_usuario: number;
    resolvidos: number;
    concluidos: number;
  };
}
`;

if (!code.includes('export interface Group {')) {
  code += newTypes;
}

fs.writeFileSync('client/src/types/index.ts', code, 'utf8');
console.log('client/src/types/index.ts updated successfully');
