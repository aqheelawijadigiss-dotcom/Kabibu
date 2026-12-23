import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import { KID_STORIES_1 } from '../data/kidStories1.js';
import { KID_STORIES_2 } from '../data/kidStories2.js';
import { audio } from '../audio.js';

const KID_STORIES = { ...KID_STORIES_1, ...KID_STORIES_2 };

const ANIMALS = ['🦁', '🐯', '🐘', '🦒', '🦓', '🐪', '🐑', '🐄'];
const YUNUS_LETTERS = [
  { char: 'L', arabic: 'لَا' },
  { char: 'I', arabic: 'إِلَٰهَ' },
  { char: 'L', arabic: 'إِلَّا' },
  { char: 'A', arabic: 'أَنْتَ' },
  { char: 'H', arabic: 'سُبْحَانَكَ' },
  { char: 'A', arabic: 'إِنِّي' },
];

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function freshAdventure(id) {
  return {
    nuh: { deck: shuffle([...ANIMALS, ...ANIMALS]), selected: [], matched: [] },
    ibrahim: {
      pillars: [
        { id: 'b1', name: 'Batu Hajar Aswad', placed: false, icon: '⬛' },
        { id: 'b2', name: 'Sutrah Emas', placed: false, icon: '🟨' },
        { id: 'b3', name: 'Rukun Yamani', placed: false, icon: '🟫' },
        { id: 'b4', name: 'Maqam Ibrahim', placed: false, icon: '🟡' },
      ],
    },
    musa: {
      parts: [
        { id: 1, name: 'Grip Atas', offset: 20, aligned: false },
        { id: 2, name: 'Penyambung Tengah', offset: -10, aligned: false },
        { id: 3, name: 'Ujung Bawah Pas', offset: 30, aligned: false },
      ],
      split: false,
    },
    yunus: {
      bubbles: [
        { id: 1, txt: 'Pikiran Cemas', popped: false },
        { id: 2, txt: 'Ombak Gelap', popped: false },
        { id: 3, txt: 'Ketakutan', popped: false },
      ],
      letters: YUNUS_LETTERS.map((l) => ({ ...l, typed: false })),
    },
  };
}

function NuhGame({ state, setState, onClaim }) {
  const { deck, selected, matched } = state;
  const clickCard = (index) => {
    if (matched.includes(deck[index]) || selected.includes(index)) return;
    audio.pop();
    if (selected.length === 0) {
      setState((s) => ({ ...s, selected: [index] }));
      return;
    }
    const first = selected[0];
    if (deck[first] === deck[index]) {
      const nextMatched = [...matched, deck[index]];
      setState((s) => ({ ...s, selected: [], matched: nextMatched }));
      audio.sparkle();
    } else {
      setState((s) => ({ ...s, selected: [index] }));
      audio.tone(220, 0.12, 'triangle');
    }
  };
  const complete = matched.length === ANIMALS.length;

  return (
    <div className="adventure-stage">
      <div className="stage-head">
        <h2>Menyisir Pasangan Satwa Bahtera</h2>
        <p>Bantu Nabi Nuh AS mengelompokkan hewan-hewan berpasangan jantan dan betina sebelum air bah meluncur! Klik hewan yang serupa di bawah untuk memasukannya ke kapal penyelamat kita.</p>
      </div>
      <div className="nuh-ship">
        <div className="nuh-ship-title">🚢 Bahtera Penyelamatan ({matched.length} Hewan Masuk)</div>
        <div className="nuh-ship-slots">
          {matched.length === 0 ? (
            <span className="muted">Kosong. Pasangkan hewan di atas!</span>
          ) : (
            matched.map((animal) => <span key={animal} className="matched-animal">{animal}</span>)
          )}
        </div>
      </div>
      <div className="animal-grid">
        {deck.map((animal, i) => {
          const isMatched = matched.includes(animal);
          return (
            <button
              type="button"
              key={`${animal}-${i}`}
              className={`animal-card${isMatched ? ' matched' : ''}${selected.includes(i) ? ' selected' : ''}`}
              disabled={isMatched}
              onClick={() => clickCard(i)}
              aria-label={`Kartu hewan ${animal}`}
            >
              {isMatched ? '✓' : animal}
            </button>
          );
        })}
      </div>
      {complete && (
        <div className="claim-row">
          <button type="button" className="btn-emerald-full bounce" onClick={onClaim}>
            Kapal Nabi Nuh Berlayar Sempurna! Klaim +120 XP 🌟
          </button>
        </div>
      )}
    </div>
  );
}

function IbrahimGame({ state, setState, onClaim }) {
  const place = (id) => {
    audio.pop();
    setState((s) => {
      const pillars = s.pillars.map((p) => (p.id === id ? { ...p, placed: true } : p));
      if (pillars.every((p) => p.placed)) audio.success();
      return { ...s, pillars };
    });
  };
  const complete = state.pillars.every((p) => p.placed);
  return (
    <div className="adventure-stage">
      <div className="stage-head">
        <h2>Menyusun Pilar Suci Ka'bah</h2>
        <p>Nabi Ibrahim dan Nabi Ismail mendirikan pondasi Ka'bah tertinggi. Letakkan pilar mulia utama dengan mengklik pilar-pilar di bawah!</p>
      </div>
      <div className="kaaba-stage">
        <div className="kaaba-build">
          <div className="kaaba-cube">🕋</div>
          <div className="kaaba-base">
            {state.pillars.map((p) => (
              <span key={p.id} className={`kaaba-pillar${p.placed ? ' placed' : ''}`}>{p.placed ? '🧱' : '·'}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="pillar-grid">
        {state.pillars.map((p) => (
          <button
            type="button"
            key={p.id}
            className={`pillar-card${p.placed ? ' placed' : ''}`}
            disabled={p.placed}
            onClick={() => place(p.id)}
          >
            <span className="pillar-icon">{p.placed ? '🕋' : p.icon}</span>
            <span>{p.name}</span>
            <small>{p.placed ? 'TERPASANG' : 'KLIK LETAKAN'}</small>
          </button>
        ))}
      </div>
      {complete && (
        <div className="claim-row">
          <button type="button" className="btn-emerald-full bounce" onClick={onClaim}>
            Baitullah Selesai Didirikan! Klaim +120 XP 🌟
          </button>
        </div>
      )}
    </div>
  );
}

function MusaGame({ state, setState, onClaim }) {
  const rotate = (id) => {
    audio.pop();
    setState((s) => {
      const parts = s.parts.map((p) => {
        if (p.id !== id) return p;
        if (p.offset === 0) return { ...p, offset: 30, aligned: false };
        // Putar 20 derajat ke arah 0, lalu snap ke 0 bila selisihnya <= 10 derajat.
        // Sudut -10 ikut memutar ke +10 agar game selalu bisa diselesaikan.
        const raw = p.offset > 0 ? p.offset - 20 : p.offset + 20;
        const aligned = Math.abs(raw) <= 10;
        return { ...p, offset: aligned ? 0 : raw, aligned };
      });
      const split = parts.every((p) => p.offset === 0);
      if (split && !s.split) audio.water();
      return { ...s, parts, split };
    });
  };
  return (
    <div className="adventure-stage">
      <div className="stage-head">
        <h2>Penyatuan Alur Tongkat Mukjizat</h2>
        <p>Sentak keselarasan pilar tongkat mukjizat Nabi Musa AS yang terfragmentasi. Selaraskan ketiganya agar tegak lurus (0 derajat) demi membelah samudera!</p>
      </div>
      <div className="musa-stage">
        <div className="musa-sea">🌊 🌊 🌊</div>
        <div className={`musa-staff${state.split ? ' split' : ''}`}>
          {state.parts.map((p) => (
            <div
              key={p.id}
              className={`staff-segment${p.aligned ? ' aligned' : ''}`}
              style={{ transform: `rotate(${p.offset}deg)` }}
              title={`${p.name}: ${p.offset}°`}
            />
          ))}
        </div>
        {state.split && <div className="musa-path">🚶‍♂️ 🚶‍♀️ 🚶‍♂️</div>}
      </div>
      <div className="musa-controls">
        {state.parts.map((p) => (
          <div className="musa-control" key={p.id}>
            <span>{p.name} {p.aligned ? '⚡' : ''}</span>
            <button type="button" onClick={() => rotate(p.id)}>Putar ({p.offset}°)</button>
          </div>
        ))}
      </div>
      {state.split && (
        <div className="claim-row">
          <p className="success-note">Maa Syaa Allah! Samudera Merah Terbelah Menyelamatkan Bani Israil!</p>
          <button type="button" className="btn-emerald-full bounce" onClick={onClaim}>
            Klaim XP Keberhasilan +120 XP 🌟
          </button>
        </div>
      )}
    </div>
  );
}

function YunusGame({ state, setState, onClaim }) {
  const popBubble = (id) => {
    audio.water();
    setState((s) => ({ ...s, bubbles: s.bubbles.map((b) => (b.id === id ? { ...b, popped: true } : b)) }));
  };
  const typeLetter = (idx) => {
    if (!state.bubbles.every((b) => b.popped)) {
      audio.failure();
      return;
    }
    audio.pop();
    setState((s) => ({ ...s, letters: s.letters.map((l, i) => (i === idx ? { ...l, typed: true } : l)) }));
  };
  const bubblesDone = state.bubbles.every((b) => b.popped);
  const lettersDone = state.letters.every((l) => l.typed);
  const typedWord = state.letters.filter((l) => l.typed).map((l) => l.char).join('');

  return (
    <div className="adventure-stage">
      <div className="stage-head">
        <h2>Melarutkan Gelap di Perut Paus</h2>
        <p>Nabi Yunus AS dilingkupi kegelapan perut ikan paus. Pecahkan awan kecemasan di bawah dengan mengklik gelembung tersebut, lalu ucapkan tasbih ketauhidan!</p>
      </div>
      <div className="yunus-sea">
        <div className="yunus-whale" aria-hidden="true">🐋</div>
        <div className="bubble-row">
          {state.bubbles.map((b) => (
            <button
              type="button"
              key={b.id}
              className={`bubble${b.popped ? ' popped' : ''}`}
              onClick={() => !b.popped && popBubble(b.id)}
              disabled={b.popped}
            >
              {b.popped ? '✨' : '🫧'} {b.txt}
            </button>
          ))}
        </div>
        <p className="yunus-hint">{bubblesDone ? 'Alhamdulillah! Sekarang ketuk huruf tasbih di bawah.' : 'Ketuk ketiga gelembung untuk membuka lafadz munajat.'}</p>
      </div>
      <div className="yunus-panel">
        <p className="yunus-arabic">لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ</p>
        <div className="yunus-letters">
          {state.letters.map((l, i) => (
            <button
              type="button"
              key={i}
              className={`letter-chip${l.typed ? ' typed' : ''}`}
              onClick={() => typeLetter(i)}
              disabled={l.typed || !bubblesDone}
              title={l.arabic}
            >
              <span>{l.char}</span>
              <small>{l.typed ? l.arabic : '•'}</small>
            </button>
          ))}
        </div>
        <p className="typed-word">{typedWord ? `Kamu mengucapkan: ${typedWord}` : 'Susun huruf: L - I - L - A - H - A'}</p>
      </div>
      {lettersDone && (
        <div className="claim-row">
          <button type="button" className="btn-emerald-full bounce" onClick={onClaim}>
            Tasbih Selesai! Paus Memuntahkan Yunus di Pantai! +120 XP 🌟
          </button>
        </div>
      )}
    </div>
  );
}

function StoryModal({ story, onClose, onComplete, isRead }) {
  const [tab, setTab] = useState('about');
  const closeBtn = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setTab('about');
    closeBtn.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [story.id]);

  const tabs = [
    { id: 'about', label: '📖 Kisah' },
    { id: 'miracles', label: '⚡ Mukjizat' },
    { id: 'timeline', label: '⏳ Riwayat' },
    { id: 'lessons', label: '🌟 Hikmah & Ayat' },
  ];

  return (
    <div className="modal-backdrop story-backdrop" role="dialog" aria-modal="true" aria-label={`Kisah Nabi ${story.name}`} onClick={onClose}>
      <div className="story-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="story-close" onClick={onClose} ref={closeBtn} aria-label="Tutup lembaran">✕</button>
        <div className="story-head">
          <div className="story-arabic">{story.arabicName}</div>
          <h2>Nabi {story.name}</h2>
          <p className="story-title">{story.title}</p>
          <div className="story-meta">
            <span>📅 ERA: {story.era}</span>
            <span>📍 LOKASI: {story.location}</span>
          </div>
        </div>
        <div className="story-tabs" role="tablist">
          {tabs.map((t) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              key={t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => { setTab(t.id); audio.pop(); }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="story-body">
          {tab === 'about' && (
            <>
              {KID_STORIES[story.id] ? (
                <div className="kid-story">
                  <h4 className="section-label">📚 Cerita Mudah Dipahami</h4>
                  <p className="kid-story-intro">Dibaca santai, bahasanya sederhana untuk anak dan remaja.</p>
                  {KID_STORIES[story.id].map((section, i) => (
                    <div className="kid-story-block" key={i}>
                      <span className="kid-num" aria-hidden="true">{i + 1}</span>
                      <div>
                        <h5>{section.title}</h5>
                        <p>{section.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
              <details className="story-deep">
                <summary>Buka Catatan Sirah Lengkap</summary>
                <div className="summary-box">
                  <h4><span aria-hidden="true">✨</span> Ringkasan Sirah</h4>
                  <p>{story.summary}</p>
                </div>
                <h4 className="section-label">Rincian Narasi Perjalanan</h4>
                <p className="story-description">{story.description}</p>
              </details>
            </>
          )}
          {tab === 'miracles' && (
            <>
              <h4 className="section-label">Daftar Mukjizat Luar Biasa</h4>
              <div className="miracle-list">
                {story.miracles.map((m, i) => (
                  <div className="miracle-card" key={i}>
                    <span className="miracle-icon" aria-hidden="true">{['✨', '🌟', '💫', '⭐'][i % 4]}</span>
                    <div>
                      <h5>{m.title}</h5>
                      <p>{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === 'timeline' && (
            <>
              <h4 className="section-label">Garis Waktu Peristiwa Utama</h4>
              <div className="timeline">
                {story.timeline.map((t, i) => (
                  <div className="timeline-item" key={i}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <div>
                      <span className="timeline-age">{t.age}</span>
                      <h5>{t.title}</h5>
                      <p>{t.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {tab === 'lessons' && (
            <>
              <h4 className="section-label">Pelajaran Moral (Ibrah)</h4>
              <ul className="lesson-list">
                {story.moralLessons.map((l, i) => (
                  <li key={i}><span aria-hidden="true">🌟</span><span>{l}</span></li>
                ))}
              </ul>
              <div className="verse-box">
                <span className="verse-kicker">🕊️ Qalam Allah</span>
                <p className="verse-arabic">“{story.quranVerses.verse}”</p>
                <p className="verse-translation">{story.quranVerses.translation}</p>
                <p className="verse-source">— {story.quranVerses.source}</p>
              </div>
              <h4 className="section-label">Fakta Unik &amp; Menarik</h4>
              <ul className="trivia-list">
                {story.trivia.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="story-footer">
          <div>
            <strong>Khatam Belajar Kisah Ini?</strong>
            <p>Beri asupan ilmu ke hati dan jemput bonus kemandirian Berkah!</p>
          </div>
          <button
            type="button"
            className={`story-complete${isRead ? ' read' : ''}`}
            onClick={() => onComplete(story)}
          >
            {isRead ? '✓ Sudah Membaca' : '🎖️ Selesai Membaca (+75 XP)'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Book({ onEarnXp, readStories, onStoryRead, lastStoryId, openStoryRequest, onOpenStoryHandled }) {
  const [tab, setTab] = useState('interactive');
  const [advId, setAdvId] = useState(null);
  const [adventure, setAdventure] = useState(null);
  const [search, setSearch] = useState('');
  const [openStory, setOpenStory] = useState(null);
  const [lastStory, setLastStory] = useState(null);

  useEffect(() => {
    if (openStoryRequest && typeof openStoryRequest.id === 'number') {
      const story = data.iA.find((s) => s.id === openStoryRequest.id) || data.iA[0];
      setTab('encyclopedia');
      setOpenStory(story);
      setLastStory(story);
      onStoryRead(story.id, `Kisah Nabi ${story.name}`, false);
      onOpenStoryHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openStoryRequest]);

  const openAdventure = (id) => {
    audio.pop();
    setAdvId(id);
    setAdventure(freshAdventure(id));
  };

  const claimAdventure = () => {
    if (!advId) return;
    onEarnXp(120, `Sobat Sirah ${advId.toUpperCase()}`);
    const story = { nuh: 3, ibrahim: 6, musa: 14, yunus: 21 }[advId];
    if (story) {
      const found = data.iA.find((s) => s.id === story);
      if (found) onStoryRead(found.id, `Kisah Nabi ${found.name}`, true);
    }
    audio.success();
    setAdvId(null);
    setAdventure(null);
    setTab('interactive');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.iA;
    return data.iA.filter((s) =>
      [s.name, s.title, s.era, s.location, s.summary, s.arabicName, ...s.miracles.map((m) => m.title)]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [search]);

  const completeStory = (story) => {
    const already = (readStories || []).includes(story.id);
    if (!already) onEarnXp(75, null);
    onStoryRead(story.id, `Kisah Nabi ${story.name}`, true);
    audio.success();
  };

  const viewStory = (story) => {
    audio.pop();
    setOpenStory(story);
    setLastStory(story);
    onStoryRead(story.id, `Kisah Nabi ${story.name}`, false);
  };

  const activeMeta = data.hb.find((h) => h.id === advId);

  return (
    <div className="page book-page">
      {advId && activeMeta ? (
        <div className="adventure-view">
          <div className="adventure-banner" style={{ background: 'linear-gradient(135deg,#4c6043,#2f3f2a)' }}>
            <div>
              <span className="adventure-kicker">Petualangan {activeMeta.prophet}</span>
              <h1>{activeMeta.title}</h1>
              <p>{activeMeta.description}</p>
            </div>
            <button type="button" className="btn-ghost-light" onClick={() => { setAdvId(null); setAdventure(null); audio.pop(); }}>
              ← Kembali
            </button>
          </div>
          {adventure && advId === 'nuh' && <NuhGame state={adventure.nuh} setState={(fn) => setAdventure((a) => ({ ...a, nuh: typeof fn === 'function' ? fn(a.nuh) : fn }))} onClaim={claimAdventure} />}
          {adventure && advId === 'ibrahim' && <IbrahimGame state={adventure.ibrahim} setState={(fn) => setAdventure((a) => ({ ...a, ibrahim: typeof fn === 'function' ? fn(a.ibrahim) : fn }))} onClaim={claimAdventure} />}
          {adventure && advId === 'musa' && <MusaGame state={adventure.musa} setState={(fn) => setAdventure((a) => ({ ...a, musa: typeof fn === 'function' ? fn(a.musa) : fn }))} onClaim={claimAdventure} />}
          {adventure && advId === 'yunus' && <YunusGame state={adventure.yunus} setState={(fn) => setAdventure((a) => ({ ...a, yunus: typeof fn === 'function' ? fn(a.yunus) : fn }))} onClaim={claimAdventure} />}
        </div>
      ) : (
        <>
          <div className="page-heading">
            <span className="page-icon" aria-hidden="true">📖</span>
            <h1>Buku Kisah Hikmah</h1>
            <p>Baca kisah 25 nabi dengan bahasa yang mudah dipahami, lengkap, dan menyenangkan untuk anak dan remaja.</p>
          </div>

          <div className="segment-tabs">
            <button type="button" className={tab === 'interactive' ? 'active' : ''} onClick={() => { setTab('interactive'); audio.pop(); }}>
              🎮 Petualangan Interaktif ({data.hb.length})
            </button>
            <button type="button" className={tab === 'encyclopedia' ? 'active' : ''} onClick={() => { setTab('encyclopedia'); audio.pop(); }}>
              📜 Buku Lengkap 25 Nabi
            </button>
          </div>

          {tab === 'interactive' && (
            <div className="adventure-grid">
              {data.hb.map((h) => (
                <button type="button" key={h.id} className="adventure-card" onClick={() => openAdventure(h.id)}>
                  <span className="adventure-prophet">{h.prophet.toUpperCase()}</span>
                  <h3>{h.title}</h3>
                  <p>{h.description}</p>
                  <div className="adventure-foot">
                    <span className="adventure-sub">{h.subtitle}</span>
                    <span className="jelajah">JELAJAH →</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {tab === 'encyclopedia' && (
            <>
              <div className="search-box">
                <span aria-hidden="true">🔍</span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nabi, lokasi, mukjizat (cth: Adam, Makkah, Tongkat)..."
                  aria-label="Cari nabi"
                />
                {search && <button type="button" onClick={() => setSearch('')}>Batal</button>}
              </div>
              {filtered.length === 0 ? (
                <p className="empty-note">Tidak ada kisah yang cocok. Coba kata kunci lain.</p>
              ) : (
                <div className="prophet-grid">
                  {filtered.map((s) => (
                    <button type="button" key={s.id} className="prophet-card" onClick={() => viewStory(s)}>
                      <span className="prophet-number">{s.id}</span>
                      {readStories?.includes(s.id) && <span className="read-check" title="Sudah dibaca">✓</span>}
                      <span className="prophet-arabic">{s.arabicName}</span>
                      <strong className="prophet-name">Nabi {s.name}</strong>
                      <span className="prophet-title">{s.title}</span>
                      <span className="prophet-location">📍 {s.location}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      {openStory && (
        <StoryModal
          story={openStory}
          onClose={() => setOpenStory(null)}
          onComplete={completeStory}
          isRead={(readStories || []).includes(openStory.id)}
        />
      )}
    </div>
  );
}
