import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Book from './components/Book.jsx';
import Quiz from './components/Quiz.jsx';
import Hafalan from './components/Hafalan.jsx';
import Video from './components/Video.jsx';
import Arcade from './components/Arcade.jsx';
import Profile from './components/Profile.jsx';
import { audio } from './audio.js';
import { ADMIN_ID, ADMIN_DEFAULT_NAME, ADMIN_DEFAULT_PASSWORD } from './adminConfig.js';

const STORAGE_ACCOUNTS = 'kabi_accounts';
const STORAGE_CURRENT = 'kabi_current_account_id';

const AMAL_RULES = {
  tadarus: { listKey: 'tadarusList', badge: 'Sahabat Al-Quran', minCount: 3 },
  hafalan: { listKey: 'hafalanList', badge: 'Hafiz Cilik', minCount: 3 },
  doa: { listKey: 'doaHafalList', badge: 'Sobat Hafal Doa', minCount: 1 },
  hadits: { listKey: 'hadithList', badge: 'Ahli Hadits', minCount: 3 },
};

function makeAdminAccount() {
  return {
    id: ADMIN_ID,
    name: ADMIN_DEFAULT_NAME,
    role: 'admin',
    avatar: 'Ahmad',
    password: ADMIN_DEFAULT_PASSWORD,
    xp: 0,
    streak: 1,
    badgeList: ['Admin Kabi'],
    tadarusList: [],
    hafalanList: [],
    doaHafalList: [],
    hadithList: [],
    readStories: [],
    lastActiveDate: todayString(),
    passportNumber: 'KABI-ADMIN-01',
  };
}

const NAV_ITEMS = [
  { id: 'home', label: 'Beranda', emoji: '🕌' },
  { id: 'kisah', label: 'Buku Kisah', emoji: '📚' },
  { id: 'quiz', label: 'Kuis', emoji: '🎯' },
  { id: 'hafalan', label: 'Hafalan', emoji: '🤲' },
  { id: 'video', label: 'Video', emoji: '🎬' },
  { id: 'games', label: 'Arcade', emoji: '🎮' },
  { id: 'profil', label: 'Profil', emoji: '👦' },
];

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function loadAccounts() {
  let list = [];
  try {
    const raw = localStorage.getItem(STORAGE_ACCOUNTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    }
  } catch {
    /* ignore corrupt storage */
  }
  if (!list.some((a) => a && a.role === 'admin')) {
    list = [makeAdminAccount(), ...list];
    try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(list)); } catch { /* ignore quota */ }
  }
  return list;
}

function normalizeAccount(acc) {
  return {
    ...acc,
    xp: acc.xp || 0,
    streak: acc.streak || 1,
    badgeList: acc.badgeList || ['Sobat Kabi'],
    role: acc.role || 'member',
    tadarusList: acc.tadarusList || [],
    hafalanList: acc.hafalanList || [],
    doaHafalList: acc.doaHafalList || [],
    hadithList: acc.hadithList || [],
    readStories: acc.readStories || [],
  };
}

function withStreak(list, id) {
  const today = todayString();
  let touched = false;
  const updated = list.map((raw) => {
    if (raw.id !== id) return raw;
    const acc = normalizeAccount(raw);
    const last = acc.lastActiveDate;
    if (!last) {
      touched = true;
      return { ...acc, lastActiveDate: today, streak: acc.streak || 1 };
    }
    if (last !== today) {
      const lastDate = new Date(`${last}T12:00:00`);
      const nowDate = new Date(`${today}T12:00:00`);
      const diff = Math.round((nowDate.getTime() - lastDate.getTime()) / 86400000);
      touched = true;
      return { ...acc, lastActiveDate: today, streak: diff === 1 ? (acc.streak || 0) + 1 : 1 };
    }
    return acc;
  });
  return { updated, touched };
}

function makeAccount(name, password) {
  const id = Math.random().toString(36).substring(2, 10);
  return {
    id,
    name,
    role: 'member',
    avatar: 'Ahmad',
    password: password || '',
    xp: 120,
    streak: 1,
    badgeList: ['Sobat Kabi Utama'],
    tadarusList: [],
    hafalanList: [],
    doaHafalList: [],
    hadithList: [],
    readStories: [],
    lastActiveDate: todayString(),
    passportNumber: `KABI-${Math.floor(1000 + Math.random() * 9000)}-${id.substring(0, 2).toUpperCase()}`,
  };
}

export default function App() {
  const [accounts, setAccounts] = useState(loadAccounts);
  const [currentId, setCurrentId] = useState(() => {
    try { return localStorage.getItem(STORAGE_CURRENT) || ''; } catch { return ''; }
  });
  const [loggedIn, setLoggedIn] = useState(() => {
    try {
      const id = localStorage.getItem(STORAGE_CURRENT) || '';
      return !!id && loadAccounts().some((a) => a.id === id);
    } catch { return false; }
  });
  const [tab, setTab] = useState('home');
  const [soundOn, setSoundOn] = useState(true);
  const [pendingStory, setPendingStory] = useState(null);
  const [pendingGame, setPendingGame] = useState(null);
  const bootRef = useRef(false);

  const saveAccounts = useCallback((next) => {
    setAccounts(next);
    try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore quota */ }
  }, []);

  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;
    if (currentId && accounts.some((a) => a.id === currentId)) {
      const { updated, touched } = withStreak(accounts, currentId);
      if (touched) saveAccounts(updated);
      else setAccounts(updated);
      setLoggedIn(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep state in sync if another tab changes accounts.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_ACCOUNTS || e.key === STORAGE_CURRENT) {
        const fresh = loadAccounts();
        setAccounts(fresh);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const account = useMemo(
    () => accounts.find((a) => a.id === currentId) || accounts[0] || null,
    [accounts, currentId],
  );

  const register = (name, password) => {
    const acc = makeAccount(name, password);
    const next = [...accounts, acc];
    saveAccounts(next);
    try { localStorage.setItem(STORAGE_CURRENT, acc.id); } catch { /* ignore */ }
    setCurrentId(acc.id);
    setLoggedIn(true);
    setTab('home');
    audio.init();
    audio.setEnabled(soundOn);
    audio.startNasheed();
  };

  const login = (acc) => {
    const { updated, touched } = withStreak(accounts, acc.id);
    saveAccounts(updated);
    const current = updated.find((a) => a.id === acc.id) || updated[0];
    try { localStorage.setItem(STORAGE_CURRENT, current.id); } catch { /* ignore */ }
    setCurrentId(current.id);
    setLoggedIn(true);
    setTab('home');
    audio.init();
    audio.setEnabled(soundOn);
    audio.startNasheed();
  };

  const updateAccount = useCallback((patch) => {
    setAccounts((prev) => {
      const next = prev.map((a) => (a.id === currentId ? normalizeAccount({ ...a, ...patch }) : a));
      try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore quota */ }
      return next;
    });
  }, [currentId]);

  const adminUpdateAccount = useCallback((targetId, patch) => {
    setAccounts((prev) => {
      const next = prev.map((a) => (a.id === targetId ? normalizeAccount({ ...a, ...patch, id: a.id, role: a.role }) : a));
      try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore quota */ }
      return next;
    });
  }, []);

  const awardXp = useCallback((amount, badge) => {
    const gain = Number(amount) || 0;
    setAccounts((prev) => {
      const next = prev.map((a) => {
        if (a.id !== currentId) return a;
        const acc = normalizeAccount(a);
        const badges = badge && !acc.badgeList.includes(badge) ? [...acc.badgeList, badge] : acc.badgeList;
        return { ...acc, xp: acc.xp + gain, badgeList: badges };
      });
      try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, [currentId]);

  const handleAmal = useCallback((kind, itemId, xp) => {
    const rule = AMAL_RULES[kind];
    if (!rule) return;
    setAccounts((prev) => {
      const next = prev.map((a) => {
        if (a.id !== currentId) return a;
        const acc = normalizeAccount(a);
        const items = acc[rule.listKey];
        if (items.includes(itemId)) return acc;
        const badgeList =
          items.length + 1 >= rule.minCount && !acc.badgeList.includes(rule.badge)
            ? [...acc.badgeList, rule.badge]
            : acc.badgeList;
        return { ...acc, [rule.listKey]: [...items, itemId], xp: acc.xp + xp, badgeList };
      });
      try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    audio.success();
  }, [currentId]);

  const handleStoryActivity = useCallback((storyId, storyName, markRead = true) => {
    setAccounts((prev) => {
      let changed = false;
      const next = prev.map((a) => {
        if (a.id !== currentId) return a;
        const acc = normalizeAccount(a);
        const readStories = markRead && !acc.readStories.includes(storyId) ? [...acc.readStories, storyId] : acc.readStories;
        if (acc.lastStoryId === storyId && acc.lastStoryName === storyName && readStories.length === acc.readStories.length) return acc;
        changed = true;
        return { ...acc, readStories, lastStoryId: storyId, lastStoryName: storyName };
      });
      if (changed) {
        try { localStorage.setItem(STORAGE_ACCOUNTS, JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      }
      return prev;
    });
  }, [currentId]);

  const createFromProfile = (name, password) => {
    const acc = makeAccount(name, password);
    const next = [...accounts, acc];
    saveAccounts(next);
    try { localStorage.setItem(STORAGE_CURRENT, acc.id); } catch { /* ignore */ }
    setCurrentId(acc.id);
    setTab('profil');
  };

  const switchAccount = (id) => {
    const { updated, touched } = withStreak(accounts, id);
    saveAccounts(updated);
    const fresh = updated.find((a) => a.id === id);
    if (!fresh) return;
    try { localStorage.setItem(STORAGE_CURRENT, fresh.id); } catch { /* ignore */ }
    setCurrentId(fresh.id);
    setTab('profil');
    void touched;
  };

  const deleteAccount = (id) => {
    if (accounts.length <= 1) return;
    const target = accounts.find((a) => a.id === id);
    if (target?.role === 'admin') return;
    const next = accounts.filter((a) => a.id !== id);
    saveAccounts(next);
    if (id === currentId) {
      const first = next[0];
      try { localStorage.setItem(STORAGE_CURRENT, first.id); } catch { /* ignore */ }
      setCurrentId(first.id);
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    audio.init();
    if (next) {
      audio.setEnabled(true);
      audio.startNasheed();
      audio.pop();
    } else {
      audio.setEnabled(false);
      audio.stopNasheed();
    }
  };

  const navigate = (nextTab) => {
    setTab(nextTab);
    if (nextTab !== 'kisah') setPendingStory(null);
    if (nextTab !== 'games') setPendingGame(null);
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
  };

  const openArbainGame = () => {
    setPendingGame('arbain');
    setTab('games');
    audio.pop();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
  };

  const continueReading = () => {
    setPendingStory({ id: account?.lastStoryId || 1, key: Date.now() });
    setTab('kisah');
    audio.pop();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch { /* ignore */ }
  };

  useEffect(() => () => {
    audio.stopNasheed();
  }, []);

  if (!loggedIn || !account) {
    return <Onboarding accounts={accounts.map(normalizeAccount)} onLogin={login} onRegister={register} />;
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <button type="button" className="brand" onClick={() => { navigate('home'); audio.pop(); }}>
          <span className="brand-emoji" aria-hidden="true">🕌</span>
          <span>
            <strong className="brand-title">Kabi <small>(Kisah Teladan Nabi)</small></strong>
            <span className="brand-sub">Interactive Islamic Education</span>
          </span>
        </button>
        <div className="header-stats">
          <span className="stat-pill streak" title="Streak harian">🔥 {account.streak || 1} Hari</span>
          {account.role === 'admin' && <span className="stat-pill admin" title="Akun admin">Admin</span>}
          <span className="stat-pill xp" title="Total XP">⚡ {account.xp || 0} XP</span>
          <button type="button" className="sound-btn" onClick={toggleSound} aria-label="Toggle Sound nasheed" title={soundOn ? 'Matikan suara' : 'Nyalakan suara'}>
            {soundOn ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      <main className="app-main" key={tab}>
        {tab === 'home' && (
          <Home
            account={account}
            onNavigate={navigate}
            onContinueReading={continueReading}
            lastStoryName={account.lastStoryName || 'Kisah Nabi Adam AS'}
          />
        )}
        {tab === 'kisah' && (
          <Book
            onEarnXp={awardXp}
            readStories={account.readStories || []}
            onStoryRead={handleStoryActivity}
            lastStoryId={account.lastStoryId || 1}
            openStoryRequest={pendingStory}
            onOpenStoryHandled={() => setPendingStory(null)}
          />
        )}
        {tab === 'quiz' && <Quiz onEarnXp={awardXp} userXp={account.xp || 0} />}
        {tab === 'hafalan' && <Hafalan account={account} onAmal={handleAmal} onEarnXp={awardXp} onOpenGame={openArbainGame} />}
        {tab === 'video' && <Video onEarnXp={awardXp} />}
        {tab === 'games' && <Arcade onEarnXp={awardXp} initialGame={pendingGame} />}
        {tab === 'profil' && (
          <Profile
            account={account}
            accounts={accounts}
            onUpdateAccount={updateAccount}
            onAdminUpdateAccount={adminUpdateAccount}
            onSwitchAccount={switchAccount}
            onDeleteAccount={deleteAccount}
            onCreateAccount={createFromProfile}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              type="button"
              key={item.id}
              className={`nav-item${active ? ' active' : ''}`}
              onClick={() => { navigate(item.id); audio.pop(); }}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-emoji" aria-hidden="true">{item.emoji}</span>
              <span className="nav-label">{item.label}</span>
              {active && <span className="nav-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
