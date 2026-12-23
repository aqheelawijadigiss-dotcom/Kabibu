import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import Arbain from './Arbain.jsx';
import { audio, speak, stopSpeaking } from '../audio.js';

const TABS = [
  { id: 'surat', label: '📖 Surat Pendek' },
  { id: 'doa', label: '🤲 Doa Harian' },
  { id: 'dzikir', label: '📿 Dzikir Digital' },
  { id: 'asmaul', label: '🌟 Asmaul Husna' },
  { id: 'arbain', label: '📜 Hadits Arbain' },
];

const DOA_CATEGORIES = [
  { id: 'all', label: '🌟 Semua Doa' },
  { id: 'makan', label: '🍔 Makan' },
  { id: 'tidur', label: '🛏️ Tidur' },
  { id: 'ortu', label: '👨‍👩‍👧 Orang Tua' },
  { id: 'masjid', label: '🕌 Masjid' },
  { id: 'harian', label: '🌤️ Harian' },
];

const LOCAL_SURAHS = data.Ul;

function buildSurah(quranData, meta) {
  if (!meta) return null;
  const raw = quranData?.[meta.id];
  if (!Array.isArray(raw)) return null;
  return {
    id: meta.id,
    name: `${meta.name} (${meta.translation})`,
    arabicName: meta.arabicName,
    numberOfAyat: meta.numberOfAyat,
    place: meta.place,
    translation: meta.translation,
    verses: raw.map(([number, arabic, latin, translation]) => ({
      number,
      arabic,
      latin,
      translation,
    })),
  };
}

function SurahView({ account, onAmal, onEarnXp }) {
  const [selectedId, setSelectedId] = useState(1);
  const [query, setQuery] = useState('');
  const [surah, setSurah] = useState(LOCAL_SURAHS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showTajwid, setShowTajwid] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [quranData, setQuranData] = useState(null);
  const [quranError, setQuranError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);
  const listRef = useRef(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.Bc.filter((s) => !q || String(s.id) === q || s.name.toLowerCase().includes(q) || s.translation.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    setQuranError('');
    import('../data/quran.json')
      .then((mod) => {
        if (!cancelled) setQuranData(mod.default || mod);
      })
      .catch(() => {
        if (!cancelled) setQuranError('Data Al-Quran tidak dapat dimuat. Muat ulang halaman lalu coba lagi.');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const meta = data.Bc.find((s) => s.id === selectedId);
    if (quranData) {
      const built = buildSurah(quranData, meta);
      if (built) {
        setSurah(built);
        setError('');
        setLoading(false);
      } else {
        setSurah(null);
        setError('Surah tidak ditemukan dalam data Al-Quran.');
        setLoading(false);
      }
      return;
    }
    setLoading(!quranError);
  }, [selectedId, quranData, quranError]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlaying(false);
    setProgress(0);
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, [selectedId]);

  const selectSurah = (id) => {
    audio.pop();
    setSelectedId(id);
  };

  const toggleMurottal = () => {
    if (audioRef.current) {
      if (playing) audioRef.current.pause();
      else audioRef.current.play().catch(() => setPlaying(false));
      setPlaying((p) => !p);
      return;
    }
    const num = String(selectedId).padStart(3, '0');
    const el = new Audio(`https://openaudio.equran.id/public/audio/Misyari-Rasyid-Al-Afasi/${num}.mp3`);
    el.volume = 0.85;
    audioRef.current = el;
    el.addEventListener('timeupdate', () => {
      if (el.duration) setProgress((el.currentTime / el.duration) * 100);
    });
    el.addEventListener('ended', () => {
      setPlaying(false);
      setProgress(0);
      onEarnXp(15, `Sobat Pentadabbur Surah ${surah?.name || ''}`.trim());
      audio.success();
    });
    el.play()
      .then(() => { setPlaying(true); audio.success(); })
      .catch(() => {
        el.src = `https://server8.mp3quran.net/afs/${num}.mp3`;
        el.play().then(() => setPlaying(true)).catch(() => {
          setPlaying(false);
          setError('Audio murottal tidak dapat diputar. Periksa koneksi internet Anda.');
        });
      });
    setPlaying(true);
  };

  const tadarusDone = (account.tadarusList || []).includes(selectedId);
  const hafalanDone = (account.hafalanList || []).includes(selectedId);
  const meta = data.Bc.find((s) => s.id === selectedId);
  const isLocal = LOCAL_SURAHS.some((s) => s.id === selectedId);
  const goSurah = (delta) => {
    const nextId = Math.min(114, Math.max(1, selectedId + delta));
    if (nextId !== selectedId) selectSurah(nextId);
  };

  return (
    <div className="hafalan-grid">
      <aside className="surah-side panel">
        <h3>AL-QURAN LENGKAP • 114 SURAH • 30 JUZ</h3>
        <p className="surah-side-note">Teks Al-Quran dan terjemahan tersimpan di aplikasi, bisa dibaca tanpa internet.</p>
        <div className="search-box compact">
          <span aria-hidden="true">🔍</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor/nama surah..."
            aria-label="Cari surah"
          />
        </div>
        <div className="surah-list" ref={listRef}>
          {list.length === 0 && <p className="empty-note">Surah tidak ditemukan</p>}
          {list.map((m) => (
            <button
              type="button"
              key={m.id}
              className={`surah-item${m.id === selectedId ? ' active' : ''}${(account.tadarusList || []).includes(m.id) ? ' done' : ''}`}
              onClick={() => selectSurah(m.id)}
            >
              <span className="surah-num">{m.id}</span>
              <span className="surah-info">
                <strong>{m.name}</strong>
                <small>{m.numberOfAyat} Ayat • {LOCAL_SURAHS.find((s) => s.id === m.id)?.place || m.place}</small>
              </span>
              <span className="surah-arabic">{m.arabicName}</span>
            </button>
          ))}
        </div>
      </aside>

      <section className="surah-detail panel">
        {loading && (
          <div className="surah-loading">
            <span className="spinner" aria-hidden="true" />
            <h3>Memuat Kalam Allah...</h3>
            <p>Menyiapkan teks Al-Quran lengkap dari data aplikasi</p>
          </div>
        )}

        {!loading && (error || quranError) && !surah && (
          <div className="surah-loading">
            <span className="surah-error-icon" aria-hidden="true">📡</span>
            <h3>Gagal Memuat Surah</h3>
            <p>{error || quranError}</p>
            <button type="button" className="btn-outline-emerald" onClick={() => window.location.reload()}>
              Muat Ulang Halaman
            </button>
          </div>
        )}

        {!loading && surah && (
          <>
            <div className="surah-head">
              <div>
                <h2>{surah.name}</h2>
                <span className="surah-sub">{(meta?.place || surah.place || 'Mekah').toUpperCase()} • {surah.numberOfAyat} AYAT • <em className={showTajwid ? 'gold' : ''}>{showTajwid ? 'TAJWID AKTIF' : 'TAJWID NONAKTIF'}</em></span>
              </div>
              <button type="button" className="btn-outline-emerald small" onClick={() => setShowTranslation((v) => !v)}>
                {showTranslation ? '🙈 Arti Sembunyikan' : '👁️ Arti Tampil'}
              </button>
            </div>

            <div className="murottal-card">
              <button type="button" className="play-circle" onClick={toggleMurottal} aria-label={playing ? 'Jeda tilawah' : 'Putar murottal'}>
                {playing ? '❚❚' : '▶'}
              </button>
              <div className="murottal-info">
                <strong>Murottal Syekh Mishary Al-Afasy</strong>
                <small>{playing ? 'Sedang melantunkan tilawah... 🎧' : 'Siap diputar jernih • Audio Online'}</small>
                <div className="murottal-progress"><span style={{ width: `${progress}%` }} /></div>
              </div>
              <span className="murottal-pct">{Math.round(progress)}% SELESAI</span>
            </div>

            <div className="bismillah-banner">
              <p className="arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
              <p>Dengan nama Allah Yang Maha Pengasih, Maha Penyayang</p>
            </div>

            {isLocal && (
              <p className="api-note">Surah pendek pilihan dengan audio murottal online. Teks tetap bisa dibaca saat offline.</p>
            )}

            <div className="verse-list">
              {surah.verses.map((v) => (
                <article className="verse-card" key={v.number}>
                  <div className="verse-top">
                    <span className="verse-number">{v.number}</span>
                    <button
                      type="button"
                      className="speak-btn"
                      title="Dengar Lafadz"
                      aria-label={`Dengar ayat ${v.number}`}
                      onClick={() => speak(v.arabic, 'ar-SA')}
                    >
                      🔊
                    </button>
                  </div>
                  <p className="verse-arabic">{v.arabic}</p>
                  {showTajwid && <p className="verse-latin">{v.latin}</p>}
                  {showTranslation && <p className="verse-translation">{v.translation}</p>}
                </article>
              ))}
            </div>

            <div className="surah-nav-row">
              <button type="button" className="btn-soft" onClick={() => goSurah(-1)} disabled={selectedId <= 1}>← Surah Sebelumnya</button>
              <button type="button" className="btn-soft" onClick={() => goSurah(1)} disabled={selectedId >= 114}>Surah Berikutnya →</button>
            </div>

            <div className="amal-card">
              <div>
                <strong>📖 Progres Amal Al-Quran</strong>
                <p>Pilih tadarus (membaca) dan/atau menghafal surat ini!</p>
              </div>
              <div className="amal-actions">
                <button
                  type="button"
                  className={`amal-btn${tadarusDone ? ' done' : ''}`}
                  onClick={() => !tadarusDone && onAmal('tadarus', selectedId, 25)}
                >
                  {tadarusDone ? '📖 Tadarus Selesai ✓' : 'Selesai Tadarus (+25 XP)'}
                </button>
                <button
                  type="button"
                  className={`amal-btn hafal${hafalanDone ? ' done' : ''}`}
                  onClick={() => !hafalanDone && onAmal('hafalan', selectedId, 50)}
                >
                  {hafalanDone ? '👑 Hafalan Selesai ✓' : 'Selesai Hafal (+50 XP)'}
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function DoaView({ account, onDoaHafal, onEarnXp }) {
  const [category, setCategory] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [quizFeedback, setQuizFeedback] = useState('');

  const filtered = category === 'all' ? data.uA : data.uA.filter((d) => d.category === category);

  const startQuiz = (doa) => {
    const others = data.uA.filter((d) => d.id !== doa.id).sort(() => Math.random() - 0.5).slice(0, 2);
    const options = [doa, ...others].sort(() => Math.random() - 0.5);
    setQuiz({ doa, options });
    setQuizFeedback('');
    audio.pop();
  };

  const answerQuiz = (opt) => {
    if (quizFeedback) return;
    if (opt.id === quiz.doa.id) {
      setQuizFeedback('correct');
      audio.success();
      onEarnXp(10, 'Sobat Hafal Doa');
    } else {
      setQuizFeedback(`wrong:${opt.id}`);
      audio.failure();
    }
  };

  return (
    <div className="doa-wrap">
      <div className="chip-row">
        {DOA_CATEGORIES.map((c) => (
          <button type="button" key={c.id} className={`chip${category === c.id ? ' active' : ''}`} onClick={() => { setCategory(c.id); audio.pop(); }}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="doa-grid">
        {filtered.map((d) => {
          const opened = openId === d.id;
          const memorized = (account.doaHafalList || []).includes(d.id);
          return (
            <article className="doa-card panel" key={d.id}>
              <div className="doa-top">
                <span className="doa-cat">{d.category}</span>
                <span className="doa-id">Doa #{d.id}</span>
              </div>
              <h3>{d.title}</h3>
              <p className="doa-arabic">{d.arabic}</p>
              <p className="doa-latin">{d.latin}</p>

              {opened && (
                <div className="doa-meaning">
                  <p>{d.translation}</p>
                  <p className="doa-benefit"><strong>💡 Hikmah:</strong> {d.benefit}</p>
                </div>
              )}

              {quiz && quiz.doa.id === d.id && (
                <div className="doa-quiz">
                  <strong>Kuis / Uji Lisan</strong>
                  <p>Manakah lafadz Arab dari doa “{d.title}”?</p>
                  {quiz.options.map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      className={`doa-quiz-option${quizFeedback === 'correct' && opt.id === d.id ? ' correct' : ''}${quizFeedback === `wrong:${opt.id}` ? ' wrong' : ''}`}
                      onClick={() => answerQuiz(opt)}
                    >
                      {opt.arabic}
                    </button>
                  ))}
                  {quizFeedback === 'correct' && <p className="quiz-fb ok">🎉 Maa Syaa Allah, tepat! (+10 XP)</p>}
                  {quizFeedback.startsWith('wrong') && <p className="quiz-fb bad">Belum tepat, coba pilihan lainnya.</p>}
                </div>
              )}

              <div className="doa-actions">
                <button type="button" className="btn-soft" onClick={() => speak(`${d.title}. ${d.latin}. ${d.translation}`)}>
                  🔊 Dengarkan Pengucapan Doa
                </button>
                <button type="button" className="btn-soft" onClick={() => setOpenId(opened ? null : d.id)}>
                  {opened ? 'Sembunyikan Arti' : 'Tampil Arti'}
                </button>
                <button
                  type="button"
                  className={`btn-soft${memorized ? ' done' : ' gold'}`}
                  onClick={() => !memorized && onDoaHafal(d.id)}
                >
                  {memorized ? '✓ Selesai Hafal!' : 'Selesai Hafal! (+15 XP)'}
                </button>
                <button type="button" className="btn-soft" onClick={() => startQuiz(d)}>
                  {quiz && quiz.doa.id === d.id ? 'Ulangi Kuis' : 'Kuis / Uji Lisan'}
                </button>
              </div>
            </article>
          );
        })}
        {filtered.length === 0 && <p className="empty-note">Belum ada doa pada kategori ini.</p>}
      </div>
    </div>
  );
}

function DzikirView({ onEarnXp }) {
  const [selected, setSelected] = useState(0);
  const [counts, setCounts] = useState([0, 0, 0, 0]);
  const [target, setTarget] = useState(33);
  const [done, setDone] = useState(false);
  const phrase = data.Ar[selected];
  const count = counts[selected];

  const changePhrase = (i) => {
    setSelected(i);
    setDone(false);
    setCounts((c) => c.map((v, idx) => (idx === i ? v : v)));
    audio.pop();
  };

  const tap = () => {
    if (done) return;
    audio.tone(320 + (count % 5) * 20, 0.09, 'triangle', 0, 0.14);
    const next = count + 1;
    setCounts((c) => c.map((v, i) => (i === selected ? next : v)));
    if (next >= target) {
      setDone(true);
      audio.success();
      onEarnXp(20, 'Ahli Dzikir');
      setCounts((c) => c.map((v, i) => (i === selected ? 0 : v)));
    }
  };

  return (
    <div className="dzikir-grid">
      <div className="panel dzikir-picker">
        <h3>Pilih Kalimat Thayyibah:</h3>
        <div className="dzikir-list">
          {data.Ar.map((p, i) => (
            <button type="button" key={p.phrase} className={`dzikir-item${selected === i ? ' active' : ''}`} onClick={() => changePhrase(i)}>
              <span>{p.phrase}</span>
              <strong>{p.arabic}</strong>
            </button>
          ))}
        </div>
      </div>
      <div className="panel dzikir-counter">
        <span className="eyebrow">DZIKIR DIGITAL</span>
        <h3>{phrase.phrase}</h3>
        <p className="dzikir-arabic">{phrase.arabic}</p>
        <button type="button" className="tasbih-btn" onClick={tap} aria-label="Ketuk Tasbih">
          <span className="tasbih-count">{count}</span>
          <span>Ketuk Tasbih</span>
        </button>
        <div className="dzikir-progress"><span style={{ width: `${Math.min(100, (count / target) * 100)}%` }} /></div>
        <p className="muted">Target: {target} kali • Putaran selesai: {Math.floor(counts.reduce((a, b) => a + b, 0) / Math.max(1, target))}</p>
        <div className="target-row">
          <span>Target Repetisi:</span>
          {[33, 99, 100].map((t) => (
            <button type="button" key={t} className={target === t ? 'active' : ''} onClick={() => { setTarget(t); setDone(false); audio.pop(); }}>{t}x</button>
          ))}
        </div>
        {done && (
          <div className="dzikir-done">
            <p>✨ Alhamdulillah! Putaran dzikir selesai. +20 XP</p>
            <button type="button" className="btn-soft" onClick={() => { setDone(false); audio.pop(); }}>Ulangi Putaran</button>
          </div>
        )}
      </div>
    </div>
  );
}

function AsmaulView({ onEarnXp }) {
  const [query, setQuery] = useState('');
  const [game, setGame] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [used, setUsed] = useState([]);
  const names = data.ot;

  const filtered = names.filter((n) => !query.trim() || n.name.toLowerCase().includes(query.toLowerCase()) || n.meaning.toLowerCase().includes(query.toLowerCase()));

  const newCard = (asked = []) => {
    const pool = names.filter((n) => !asked.includes(n.name));
    const card = (pool.length ? pool : names)[Math.floor(Math.random() * (pool.length || names.length))];
    const others = names.filter((n) => n.name !== card.name).sort(() => Math.random() - 0.5).slice(0, 3);
    const options = [card.meaning, ...others.map((n) => n.meaning)].sort(() => Math.random() - 0.5);
    setGame({ card, options });
    setFeedback('');
    setUsed(pool.length ? [...asked, card.name] : [card.name]);
  };

  const openGame = () => {
    setScore(0);
    newCard([]);
    audio.pop();
  };

  const answer = (opt) => {
    if (feedback) return;
    if (opt === game.card.meaning) {
      setFeedback('ok');
      setScore((s) => s + 1);
      audio.success();
      onEarnXp(10, 'Bintang Asmaul Husna');
    } else {
      setFeedback('bad');
      audio.failure();
    }
  };

  return (
    <div className="asmaul-wrap">
      <div className="asmaul-top panel">
        <div>
          <span className="eyebrow">ASMAUL HUSNA</span>
          <h3>99 Nama Allah yang Indah</h3>
          <p>Kenali nama-nama agung Allah dan artinya. Pilih kartu untuk mendengar pelafalan, atau mainkan flashcard tebak arti!</p>
        </div>
        <button type="button" className="btn-amber" onClick={openGame}>🎴 Game Flashcard Tebak Asmaul Husna</button>
      </div>
      <div className="search-box">
        <span aria-hidden="true">🔍</span>
        <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari Nama Allah (cth: Rahim)..." aria-label="Cari Asmaul Husna" />
      </div>
      <div className="asmaul-grid">
        {filtered.map((n) => (
          <button type="button" className="asmaul-card panel" key={n.name} onClick={() => speak(n.arabic, 'ar-SA')}>
            <strong>{n.arabic}</strong>
            <h4>{n.name}</h4>
            <p>{n.meaning}</p>
            <span className="asmaul-speak">🔊 Dengarkan Suara</span>
          </button>
        ))}
        {filtered.length === 0 && <p className="empty-note">Nama tidak ditemukan. Coba kata kunci lain.</p>}
      </div>

      {game && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Flashcard Asmaul Husna">
          <div className="flashcard-modal">
            <div className="flashcard-head">
              <strong>FLASHCARD MODE ({score} Benar)</strong>
              <button type="button" onClick={() => { setGame(null); audio.pop(); }}>✕ Tutup Game</button>
            </div>
            <p className="flashcard-lafadz">Lafadz: <strong>{game.card.arabic}</strong> — {game.card.name}</p>
            <h3>Apa arti harfiah dari nama agung Allah di atas?</h3>
            <div className="flashcard-options">
              {game.options.map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => answer(opt)}
                  className={`${feedback && opt === game.card.meaning ? 'correct' : ''}${feedback === 'bad' && opt !== game.card.meaning ? ' dim' : ''}`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {feedback === 'ok' && <p className="quiz-fb ok">🎉 Benar! Maa Syaa Allah! (+10 XP)</p>}
            {feedback === 'bad' && <p className="quiz-fb bad">Belum tepat. Arti yang benar: <strong>{game.card.meaning}</strong></p>}
            {feedback && (
              <button type="button" className="btn-amber full" onClick={() => newCard(used)}>
                Lanjut Kartu Baru →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Hafalan({ account, onAmal, onEarnXp, onOpenGame }) {
  const [tab, setTab] = useState('surat');

  useEffect(() => () => stopSpeaking(), []);

  return (
    <div className="page hafalan-page">
      <div className="segment-tabs five">
        {TABS.map((t) => (
          <button type="button" key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => { setTab(t.id); audio.pop(); }}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'surat' && <SurahView account={account} onAmal={onAmal} onEarnXp={onEarnXp} />}
      {tab === 'doa' && (
        <DoaView
          account={account}
          onEarnXp={onEarnXp}
          onDoaHafal={(id) => onAmal('doa', id, 15)}
        />
      )}
      {tab === 'dzikir' && <DzikirView onEarnXp={onEarnXp} />}
      {tab === 'asmaul' && <AsmaulView onEarnXp={onEarnXp} />}
      {tab === 'arbain' && <Arbain account={account} onAmal={onAmal} onOpenGame={onOpenGame} />}
    </div>
  );
}
