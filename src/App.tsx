import { useEffect, useState } from 'react';
import { LogOut, UserCheck } from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { AuthModal } from './components/AuthModal';
import { IvedLogo } from './components/IvedLogo';
import { ProfessorPortal } from './components/ProfessorPortal';
import { PublicCatalog } from './components/PublicCatalog';
import { StudentPortal } from './components/StudentPortal';
import type { AuthUser } from './types';
import { apiFetch, setAuthToken } from './utils/api';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [viewMode, setViewMode] = useState<'public' | 'portal'>('public');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [initialVerifyHash, setInitialVerifyHash] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('verify');
    if (v) {
      setInitialVerifyHash(v);
    }

    apiFetch<{ needsInitialSetup: boolean }>('/api/auth/status')
      .then((res) => setNeedsInitialSetup(res.needsInitialSetup))
      .catch(() => {});
  }, []);

  const handleAuthenticated = (authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
    setViewMode('portal');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setViewMode('public');
  };

  const scrollToPublicSection = (sectionId: string) => {
    const scroll = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (viewMode !== 'public') {
      setViewMode('public');
      setTimeout(scroll, 80);
    } else {
      scroll();
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-[#1F2937]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-[#E7E2DA] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-2.5">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => {
              setViewMode('public');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            title="Início — IVED"
            aria-label="Início — Página inicial IVED"
            className="inline-flex items-center whitespace-nowrap shrink-0 transition-opacity hover:opacity-85"
          >
            <IvedLogo size="sm" />
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden items-center gap-6 text-xs font-semibold text-[#4B5563] md:flex">
            <a
              href="#institucional"
              onClick={(e) => {
                e.preventDefault();
                scrollToPublicSection('institucional');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] hover:underline"
            >
              Institucional
            </a>
            <a
              href="#catalogo"
              onClick={(e) => {
                e.preventDefault();
                scrollToPublicSection('catalogo');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] hover:underline"
            >
              Catálogo
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                scrollToPublicSection('faq');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] hover:underline"
            >
              Perguntas Frequentes
            </a>
            <a
              href="#validar"
              onClick={(e) => {
                e.preventDefault();
                scrollToPublicSection('validar');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] hover:underline"
            >
              Validar Documento
            </a>
            <a
              href="#fale-conosco"
              onClick={(e) => {
                e.preventDefault();
                scrollToPublicSection('fale-conosco');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] hover:underline"
            >
              Fale Conosco
            </a>
            {user && (
              <button
                type="button"
                onClick={() => setViewMode('portal')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] ${
                  viewMode === 'portal' ? 'text-[#5E1914] underline' : ''
                }`}
              >
                {user.role === 'admin'
                  ? 'Secretaria Admin'
                  : user.role === 'professor'
                    ? 'Painel Docente'
                    : 'Meu AVA'}
              </button>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D6CFC4] bg-white px-4 py-2 text-xs font-semibold text-[#1F2937] whitespace-nowrap shrink-0 transition-colors hover:border-[#5E1914] hover:text-[#5E1914]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sair</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5E1914] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#45110D]"
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>Portal Acadêmico</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Narrow-Screen Browser Navigation */}
        <nav className="flex items-center gap-5 overflow-x-auto border-t border-[#EFEBE4] px-6 py-2 text-xs font-semibold text-[#4B5563] md:hidden">
          <a
            href="#institucional"
            onClick={(e) => {
              e.preventDefault();
              scrollToPublicSection('institucional');
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914]"
          >
            Institucional
          </a>
          <a
            href="#catalogo"
            onClick={(e) => {
              e.preventDefault();
              scrollToPublicSection('catalogo');
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914]"
          >
            Catálogo
          </a>
          <a
            href="#faq"
            onClick={(e) => {
              e.preventDefault();
              scrollToPublicSection('faq');
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914]"
          >
            Perguntas Frequentes
          </a>
          <a
            href="#validar"
            onClick={(e) => {
              e.preventDefault();
              scrollToPublicSection('validar');
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914]"
          >
            Validar Documento
          </a>
          <a
            href="#fale-conosco"
            onClick={(e) => {
              e.preventDefault();
              scrollToPublicSection('fale-conosco');
            }}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914]"
          >
            Fale Conosco
          </a>
          {user && (
            <button
              type="button"
              onClick={() => setViewMode('portal')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#5E1914] ${
                viewMode === 'portal' ? 'text-[#5E1914] underline' : ''
              }`}
            >
              {user.role === 'admin'
                ? 'Secretaria Admin'
                : user.role === 'professor'
                  ? 'Painel Docente'
                  : 'Meu AVA'}
            </button>
          )}
        </nav>
      </header>

      {/* Main Viewport */}
      {viewMode === 'portal' && user ? (
        user.role === 'admin' ? (
          <AdminPortal
            user={user}
            onSetupReopened={() => {
              setAuthToken(null);
              setUser(null);
              setViewMode('public');
              setNeedsInitialSetup(true);
              setAuthModalOpen(true);
            }}
          />
        ) : user.role === 'professor' ? (
          <ProfessorPortal user={user} />
        ) : (
          <StudentPortal user={user} />
        )
      ) : (
        <PublicCatalog
          initialVerifyHash={initialVerifyHash}
          onOpenAuth={() => {
            if (user) {
              setViewMode('portal');
            } else {
              setAuthModalOpen(true);
            }
          }}
          onEnrolledAndAuthenticated={handleAuthenticated}
        />
      )}

      <AuthModal
        open={authModalOpen}
        needsInitialSetup={needsInitialSetup}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        onSetupCompleted={() => setNeedsInitialSetup(false)}
      />
    </div>
  );
}
