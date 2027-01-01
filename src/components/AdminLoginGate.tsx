import {FormEvent, useState} from 'react';
import {
  ChevronLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {ADMIN_TOTAL_PERMISSIONS, StaffMember} from '../data/lots';
import {isSupabaseEnabled, signInStaffWithSupabase} from '../lib/supabaseClient';
import {hashPassword} from '../utils/authCrypto';

interface AdminLoginGateProps {
  directorAccount: StaffMember | null;
  operators: StaffMember[];
  onSetupDirector: (director: StaffMember) => void;
  onAuthenticated: (staff: StaffMember, fromSupabase?: boolean) => void;
  onBack: () => void;
}

export default function AdminLoginGate({
  directorAccount,
  operators,
  onSetupDirector,
  onAuthenticated,
  onBack,
}: AdminLoginGateProps) {
  const supabaseReady = isSupabaseEnabled();
  const hasLocalDirector = Boolean(directorAccount);
  const [authMode, setAuthMode] = useState<'login' | 'setup'>(() =>
    hasLocalDirector || supabaseReady ? 'login' : 'setup',
  );
  const isFirstSetup = authMode === 'setup';

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Informe seu nome completo.');
      return;
    }
    const cleanUser = username.trim().toLowerCase().replace(/\s+/g, '');
    if (cleanUser.length < 3) {
      setError('Crie um usuário com pelo menos 3 caracteres.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem.');
      return;
    }

    setBusy(true);
    try {
      const passwordHash = await hashPassword(password);
      const director: StaffMember = {
        id: 'diretor_geral',
        name: name.trim(),
        username: cleanUser,
        email: email.trim().toLowerCase(),
        roleLabel: 'Diretor Geral',
        passwordHash,
        isTotalAdmin: true,
        active: true,
        createdAt: new Date().toISOString(),
        permissions: ADMIN_TOTAL_PERMISSIONS,
      };
      onSetupDirector(director);
      onAuthenticated(director, false);
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const idInput = username.trim().toLowerCase();
    if (!idInput || !password) {
      setError('Digite seu e-mail (ou usuário) e senha.');
      return;
    }

    setBusy(true);
    try {
      let supabaseError: string | undefined;
      if (supabaseReady && idInput.includes('@')) {
        const res = await signInStaffWithSupabase(idInput, password);
        if (res.ok && res.staff) {
          onAuthenticated(res.staff, true);
          return;
        }
        supabaseError = res.error;
      }

      const hash = await hashPassword(password);
      const allAccounts: StaffMember[] = [
        ...(directorAccount ? [directorAccount] : []),
        ...operators,
      ];
      const match = allAccounts.find(
        (acc) =>
          acc.username.toLowerCase() === idInput ||
          acc.email.toLowerCase() === idInput,
      );

      if (match && match.passwordHash === hash) {
        if (!match.active) {
          setError('Este acesso de operador está bloqueado pelo Diretor Geral.');
          return;
        }
        onAuthenticated(match, false);
        return;
      }

      setError(
        supabaseError ??
          'Usuário ou senha inválidos. Verifique suas credenciais.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#06152e] via-[#0b2a5b] to-[#041024] text-white flex flex-col">
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-bold text-white/90 hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
          Voltar ao site público
        </button>
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#ffd54f]">
          <Lock className="w-4 h-4" />
          Acesso Restrito
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md rounded-3xl bg-white text-[#17202e] shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#0b3b8c] to-[#006633] px-6 py-6 text-white space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              {isFirstSetup ? (
                <KeyRound className="w-6 h-6 text-[#ffd54f]" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-[#ffd54f]" />
              )}
            </div>
            <h1 className="text-xl font-extrabold leading-tight">
              {isFirstSetup
                ? 'Configurar Diretor Geral'
                : 'Central de Controle · Gestão'}
            </h1>
            <p className="text-xs text-white/85 leading-relaxed">
              {isFirstSetup
                ? 'Defina seu login e senha local de Diretor Geral para acessar a prévia da Central de Controle.'
                : supabaseReady
                  ? 'Entre com o e-mail e senha do Diretor Geral / Operador cadastrado no Supabase.'
                  : 'Área exclusiva para Diretor Geral e Operadores autorizados. Clientes devem entrar pela aba Conta no site.'}
            </p>
          </div>

          {!hasLocalDirector && supabaseReady && (
            <div className="px-6 pt-4">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f3f5f7] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setAuthMode('login');
                  }}
                  className={`h-9 rounded-lg cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-white text-[#0b3b8c] shadow-sm'
                      : 'text-[#5a6577]'
                  }`}
                >
                  Entrar (Supabase)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setAuthMode('setup');
                  }}
                  className={`h-9 rounded-lg cursor-pointer ${
                    authMode === 'setup'
                      ? 'bg-white text-[#0b3b8c] shadow-sm'
                      : 'text-[#5a6577]'
                  }`}
                >
                  Acesso local (prévia)
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={isFirstSetup ? handleSetup : handleLogin}
            className="p-6 space-y-3.5"
          >
            {isFirstSetup ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#394558] mb-1">
                    Nome completo
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Oziel"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#394558] mb-1">
                      Usuário de login
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ex.: diretor"
                      autoComplete="username"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#394558] mb-1">
                      E-mail
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="voce@empresa.com"
                      autoComplete="email"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#394558] mb-1">
                    Senha de acesso (mín. 6 caracteres)
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Crie uma senha forte"
                      autoComplete="new-password"
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5a6577] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#394558] mb-1">
                    Confirmar senha
                  </label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a senha"
                    autoComplete="new-password"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#394558] mb-1">
                    {supabaseReady
                      ? 'E-mail (Supabase) ou usuário local'
                      : 'Usuário ou e-mail do operador'}
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={
                      supabaseReady
                        ? 'voce@gmail.com ou diretor'
                        : 'Ex.: diretor ou operador1'
                    }
                    autoComplete="username"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#394558] mb-1">
                    Senha
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite sua senha"
                      autoComplete="current-password"
                      className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-[#d3dce9] text-sm focus:border-[#0b3b8c] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5a6577] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {error && (
              <p className="text-xs font-bold text-[#b42318] bg-[#fef3f2] border border-[#fecdca] rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-12 rounded-xl bg-[#008744] hover:bg-[#006633] disabled:opacity-60 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              <UserCheck className="w-4 h-4" />
              {busy
                ? 'Validando...'
                : isFirstSetup
                  ? 'Salvar e entrar na Central de Controle'
                  : 'Entrar na Central de Controle'}
            </button>

            <p className="text-[11px] text-[#5a6577] text-center leading-relaxed pt-1">
              {supabaseReady
                ? 'Use seu e-mail cadastrado em Authentication e vinculado na tabela staff_members. Apenas o Diretor Geral cria novos operadores.'
                : 'As senhas são armazenadas apenas com hash criptográfico (SHA-256). Operadores são criados e liberados somente pelo '}
              {!supabaseReady && <strong>Diretor Geral</strong>}
              {!supabaseReady && '.'}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
