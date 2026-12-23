import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import { audio } from '../audio.js';

function readImageFromGallery(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File yang dipilih bukan gambar.'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Ukuran foto terlalu besar. Pilih foto di bawah 8 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Foto tidak dapat dibaca. Coba foto lain.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format foto tidak didukung. Coba foto JPG atau PNG.'));
      img.onload = () => {
        const maxSide = 420;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

const AVATAR_EMOJI = { Ahmad: '👦', Aisha: '👧', Yusuf: '👦', Fatima: '👧' };
const AVATARS = ['Ahmad', 'Aisha', 'Yusuf', 'Fatima'];
const AVATAR_LABELS = { Ahmad: 'Ahmad (Laki-laki)', Aisha: 'Aisha (Perempuan)', Yusuf: 'Yusuf (Laki-laki)', Fatima: 'Fatima (Perempuan)' };

function getLevel(xp) {
  let idx = 0;
  data.fb.forEach((lvl, i) => { if (xp >= lvl.minXp) idx = i; });
  const current = data.fb[idx];
  const next = data.fb[idx + 1] || null;
  return { index: idx, current, next, level: idx + 1 };
}

const emptyForm = (account) => ({
  name: account.name,
  avatar: account.avatar || 'Ahmad',
  customAvatarUrl: account.customAvatarUrl || '',
  passportCountry: account.passportCountry || 'Surga Firdaus',
  gender: account.gender || 'Putra',
  favoriteProphet: account.favoriteProphet || 'Nabi Muhammad SAW',
  targetQuran: account.targetQuran || 'Juz Amma (Juz 30)',
  targetHadits: account.targetHadits || 'Hadits Arbain No 1-10',
  targetTadarus: account.targetTadarus || 'Membaca 1 lembar sehabis Maghrib',
  password: '',
  passwordConfirm: '',
});

export default function Profile({ account, accounts, onUpdateAccount, onAdminUpdateAccount, onSwitchAccount, onDeleteAccount, onCreateAccount }) {
  const isAdmin = account.role === 'admin';
  const [editOpen, setEditOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [createError, setCreateError] = useState('');
  const [editError, setEditError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const fileRef = useRef(null);
  const quickPhotoRef = useRef(null);
  const [adminName, setAdminName] = useState(account.name);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminMsg, setAdminMsg] = useState('');
  const [adminError, setAdminError] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [resetValue, setResetValue] = useState('');
  const [resetError, setResetError] = useState('');

  const [form, setForm] = useState(() => emptyForm(account));

  useEffect(() => {
    setAdminName(account.name);
  }, [account.id, account.name]);

  const lvl = getLevel(account.xp || 0);
  const progressToNext = lvl.next ? Math.max(0, lvl.next.minXp - (account.xp || 0)) : 0;
  const progressPct = lvl.next
    ? Math.min(100, Math.max(0, ((account.xp - lvl.current.minXp) / (lvl.next.minXp - lvl.current.minXp)) * 100))
    : 100;

  const passportNumber = useMemo(() => {
    if (account.passportNumber) return account.passportNumber;
    return `KABI-${1000 + ((account.id || '').split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % 9000)}-${(account.id || 'KV').substring(0, 2).toUpperCase()}`;
  }, [account.passportNumber, account.id]);

  const openEdit = () => {
    setForm(emptyForm(account));
    setEditError('');
    setEditOpen(true);
    audio.pop();
  };

  const saveEdit = (e) => {
    e.preventDefault();
    setEditError('');
    if (!form.name.trim()) return;
    const cleanName = form.name.trim();
    if (accounts.some((a) => a.id !== account.id && a.name.toLowerCase() === cleanName.toLowerCase())) {
      setEditError('Nama itu sudah dipakai akun lain.');
      return;
    }
    if (form.password || form.passwordConfirm) {
      if (form.password.length < 3) {
        setEditError('Kata sandi baru minimal 3 karakter.');
        return;
      }
      if (form.password !== form.passwordConfirm) {
        setEditError('Ulangan kata sandi tidak cocok.');
        return;
      }
    }
    const { password, passwordConfirm, ...rest } = form;
    const patch = { ...rest, name: cleanName, passportNumber };
    if (password) patch.password = password;
    onUpdateAccount(patch);
    setEditOpen(false);
    audio.success();
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await readImageFromGallery(file);
      setForm((f) => ({ ...f, customAvatarUrl: dataUrl }));
      audio.success();
    } catch (err) {
      setEditError(err.message);
      audio.failure();
    } finally {
      setPhotoBusy(false);
    }
  };

  const onQuickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoBusy(true);
    try {
      const dataUrl = await readImageFromGallery(file);
      onUpdateAccount({ customAvatarUrl: dataUrl });
      audio.success();
    } catch (err) {
      window.alert(err.message);
      audio.failure();
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveAdminSelf = (e) => {
    e.preventDefault();
    setAdminMsg('');
    setAdminError('');
    const clean = adminName.trim();
    if (!clean) {
      setAdminError('Nama admin tidak boleh kosong.');
      return;
    }
    if (accounts.some((a) => a.id !== account.id && a.name.toLowerCase() === clean.toLowerCase())) {
      setAdminError('Nama itu sudah dipakai akun lain.');
      return;
    }
    if (adminPassword && adminPassword.length < 3) {
      setAdminError('Kata sandi baru minimal 3 karakter.');
      return;
    }
    const patch = { name: clean };
    if (adminPassword) patch.password = adminPassword;
    onAdminUpdateAccount(account.id, patch);
    setAdminPassword('');
    setAdminMsg(adminPassword ? 'Nama dan kata sandi admin berhasil disimpan.' : 'Nama admin berhasil disimpan.');
    audio.success();
  };

  const openReset = (acc) => {
    setResetTarget(acc);
    setResetValue('');
    setResetError('');
    audio.pop();
  };

  const submitReset = (e) => {
    e.preventDefault();
    setResetError('');
    if (resetValue.length < 3) {
      setResetError('Kata sandi minimal 3 karakter.');
      return;
    }
    onAdminUpdateAccount(resetTarget.id, { password: resetValue });
    setResetTarget(null);
    setResetValue('');
    setAdminMsg(`Kata sandi untuk ${resetTarget.name} berhasil diatur ulang.`);
    audio.success();
  };

  const submitCreate = (e) => {
    e.preventDefault();
    setCreateError('');
    if (!newName.trim()) {
      setCreateError('Silakan isi nama panggilan anak.');
      return;
    }
    if (newPassword && newPassword.length < 3) {
      setCreateError('Kata sandi minimal 3 karakter.');
      return;
    }
    if (accounts.some((a) => a.name.toLowerCase() === newName.trim().toLowerCase())) {
      setCreateError('Nama itu sudah dipakai. Gunakan nama panggilan lain.');
      return;
    }
    onCreateAccount(newName.trim(), newPassword || undefined);
    setNewName('');
    setNewPassword('');
    setCreateOpen(false);
    audio.sparkle();
  };

  const removeAccount = (acc) => {
    if (acc.role === 'admin') {
      window.alert('Akun admin utama tidak bisa dihapus.');
      return;
    }
    if (accounts.length <= 1) return;
    if (window.confirm(`Hapus akun "${acc.name}"? Semua progress akun ini akan hilang.`)) {
      onDeleteAccount(acc.id);
      audio.pop();
    }
  };

  const avatarDisplay = account.customAvatarUrl
    ? <img src={account.customAvatarUrl} alt="Foto paspor" className="passport-photo" />
    : <span className="passport-emoji" aria-hidden="true">{AVATAR_EMOJI[account.avatar] || '👦'}</span>;

  return (
    <div className="page profile-page">
      <section className="passport">
        <div className="passport-watermark" aria-hidden="true" />
        <div className="passport-left">
          <div className="passport-avatar-wrap">
            <div className="passport-avatar-ring">
              {avatarDisplay}
            </div>
            <button
              type="button"
              className="avatar-camera-btn"
              onClick={() => quickPhotoRef.current?.click()}
              disabled={photoBusy}
              title="Ganti foto profil dari galeri"
              aria-label="Ganti foto profil dari galeri"
            >
              {photoBusy ? '⏳' : '📷'}
            </button>
            <input ref={quickPhotoRef} type="file" accept="image/*" className="file-hidden" onChange={onQuickPhoto} aria-label="Pilih foto profil dari galeri" />
          </div>
          <strong>{account.name}</strong>
          <small>{isAdmin ? '🛡️ Admin Utama' : `Iman Level ${lvl.level}`}</small>
          <p className="avatar-tip">Ketuk ikon kamera untuk memilih foto dari galeri.</p>
          <div className="passport-stamp">🌟 KABI APPROVED 🌟<br /><span>DEEN TRAVELER STAMP</span></div>
        </div>
        <div className="passport-right">
          <div className="passport-head">
            <div>
              <span className="passport-label">PASSPORT NUMBER</span>
              <strong className="passport-number">{passportNumber}</strong>
            </div>
            <div className="passport-title">
              <span>{isAdmin ? 'PASPOR ADMIN KABI' : 'PASPOR MUSLIM CILIK KABI'}</span>
              <em>{lvl.current.title}</em>
            </div>
          </div>
          <div className="passport-fields">
            <div>
              <span className="passport-label">🌐 NEGARA PASPOR / DOMISILI</span>
              <strong>{account.passportCountry || 'Surga Firdaus'}</strong>
            </div>
            <div>
              <span className="passport-label">🎓 GENDER ANGGOTA</span>
              <strong>{account.gender === 'Putri' ? '👧 Putri Muslimah' : '👦 Putra Muslim'}</strong>
            </div>
            <div>
              <span className="passport-label">❤️ KISAH NABI FAVORIT</span>
              <strong>{account.favoriteProphet || 'Nabi Muhammad SAW'}</strong>
            </div>
            <div>
              <span className="passport-label">📊 TOTAL PROGRESS AMAL</span>
              <strong>📖 {account.tadarusList?.length || 0} Surah Dibaca • 👑 {account.hafalanList?.length || 0} Dihafal</strong>
            </div>
          </div>
          <div className="passport-foot">
            <p>*Paspor ini mencatat target hidayah-mu. Kamu bisa memperbarui isinya kapan pun kamu mau.</p>
            <button type="button" className="btn-amber" onClick={openEdit}>⚙️ SUNTING DATA PASPOR</button>
          </div>
        </div>
      </section>

      <div className="profile-grid">
        <section className="panel targets-panel">
          <h3>🔖 Target Ibadah &amp; Amalan Mulia</h3>
          <div className="target-list">
            <div className="target-item"><span>📖</span><div><small>Target Hafalan Al-Qur'an</small><strong>{account.targetQuran || 'Juz Amma (Juz 30)'}</strong></div></div>
            <div className="target-item"><span>💡</span><div><small>Target Hafalan Hadits</small><strong>{account.targetHadits || 'Hadits Arbain No 1-10'}</strong></div></div>
            <div className="target-item"><span>🌸</span><div><small>Target Tadarus Harian</small><strong>{account.targetTadarus || 'Membaca 1 lembar sehabis Maghrib'}</strong></div></div>
          </div>
        </section>

        <div className="profile-side">
          <section className="streak-card">
            <h4>🔥 DAILY STREAK BERUNTUN</h4>
            <div className="flame-big" aria-hidden="true">🔥</div>
            <div className="streak-count">{account.streak || 1} Hari <span aria-hidden="true">🔥</span></div>
            <p>Hanya bertambah jika kamu rajin memakai aplikasi berurutan setiap hari!</p>
            <div className="streak-last">Last Login: Hari ini <span aria-hidden="true">🔥</span></div>
          </section>

          <section className="panel xp-panel">
            <h4>⚡ KEIMANAN XP TRACKER</h4>
            <div className="xp-row"><strong>{account.xp || 0} XP</strong><span>Level {lvl.level}</span></div>
            <div className="xp-progress"><span style={{ width: `${progressPct}%` }} /></div>
            <p className="muted">{lvl.next ? `${progressToNext} XP lagi menuju level selanjutnya` : 'Masya Allah, level tertinggi telah kamu raih!'}</p>
          </section>
        </div>
      </div>

      <section className="panel badges-panel">
        <h3>🎖️ Lencana &amp; Badge Penghargaan</h3>
        {(account.badgeList || []).length === 0 ? (
          <p className="muted">Belum ada badge terbuka. Mulailah membaca kisah dan selesaikan kuis untuk mendulang XP!</p>
        ) : (
          <div className="badge-grid">
            {(account.badgeList || []).map((b) => (
              <div className="badge-item" key={b}>
                <span aria-hidden="true">🎖️</span>
                <div><strong>{b}</strong><small>AWARDED</small></div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel family-panel">
        <div className="family-head">
          <div>
            <h3>👨‍👩‍👧‍👦 Akun Anggota Keluarga</h3>
            <p>Buat multi-akun di satu device agar saudara kandung bisa belajar terpisah!</p>
          </div>
          <button type="button" className="btn-amber" onClick={() => { setCreateOpen(true); setCreateError(''); audio.pop(); }}>+ Buat Akun Anak</button>
        </div>
                  <div className="family-list">
          {accounts.map((a) => (
            <div key={a.id} className={`family-row${a.id === account.id ? ' active' : ''}`}>
              <span className="family-avatar" aria-hidden="true">
                {a.customAvatarUrl ? <img src={a.customAvatarUrl} alt={`Foto ${a.name}`} /> : a.role === 'admin' ? '🛡️' : (AVATAR_EMOJI[a.avatar] || '👦')}
              </span>
              <div className="family-info">
                <strong>{a.name} {a.id === account.id ? '🕌' : ''} {a.role === 'admin' && <span className="mini-admin-tag">Admin</span>}</strong>
                <small>{a.xp} XP • Lvl {getLevel(a.xp || 0).level}</small>
              </div>
              {a.id === account.id ? (
                <span className="family-current">Sedang Aktif</span>
              ) : (
                <button type="button" className="btn-soft" onClick={() => { onSwitchAccount(a.id); audio.success(); }}>Ganti Akun</button>
              )}
              {accounts.length > 1 && a.role !== 'admin' && (
                <button type="button" className="family-delete" onClick={() => removeAccount(a)} title={`Hapus akun ${a.name}`} aria-label={`Hapus akun ${a.name}`}>🗑️</button>
              )}
            </div>
          ))}
        </div>
      </section>

      {isAdmin && (
        <section className="panel admin-panel">
          <div className="admin-head">
            <div>
              <h3>🛡️ Panel Admin</h3>
              <p>Atur nama dan kata sandi admin, atur ulang sandi anggota, atau hapus akun anggota.</p>
            </div>
            <span className="admin-chip">ADMIN UTAMA</span>
          </div>
          <form className="admin-self-form" onSubmit={saveAdminSelf}>
            <label>
              <span>Nama Admin</span>
              <input type="text" maxLength={18} value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Nama admin" />
            </label>
            <label>
              <span>Kata Sandi Baru (opsional)</span>
              <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Kosongkan jika tidak diubah" autoComplete="new-password" />
            </label>
            <button type="submit" className="btn-emerald-full">Simpan Nama &amp; Sandi Admin</button>
          </form>
          {adminError && <div className="form-error admin-feedback" role="alert">⚠️ {adminError}</div>}
          {adminMsg && <div className="admin-success" role="status">✓ {adminMsg}</div>}
          <h4 className="admin-list-title">Daftar Akun ({accounts.length})</h4>
          <div className="admin-account-list">
            {accounts.map((a) => (
              <div className="admin-account-row" key={a.id}>
                <div className="admin-account-info">
                  <strong>{a.name} {a.role === 'admin' ? '🛡️' : ''}</strong>
                  <small>{a.xp || 0} XP • {a.password ? 'memakai kata sandi' : 'tanpa kata sandi'}</small>
                </div>
                {a.role !== 'admin' && (
                  <div className="admin-account-actions">
                    <button type="button" className="btn-soft" onClick={() => openReset(a)}>Atur Ulang Sandi</button>
                    <button type="button" className="btn-soft danger-soft" onClick={() => removeAccount(a)}>Hapus</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="admin-foot">Semua akun dan progres tersimpan di browser perangkat ini.</p>
        </section>
      )}

      {editOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ubah Data Paspor Muslim">
          <form className="form-modal" onSubmit={saveEdit} onClick={(e) => e.stopPropagation()}>
            <div className="form-modal-head">
              <h3>Ubah Data Paspor Muslim</h3>
              <button type="button" onClick={() => { setEditOpen(false); audio.pop(); }} aria-label="Tutup">✕</button>
            </div>
            <p className="muted">Sesuaikan target, foto, dan detail paspor surgamu di bawah:</p>
            {editError && <div className="form-error" role="alert">⚠️ {editError}</div>}
            <div className="form-grid">
              <label>
                <span>Nama Panggilan</span>
                <input type="text" required maxLength={18} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Contoh: Ahmad" />
              </label>
              <label>
                <span>Negara Paspor / Domisili</span>
                <input type="text" value={form.passportCountry} onChange={(e) => setForm({ ...form, passportCountry: e.target.value })} placeholder="Contoh: Indonesia, Surga Firdaus" />
              </label>
              <label>
                <span>Avatar</span>
                <select value={form.avatar} onChange={(e) => setForm({ ...form, avatar: e.target.value })}>
                  {AVATARS.map((a) => <option key={a} value={a}>{AVATAR_LABELS[a]}</option>)}
                </select>
              </label>
              <label>
                <span>Gender</span>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="Putra">Putra (Laki-laki)</option>
                  <option value="Putri">Putri (Perempuan)</option>
                </select>
              </label>
              <label className="full">
                <span>Kisah Nabi Favorit</span>
                <input type="text" value={form.favoriteProphet} onChange={(e) => setForm({ ...form, favoriteProphet: e.target.value })} placeholder="Contoh: Nabi Ibrahim AS, Nabi Muhammad SAW" />
              </label>
              <label className="full">
                <span>Target Menghafal Al-Qur'an</span>
                <input type="text" value={form.targetQuran} onChange={(e) => setForm({ ...form, targetQuran: e.target.value })} placeholder="Contoh: Juz Amma, Surah Ar-Rahman" />
              </label>
              <label className="full">
                <span>Target Hafalan Hadits</span>
                <input type="text" value={form.targetHadits} onChange={(e) => setForm({ ...form, targetHadits: e.target.value })} placeholder="Contoh: Hadits Ad-Dinu An-Nasihah" />
              </label>
              <label className="full">
                <span>Target Tadarus Harian</span>
                <input type="text" value={form.targetTadarus} onChange={(e) => setForm({ ...form, targetTadarus: e.target.value })} placeholder="Contoh: Membaca Al-Mulk sebelum tidur" />
              </label>
              <label>
                <span>Kata Sandi Baru (opsional)</span>
                <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Minimal 3 karakter" autoComplete="new-password" />
              </label>
              <label>
                <span>Ulangi Kata Sandi Baru</span>
                <input type="password" value={form.passwordConfirm} onChange={(e) => setForm({ ...form, passwordConfirm: e.target.value })} placeholder="Ulangi kata sandi baru" autoComplete="new-password" />
              </label>
              <div className="full photo-field">
                <span className="field-label">Foto Profil dari Galeri (opsional)</span>
                <div className="photo-picker-row">
                  <label htmlFor="passport-photo-input" className="btn-soft gallery-btn">🖼️ Pilih Foto dari Galeri</label>
                  <input id="passport-photo-input" ref={fileRef} type="file" accept="image/*" onChange={onFile} className="file-hidden" />
                  <small>Foto otomatis dikecilkan agar cepat tersimpan.</small>
                </div>
                {photoBusy && <p className="muted photo-busy">Memproses foto...</p>}
                {form.customAvatarUrl && (
                  <div className="custom-preview">
                    <img src={form.customAvatarUrl} alt="Pratinjau foto paspor" />
                    <button type="button" className="btn-soft" onClick={() => setForm({ ...form, customAvatarUrl: '' })}>Hapus Foto</button>
                  </div>
                )}
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-emerald-full">Simpan Perubahan Paspor</button>
              <button type="button" className="btn-outline-emerald" onClick={() => { setEditOpen(false); audio.pop(); }}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {resetTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Atur Ulang Kata Sandi">
          <form className="form-modal small" onSubmit={submitReset} onClick={(e) => e.stopPropagation()}>
            <div className="form-modal-head">
              <h3>Atur Ulang Kata Sandi</h3>
              <button type="button" onClick={() => { setResetTarget(null); audio.pop(); }} aria-label="Tutup">✕</button>
            </div>
            <p className="muted">Buat kata sandi baru untuk akun <strong>{resetTarget.name}</strong>. Berikan kata sandi ini kepada pemilik akun.</p>
            {resetError && <div className="form-error" role="alert">⚠️ {resetError}</div>}
            <div className="form-grid single">
              <label>
                <span>Kata Sandi Baru</span>
                <input type="text" value={resetValue} onChange={(e) => setResetValue(e.target.value)} placeholder="Minimal 3 karakter" autoFocus />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-emerald-full">Simpan Kata Sandi</button>
              <button type="button" className="btn-outline-emerald" onClick={() => { setResetTarget(null); audio.pop(); }}>Batal</button>
            </div>
          </form>
        </div>
      )}

      {createOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Buat Akun Anak">
          <form className="form-modal small" onSubmit={submitCreate}>
            <div className="form-modal-head">
              <h3>Buat Akun Anak Baru</h3>
              <button type="button" onClick={() => { setCreateOpen(false); audio.pop(); }} aria-label="Tutup">✕</button>
            </div>
            <p className="muted">Akun baru akan langsung aktif dan punya progress belajar sendiri.</p>
            {createError && <div className="form-error" role="alert">⚠️ {createError}</div>}
            <div className="form-grid single">
              <label>
                <span>Nama Panggilan Anak</span>
                <input type="text" maxLength={14} required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Masukkan nama panggilan..." autoFocus />
              </label>
              <label>
                <span>Kata Sandi (opsional)</span>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Minimal 3 karakter..." />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn-emerald-full">Buat Akun &amp; Masuk</button>
              <button type="button" className="btn-outline-emerald" onClick={() => { setCreateOpen(false); audio.pop(); }}>Batal</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
