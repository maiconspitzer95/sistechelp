import { useEffect, useState } from 'react';
import { apiRequest } from '../../services/api';

/** Permissões do módulo de Desenvolvimento do usuário logado (usado no menu e no layout). */
let cache: { user: string; at: number; perms: Record<string, boolean> } | null = null;
export function useDevAccess(userId?: string) {
  const fresh = cache && cache.user === userId && Date.now() - cache.at < 60000 ? cache.perms : null;
  const [perms, setPerms] = useState<Record<string, boolean>>(fresh || {});
  useEffect(() => {
    if (!userId) { setPerms({}); return; }
    if (fresh) return;
    apiRequest<{ installed: boolean; permissions: Record<string, boolean> }>('/dev/permissions')
      .then((r) => { const p = r.installed ? r.permissions : {}; cache = { user: userId, at: Date.now(), perms: p }; setPerms(p); })
      .catch(() => setPerms({}));
  }, [userId]);
  return perms;
}

/** Modo visualização: acompanha os projetos sem permissões de ação (ex.: Técnico de Suporte da T.I.). */
export function isConsultaOnly(p?: Record<string, boolean> | null) {
  if (!p || !p.visualizar) return false;
  return !['ver_equipe', 'atribuir', 'aprovar', 'assumir', 'priorizar', 'cadastrar', 'gerenciar', 'participar'].some((k) => p[k]);
}
