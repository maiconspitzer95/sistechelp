import { User } from '../types';

/**
 * Determina se o usuário possui atribuições de equipe técnica, atendimento ou gerenciamento,
 * considerando o perfil, flag pode_atender e as permissões efetivas.
 *
 * Colaboradores comuns (que apenas abrem e acompanham seus chamados) retornam false,
 * fazendo com que o menu lateral seja completamente ocultado para uma experiência simplificada.
 */
export function hasStaffOrManagementAccess(user: User | null | undefined): boolean {
  if (!user) return false;

  // 1. Administrador Master sempre possui acesso total
  if (user.perfil_codigo === 'master') return true;

  // 2. Usuário com atribuição explícita para atender chamados
  if (Boolean(user.pode_atender)) return true;

  // 3. Perfis técnicos ou gestores
  if (['tecnico', 'desenvolvedor', 'gestor'].includes(user.perfil_codigo)) return true;

  // 4. Verificação de permissões efetivas além de colaborador comum
  const permissoes = Array.isArray(user.permissoes) ? user.permissoes : [];
  if (permissoes.includes('*')) return true;

  const staffOrManagementPermissions = [
    'tickets:view',
    'tickets:handle',
    'tickets:assign',
    'dashboard:view',
    'reports:view',
    'chat:internal_notes',
    'users:manage',
    'sectors:manage',
    'groups:manage',
    'forms:manage',
    'extensions:manage',
    'audit:view',
    'settings:manage',
  ];

  return permissoes.some((p) => staffOrManagementPermissions.includes(p));
}
