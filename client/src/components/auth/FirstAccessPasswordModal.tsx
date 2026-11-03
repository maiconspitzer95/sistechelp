import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { Lock, KeyRound, ShieldAlert, CheckCircle, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { ChipMascot } from '../common/ChipMascot';

export const FirstAccessPasswordModal: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Se o usuário não precisa trocar senha, não renderiza o modal
  if (!user?.trocar_senha) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!senhaAtual || !novaSenha || !confirmarSenha) {
      setError('Preencha todos os campos obrigatórios.');
      return;
    }

    if (novaSenha.length < 6) {
      setError('A nova senha deve possuir no mínimo 6 caracteres.');
      return;
    }

    if (novaSenha === '123456') {
      setError('A nova senha não pode ser igual à senha temporária inicial (123456). Crie uma senha segura.');
      return;
    }

    if (novaSenha !== confirmarSenha) {
      setError('A confirmação da nova senha não confere.');
      return;
    }

    try {
      setLoading(true);
      await api.changePassword({ senhaAtual, novaSenha });
      setSuccess(true);
      setTimeout(async () => {
        await refreshUser();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Falha ao atualizar senha. Verifique sua senha atual.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-scale-in">
        {/* Topo com gradiente hospitalar */}
        <div className="h-2 bg-gradient-to-r from-amber-500 via-blue-600 to-blue-800" />

        <div className="p-6 sm:p-8 space-y-5">
          {/* Header e Mascote */}
          <div className="flex items-center space-x-3.5">
            <div className="relative">
              <ChipMascot size="sm" className="w-12 h-12" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5 text-amber-600 font-bold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Primeiro Acesso Hospitalar</span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-800">
                Definição Obrigatória de Senha
              </h2>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed bg-amber-50 border border-amber-200 rounded-xl p-3">
            Olá, <strong className="text-slate-800">{user.nome}</strong>! Por diretriz de segurança da Santa Casa de Pelotas, sua conta foi cadastrada com uma credencial temporária provisória. Por favor, cadastre sua <strong>senha pessoal definitiva</strong> para liberar o acesso ao sistema.
          </p>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center space-x-2.5">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">Senha atualizada com sucesso!</p>
                <p className="text-[11px] text-emerald-700">Liberando seu Portal do Colaborador...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Senha Atual (Temporária) *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="password"
                    value={senhaAtual}
                    onChange={(e) => setSenhaAtual(e.target.value)}
                    placeholder="Digite a senha temporária recebida (ex: 123456)"
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nova Senha Pessoal *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
                    className="w-full pl-9 pr-10 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Confirmar Nova Senha *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-600 outline-none"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2 transition cursor-pointer"
                >
                  {loading ? (
                    <span>Salvando nova senha...</span>
                  ) : (
                    <span>Salvar Nova Senha e Continuar</span>
                  )}
                </button>
              </div>
            </form>
          )}

          <div className="text-[10px] text-slate-400 text-center pt-2">
            Santa Casa de Pelotas • Segurança e Privacidade da Informação
          </div>
        </div>
      </div>
    </div>
  );
};
