import React, { useState } from 'react';
import { getTranslations } from '../data/translations';
import LanguageDropdown from './LanguageDropdown';

export default function AuthScreen({ onLogin, onRegister, lang, onChangeLang }) {
  const [tab, setTab] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState('admin');
  const [regPassword, setRegPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const t = getTranslations(lang);

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onLogin({ email: email.trim(), password });
    } catch (err) {
      setError(err.message || t.auth.invalidCredentials);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!regName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!isValidEmail(regEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await onRegister({
        name: regName.trim(),
        email: regEmail.trim(),
        role: regRole,
        password: regPassword,
      });
    } catch (err) {
      setError(err.message || t.auth.emailExists);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="min-h-screen flex items-center justify-center p-4 grad-wine-rose">
      <div className="w-full max-w-md bg-white text-[#2B1F24] rounded-2xl p-6 shadow-2xl border border-[#F2A36F]/30">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl btn-coral flex items-center justify-center font-extrabold text-base shadow-md">
              ST
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight">SalesTrack Pro</h1>
              <p className="text-xs text-[#6B535D]">{t.auth.subtitle}</p>
            </div>
          </div>
          <LanguageDropdown lang={lang} onChange={onChangeLang} label={t.languageLabel} />
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FFF7F2] mb-5">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold ${tab === 'login' ? 'btn-coral' : 'text-[#873B5D]'}`}
          >
            {t.auth.signIn}
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(''); }}
            className={`py-2 rounded-lg text-xs font-bold ${tab === 'register' ? 'btn-coral' : 'text-[#873B5D]'}`}
          >
            {t.auth.createAccount}
          </button>
        </div>

        {tab === 'login' ? (
          <form onSubmit={handleLogin} noValidate className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#54243F] mb-1">{t.auth.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@salestrack.pro"
                className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#54243F] mb-1">{t.auth.password}</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
              />
            </div>
            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
            <button type="submit" className="w-full py-2.5 rounded-lg btn-coral text-sm font-bold shadow-md">
              {t.auth.signIn}
            </button>
            <div className="pt-3 border-t border-[#F2A36F]/30">
              <p className="text-xs text-center text-[#6B535D] mb-2">{t.auth.oneClickDemo}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onLogin(users[0])}
                  className="py-2 px-3 rounded-lg grad-wine-rose text-xs font-bold"
                >
                  {t.auth.adminDemo}
                </button>
                <button
                  type="button"
                  onClick={() => onLogin(users[1])}
                  className="py-2 px-3 rounded-lg badge-peach text-xs font-bold"
                >
                  {t.auth.customerDemo}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} noValidate className="space-y-3">
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t.auth.fullName}
              className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
            />
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder={t.auth.email}
              className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
            />
            <select
              value={regRole}
              onChange={(e) => setRegRole(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
            >
              <option value="admin">{t.auth.roleAdmin}</option>
              <option value="customer">{t.auth.roleCustomer}</option>
            </select>
            <input
              type="password"
              minLength={6}
              required
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder={t.auth.passwordMin}
              className="w-full px-3 py-2 rounded-lg bg-[#FFF7F2] border border-[#F2A36F]/50 text-sm"
            />
            {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
            <button type="submit" className="w-full py-2.5 rounded-lg btn-coral text-sm font-bold">
              {t.auth.createAccount}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
