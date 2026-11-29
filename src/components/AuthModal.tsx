import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import type { AuthUser } from '../types';
import { apiFetch, setAuthToken } from '../utils/api';
import { IvedLogo } from './IvedLogo';

interface AuthModalProps {
  open: boolean;
  needsInitialSetup: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
  onSetupCompleted: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  needsInitialSetup,
  onClose,
  onAuthenticated,
  onSetupCompleted
}) => {
  const [email, setEmail] = useState('secretaria@ived.edu.br');
  const [password, setPassword] = useState('');
  const [applyToDemoProfiles, setApplyToDemoProfiles] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setPassword('');
      setError(null);
      if (needsInitialSetup) {
        setEmail('secretaria@ived.edu.br');
      }
    }
  }, [open, needsInitialSetup]);

  if (!open) return null;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/setup', {
        method: 'POST',
        body: JSON.stringify({
          adminEmail: email,
          password,
          applyToDemoProfiles
        })
      });
      setAuthToken(res.token);
      onSetupCompleted();
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'Não foi possível concluir a configuração inicial.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err: any) {
      setError(err.message || 'Falha na autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl border border-[#E7E2DA] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E7E2DA] px-6 py-4">
          <div className="flex items-center gap-3">
            <IvedLogo size="sm" framed />
            <div>
              <p className="text-xs font-medium tracking-wider text-[#5E1914] uppercase">Portal Acadêmico</p>
              <h2 className="font-display text-2xl font-semibold text-[#1F2937]">
                {needsInitialSetup ? 'Configuração Inicial de Acesso' : 'Acesso ao Sistema IVED'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#6B7280] transition-colors hover:bg-[#F9F8F6] hover:text-[#1F2937]"
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={needsInitialSetup ? handleSetup : handleLogin} className="space-y-4 p-6">
          {needsInitialSetup ? (
            <div className="rounded-lg border border-[#C5A059]/40 bg-[#F9F8F6] p-3.5 text-sm text-[#1F2937]">
              <div className="mb-1 flex items-center gap-2 font-semibold text-[#5E1914]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Primeiro Acesso da Secretaria</span>
              </div>
              <p className="text-xs leading-relaxed text-[#4B5563]">
                Defina a senha institucional para ativar o painel administrativo e os perfis de demonstração (Secretaria, Professores e Aluno).
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-[#E7E2DA] bg-[#F9F8F6] p-3 text-xs text-[#4B5563]">
              <p className="mb-1.5 font-semibold text-[#1F2937]">Selecione um perfil para preencher o e-mail:</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Secretaria / Admin', mail: 'secretaria@ived.edu.br' },
                  { label: 'Pr. Elias Castro (Teologia)', mail: 'prof.teologia@ived.edu.br' },
                  { label: 'Profa. Clarice (Direito)', mail: 'prof.direito@ived.edu.br' },
                  { label: 'Aluno Exemplo', mail: 'aluno@ived.edu.br' }
                ].map((item) => (
                  <button
                    key={item.mail}
                    type="button"
                    onClick={() => setEmail(item.mail)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      email === item.mail
                        ? 'border-[#5E1914] bg-[#5E1914] text-white'
                        : 'border-[#D6CFC4] bg-white text-[#1F2937] hover:border-[#5E1914]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151]">E-mail Institucional ou do Aluno</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@ived.edu.br"
              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
              {needsInitialSetup ? 'Definir Senha de Acesso (mín. 6 caracteres)' : 'Senha'}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#D6CFC4] bg-white px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#5E1914] focus:outline-none"
            />
          </div>

          {needsInitialSetup && (
            <label className="flex items-start gap-2.5 text-xs text-[#4B5563]">
              <input
                type="checkbox"
                checked={applyToDemoProfiles}
                onChange={(e) => setApplyToDemoProfiles(e.target.checked)}
                className="mt-0.5 rounded border-[#D6CFC4] text-[#5E1914] focus:ring-[#5E1914]"
              />
              <span>
                Aplicar também esta senha aos perfis de avaliação (Pr. Elias Castro, Profa. Clarice e Aluno Lucas) para testar todos os painéis.
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#45110D] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? 'Autenticando...' : needsInitialSetup ? 'Ativar Acesso e Entrar' : 'Entrar no Portal'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
