import { useState } from 'react';
import { audio } from '../audio.js';
import { ADMIN_DEFAULT_NAME, ADMIN_DEFAULT_PASSWORD } from '../adminConfig.js';

const AVATARS = ['Ahmad', 'Aisha', 'Yusuf', 'Fatima'];

export default function Onboarding({ accounts, onLogin, onRegister }) {
  const [stage, setStage] = useState('splash');
  const [mode, setMode] = useState(accounts.length ? 'login' : 'register');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(accounts[0]?.id || '');
  const [loginPassword, setLoginPassword] = useState('');
  const adminAccount = accounts.find((a) => a.role === 'admin');
  const adminUsesDefault = adminAccount?.password === ADMIN_DEFAULT_PASSWORD;

  const start = () => {
    audio.init();
    audio.success();
    setMode(accounts.length ? 'login' : 'register');
    setSelectedId(accounts[0]?.id || '');
    setStage('form');
  };

  const submitRegister = (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Silakan isi nama panggilan Anda');
      return;
    }
    if (accounts.some((a) => a.name.toLowerCase() === name.trim().toLowerCase())) {
      setError('Nama itu sudah dipakai. Gunakan nama panggilan lain.');
      return;
    }
    if (password && password.length < 3) {
      setError('Kata sandi minimal 3 karakter!');
      return;
    }
    if (password && password !== confirm) {
      setError('Konfirmasi kata sandi tidak cocok!');
      audio.failure();
      return;
    }
    audio.sparkle();
    onRegister(name.trim(), password || undefined);
  };

  const submitLogin = (e) => {
    e.preventDefault();
    setError('');
    const account = accounts.find((a) => a.id === selectedId);
    if (!account) {
      setError('Pilih akun belajar terlebih dahulu.');
      return;
    }
    if (account.password && account.password !== loginPassword) {
      setError('Kata sandi yang Anda masukkan salah! Coba lagi.');
      audio.failure();
      return;
    }
    audio.success();
    onLogin(account);
  };

  if (stage === 'splash') {
    return (
      <div className="splash">
        <div className="splash-glow" aria-hidden="true" />
        <div className="splash-ring" aria-hidden="true" />
        <div className="splash-inner">
          <div className="emblem" aria-hidden="true">
            {[0, 45, 90, 135].map((deg) => (
              <span key={deg} className="emblem-square" style={{ transform: `rotate(${deg}deg)` }} />
            ))}
            <span className="emblem-circle">
              <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.9L12 15.5l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
                <path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
                <path d="M5 16l.6 1.4L7 18l-1.4.6L5 20l-.6-1.4L3 18l1.4-.6L5 16z" />
              </svg>
            </span>
          </div>
          <h1 className="bismillah">بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</h1>
          <h2 className="bismillah-translation">“Dengan menyebut nama Allah Yang Maha Pengasih lagi Maha Penyayang”</h2>
          <h2 className="splash-title">
            Kab<span>i</span>
          </h2>
          <p className="splash-subtitle">Kisah Teladan Nabi &amp; Amalan Shalih</p>
          <p className="splash-kicker">Interactive Islamic Education Portal</p>
          <button type="button" className="btn-primary splash-cta" onClick={start}>
            Mulai Belajar
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="onboard">
      <div className="onboard-dots" aria-hidden="true" />
      <div className="onboard-ring" aria-hidden="true" />
      <div className="onboard-glow" aria-hidden="true" />
      <div className="onboard-card">
        {mode === 'register' ? (
          <>
            <div className="onboard-head">
              <span className="onboard-icon" aria-hidden="true">👤</span>
              <h2>Daftar Akun Baru</h2>
              <p>Buat akun untuk mencatat pahala &amp; progress belajarmu!</p>
            </div>
            <form onSubmit={submitRegister} className="onboard-form">
              {error && <div className="form-error" role="alert">⚠️ {error}</div>}
              <label>
                <span>Nama Panggilan Anak</span>
                <input
                  type="text"
                  maxLength={14}
                  required
                  placeholder="Masukkan nama panggilan..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>
              <label>
                <span className="label-row">
                  Buat Kata Sandi (Password) <em>(opsional)</em>
                </span>
                <span className="password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimal 3 karakter..."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="eye-btn" onClick={() => setShowPassword((v) => !v)} aria-label="Tampilkan kata sandi">
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </span>
              </label>
              {password.length > 0 && (
                <label>
                  <span>Ulangi Kata Sandi</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ulangi kata sandi untuk konfirmasi..."
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </label>
              )}
              <button type="submit" className="btn-gold onboard-submit">
                Daftar &amp; Mulai Belajar <span aria-hidden="true">→</span>
              </button>
              {accounts.length > 0 && (
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setMode('login');
                    setError('');
                    audio.pop();
                  }}
                >
                  ↩ Kembali ke Pilih Akun
                </button>
              )}
            </form>
          </>
        ) : (
          <>
            <div className="onboard-head">
              <span className="onboard-icon" aria-hidden="true">👥</span>
              <h2>Pilih Akun Belajar</h2>
              <p>Pilih akun Anda dan masukkan kata sandi apabila dipasang.</p>
            </div>
            <form onSubmit={submitLogin} className="onboard-form">
              {error && <div className="form-error" role="alert">⚠️ {error}</div>}
              <label>
                <span>Pilih Nama Akun Anda</span>
                <span className="account-list">
                  {accounts.map((a) => {
                    const active = a.id === selectedId;
                    return (
                      <button
                        type="button"
                        key={a.id}
                        className={`account-option${active ? ' active' : ''}${a.role === 'admin' ? ' admin-option' : ''}`}
                        onClick={() => {
                          setSelectedId(a.id);
                          setLoginPassword('');
                          setError('');
                          audio.pop();
                        }}
                      >
                        <span>{a.role === 'admin' ? '🛡️' : '👤'} {a.name}</span>
                        <span className="account-meta">
                          {a.xp} XP {a.password ? '🔒' : '🔓'}
                        </span>
                      </button>
                    );
                  })}
                </span>
              </label>
              <div className="admin-login-hint">
                <strong>🛡️ Akun Admin</strong>
                {adminUsesDefault ? (
                  <span>Nama: {ADMIN_DEFAULT_NAME} • Kata sandi bawaan: {ADMIN_DEFAULT_PASSWORD}</span>
                ) : (
                  <span>Nama: {adminAccount?.name || ADMIN_DEFAULT_NAME} • Kata sandi sudah diatur sendiri oleh admin.</span>
                )}
                <small>Nama dan kata sandi admin bisa diubah di menu Profil → Panel Admin.</small>
              </div>
              {accounts.find((a) => a.id === selectedId)?.password && (
                <label>
                  <span>🔑 Masukkan Kata Sandi</span>
                  <input
                    type="password"
                    placeholder="Ketik kata sandi..."
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    autoFocus
                  />
                </label>
              )}
              <button type="submit" className="btn-gold onboard-submit">
                Masuk Ke Beranda Kabi
              </button>
              <button
                type="button"
                className="btn-outline-gold onboard-submit"
                onClick={() => {
                  setMode('register');
                  setError('');
                  audio.pop();
                }}
              >
                ✨ Daftar Akun Cilik Baru
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export { AVATARS };
