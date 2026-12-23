import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import arbainHadiths from '../data/arbain.json';
import { AMAL_ITEMS, WUDU_STEPS, NABI_CLUES } from '../data/gameData.js';
import { audio } from '../audio.js';

const GAME_MENU = [
  { id: 'arbain', emoji: '📜', title: "Kuis Hadits Arba'in", desc: 'Tebak judul hadits atau lanjutan terjemahannya dari 42 hadits Arba\'in Nawawi.' },
  { id: 'hijaiyah', emoji: '🔠', title: 'Tebak Hijaiyah', desc: 'Melatih pendengaran vokal bunyi huruf Alif, Ba, Ta, Tsa dengan kuis tebaki.' },
  { id: 'memory', emoji: '🎴', title: 'Memori Card Nabi', desc: 'Sandingkan kartu bertuliskan nama-nama nabi agar tersambung tuntas.' },
  { id: 'maze', emoji: '🧭', title: 'Maze Menuju Masjid', desc: 'Bantu musafir cilik mengarungi labirin mengumpulkan amalan bintang menuju masjid.' },
  { id: 'catch', emoji: '⭐', title: 'Tangkap Bintang', desc: 'Geser wadah menangkap bintang pahala emas jatuh dan menepis abu badai rintangan.' },
  { id: 'rukun', emoji: '🕌', title: 'Kuis Rukun Iman & Islam', desc: 'Jawab kuis interaktif seru pilar rukun iman & islam untuk mengumpulkan piala.' },
  { id: 'asmaul', emoji: '👑', title: 'Sanding Arti Asmaul Husna', desc: 'Sandingkan nama indah Allah dengan arti maknanya agar hati bertaut ikhlas.' },
  { id: 'amal', emoji: '⚖️', title: 'Pilah Amal Shalih', desc: 'Tentukan apakah perbuatan itu amal baik atau bukan. Latih kepekaan hati dengan combo seru!' },
  { id: 'susun', emoji: '🧩', title: 'Susun Ayat Al-Quran', desc: 'Susun kata ayat pendek sesuai urutan yang benar. Ada terjemahannya sebagai petunjuk!' },
  { id: 'tebak', emoji: '🕵️', title: 'Tebak Nabi dari Petunjuk', desc: 'Buka petunjuk satu per satu, lalu tebak nama nabi yang dimaksud.' },
  { id: 'wudu', emoji: '💧', title: 'Urutkan Tata Cara Wudu', desc: 'Susun 9 langkah wudu dengan urutan yang benar. Teliti dan tenang, pasti bisa!' },
];

function GameTop({ title, desc, onBack, children }) {
  return (
    <div className="game-view">
      <div className="game-topbar">
        <button type="button" className="btn-outline-emerald small" onClick={onBack}>← Kembali Menu Game</button>
        <div>
          <h2>{title}</h2>
          <p>{desc}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function makeHijaiyahQuestion() {
  const answer = data.xn[Math.floor(Math.random() * data.xn.length)];
  const others = shuffle(data.xn.filter((x) => x.char !== answer.char)).slice(0, 3);
  return { answer, options: shuffle([answer, ...others]) };
}

function HijaiyahGame({ onEarnXp, onBack }) {
  const [q, setQ] = useState(makeHijaiyahQuestion);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(1);

  const play = () => {
    audio.init();
    audio.tone(q.answer.soundFreq, 0.5, 'sine', 0, 0.2);
    audio.tone(q.answer.soundFreq * 1.5, 0.35, 'sine', 0.12, 0.08);
  };

  const pick = (opt) => {
    if (picked) return;
    setPicked(opt.char);
    if (opt.char === q.answer.char) {
      setScore((s) => s + 1);
      audio.success();
      onEarnXp(10, 'Ahli Hijaiyah');
    } else {
      audio.failure();
    }
  };

  const next = () => {
    setQ(makeHijaiyahQuestion());
    setPicked(null);
    setRound((r) => r + 1);
    audio.pop();
  };

  return (
    <GameTop title="Tebak Huruf Hijaiyah" desc="Dengarkan bunyi hurufnya, lalu pilih huruf Hijaiyah yang tepat. Setiap jawaban benar memberi +10 XP!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Soal: {round}</span>
          <span>Skor: {score} Poin</span>
        </div>
        <p className="game-prompt">Huruf Hijaiyah manakah yang bernama <strong>{q.answer.name}</strong>?</p>
        <button type="button" className="btn-amber" onClick={play}>🔊 Bunyikan Suara Huruf</button>
        <div className="hijaiyah-options">
          {q.options.map((opt) => {
            let cls = '';
            if (picked) {
              if (opt.char === q.answer.char) cls = ' correct';
              else if (opt.char === picked) cls = ' wrong';
            }
            return (
              <button type="button" key={opt.char} className={`hijaiyah-option${cls}`} onClick={() => pick(opt)} disabled={!!picked}>
                <strong>{opt.char}</strong>
                <span>{opt.name}</span>
              </button>
            );
          })}
        </div>
        {picked && (
          <div className={`game-feedback ${picked === q.answer.char ? 'ok' : 'bad'}`}>
            {picked === q.answer.char ? '🎉 Benar! Ma Syaa Allah! (+10 XP)' : `Belum tepat. ${q.answer.name} ditulis ${q.answer.char}.`}
          </div>
        )}
        {picked && <button type="button" className="btn-emerald-full" onClick={next}>Lanjut Soal Baru →</button>}
      </div>
    </GameTop>
  );
}

const MEMORY_PAIRS = [
  { name: 'Nabi Adam', icon: '🌍' },
  { name: 'Nabi Nuh', icon: '🚢' },
  { name: 'Nabi Ibrahim', icon: '🕋' },
  { name: 'Nabi Musa', icon: '🌊' },
  { name: 'Nabi Isa', icon: '🕊️' },
  { name: 'Nabi Muhammad', icon: '🕌' },
];

function makeMemoryDeck() {
  return shuffle([...MEMORY_PAIRS, ...MEMORY_PAIRS].map((p, i) => ({ ...p, uid: `${p.name}-${i}` })));
}

function MemoryGame({ onEarnXp, onBack }) {
  const [deck, setDeck] = useState(makeMemoryDeck);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const flip = (card) => {
    if (locked || flipped.includes(card.uid) || matched.includes(card.name)) return;
    audio.pop();
    if (flipped.length === 0) {
      setFlipped([card.uid]);
      return;
    }
    const firstUid = flipped[0];
    const first = deck.find((c) => c.uid === firstUid);
    setFlipped([firstUid, card.uid]);
    setMoves((m) => m + 1);
    if (first.name === card.name) {
      const nextMatched = [...matched, card.name];
      setMatched(nextMatched);
      setFlipped([]);
      audio.sparkle();
      if (nextMatched.length === MEMORY_PAIRS.length) {
        setWon(true);
        audio.success();
        onEarnXp(60, 'Penjelajah Memori');
      }
    } else {
      setLocked(true);
      timerRef.current = setTimeout(() => {
        setFlipped([]);
        setLocked(false);
      }, 850);
    }
  };

  const restart = () => {
    clearTimeout(timerRef.current);
    setDeck(makeMemoryDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
    audio.pop();
  };

  return (
    <GameTop title="Memory Match Nabi" desc="Mencocokkan pasangan nama-nama nabi untuk melatih daya ingat anak-anak. Temukan semua pasangan untuk +60 XP!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Langkah: {moves}</span>
          <span>Pasangan: {matched.length} / {MEMORY_PAIRS.length}</span>
        </div>
        <div className="memory-grid">
          {deck.map((card) => {
            const show = flipped.includes(card.uid) || matched.includes(card.name);
            return (
              <button
                type="button"
                key={card.uid}
                className={`memory-card${show ? ' open' : ''}${matched.includes(card.name) ? ' matched' : ''}`}
                onClick={() => flip(card)}
                aria-label={show ? card.name : 'Kartu tertutup'}
              >
                {show ? (
                  <>
                    <span>{card.icon}</span>
                    <strong>{card.name}</strong>
                  </>
                ) : (
                  <span className="memory-back">✦</span>
                )}
              </button>
            );
          })}
        </div>
        {won && (
          <div className="game-win">
            <p>✓ Barakallah! Seluruh memori tersusun solid! (+60 XP)</p>
            <button type="button" className="btn-amber" onClick={restart}>Main Kembali</button>
          </div>
        )}
      </div>
    </GameTop>
  );
}

const MAZE = [
  'S*.#*..',
  '##*#.#.',
  '.*...*.',
  '.###*#.',
  '***#.*.',
  '#.####.',
  '..*..*G',
];

function MazeGame({ onEarnXp, onBack }) {
  const initialStars = useMemo(() => {
    const set = new Set();
    MAZE.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '*') set.add(`${r}-${c}`); }));
    return set;
  }, []);
  const totalStars = initialStars.size;
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const [collected, setCollected] = useState([]);
  const [won, setWon] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(true);

  const restart = () => {
    setPos({ r: 0, c: 0 });
    setCollected([]);
    setWon(false);
    setSeconds(0);
    setStarted(true);
    audio.pop();
  };

  useEffect(() => {
    if (!started || won) return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, won]);

  const move = (dr, dc) => {
    if (won) return;
    setPos((p) => {
      const nr = p.r + dr;
      const nc = p.c + dc;
      if (nr < 0 || nc < 0 || nr >= MAZE.length || nc >= MAZE[0].length) {
        audio.tick();
        return p;
      }
      if (MAZE[nr][nc] === '#') {
        audio.tick();
        return p;
      }
      const key = `${nr}-${nc}`;
      if (initialStars.has(key) && !collected.includes(key)) {
        setCollected((list) => [...list, key]);
        audio.sparkle();
      } else {
        audio.pop();
      }
      if (MAZE[nr][nc] === 'G') {
        setWon(true);
        audio.success();
        const starCount = collected.length + (initialStars.has(key) && !collected.includes(key) ? 1 : 0);
        onEarnXp(20 + starCount * 5, 'Sobat Musafir');
      }
      return { r: nr, c: nc };
    });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp') move(-1, 0);
      if (e.key === 'ArrowDown') move(1, 0);
      if (e.key === 'ArrowLeft') move(0, -1);
      if (e.key === 'ArrowRight') move(0, 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won, collected]);

  return (
    <GameTop title="Labirin Menuju Masjid" desc="Arahkan anak shalih memetik bintang amalan ketaatan sebelum menyentuh kubah emas Masjid!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>⭐ Bintang Amalan: {collected.length} / {totalStars}</span>
          <span>Waktu: {seconds} dtk</span>
        </div>
        <div className="maze-grid" role="grid" aria-label="Labirin menuju masjid">
          {MAZE.map((row, r) =>
            [...row].map((ch, c) => {
              const key = `${r}-${c}`;
              const isPlayer = pos.r === r && pos.c === c;
              const star = initialStars.has(key) && !collected.includes(key);
              return (
                <div key={key} className={`maze-cell${ch === '#' ? ' wall' : ' path'}${ch === 'G' ? ' goal' : ''}`}>
                  {isPlayer ? '🧒' : ch === 'G' ? '🕌' : star ? '⭐' : ''}
                </div>
              );
            }),
          )}
        </div>
        <div className="maze-pad">
          <button type="button" onClick={() => move(-1, 0)} aria-label="Geser Atas">▲</button>
          <div>
            <button type="button" onClick={() => move(0, -1)} aria-label="Geser Kiri">◀ Geser Kiri</button>
            <button type="button" onClick={() => move(0, 1)} aria-label="Geser Kanan">Geser Kanan ▶</button>
          </div>
          <button type="button" onClick={() => move(1, 0)} aria-label="Geser Bawah">▼</button>
        </div>
        {won && (
          <div className="game-win">
            <p>🎉 Barakallah! Kamu sampai di Masjid dengan {collected.length} Bintang Amalan! (+{20 + collected.length * 5} XP)</p>
            <button type="button" className="btn-amber" onClick={restart}>Main Lagi</button>
          </div>
        )}
      </div>
    </GameTop>
  );
}

function CatchGame({ onEarnXp, onBack }) {
  const DURATION = 25;
  const [running, setRunning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [timeLeft, setTimeLeft] = useState(DURATION);
  const [items, setItems] = useState([]);
  const [caught, setCaught] = useState(0);
  const [basket, setBasket] = useState(50);
  const [lastEarn, setLastEarn] = useState(0);
  const basketRef = useRef(50);
  const caughtRef = useRef(0);
  const arenaRef = useRef(null);
  const nextId = useRef(1);
  const ticks = useRef(0);
  const endedRef = useRef(false);

  const start = () => {
    setItems([]);
    setCaught(0);
    setTimeLeft(DURATION);
    setBasket(50);
    basketRef.current = 50;
    caughtRef.current = 0;
    nextId.current = 1;
    ticks.current = 0;
    endedRef.current = false;
    setEnded(false);
    setRunning(true);
    audio.pop();
  };

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      ticks.current += 1;
      setItems((prev) => {
        let next = prev.map((it) => ({ ...it, y: it.y + it.speed }));
        const kept = [];
        next.forEach((it) => {
          if (it.y >= 86 && it.y <= 100 && Math.abs(it.x - basketRef.current) <= 11) {
            if (it.type === 'star') {
              caughtRef.current += 1;
              setCaught(caughtRef.current);
              audio.pop();
            } else {
              caughtRef.current = Math.max(0, caughtRef.current - 1);
              setCaught(caughtRef.current);
              audio.failure();
            }
          } else if (it.y < 104) {
            kept.push(it);
          }
        });
        if (ticks.current % 7 === 0) {
          const isAsh = Math.random() < 0.32;
          kept.push({
            id: nextId.current++,
            x: 8 + Math.random() * 84,
            y: -6,
            speed: 2.1 + Math.random() * 1.5,
            type: isAsh ? 'ash' : 'star',
          });
        }
        next = kept;
        return next;
      });
    }, 70);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && timeLeft === 0 && !endedRef.current) {
      endedRef.current = true;
      setRunning(false);
      setEnded(true);
      const xp = caughtRef.current * 5 + 10;
      setLastEarn(xp);
      audio.success();
      onEarnXp(xp, 'Juara Gemintang');
    }
  }, [timeLeft, running, onEarnXp]);

  useEffect(() => {
    const onKey = (e) => {
      if (!running) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveBasket(-6);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveBasket(6);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const moveBasket = (delta) => {
    const next = Math.max(7, Math.min(93, basketRef.current + delta));
    basketRef.current = next;
    setBasket(next);
  };

  const onPointerMove = (e) => {
    if (!running || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const pct = Math.max(7, Math.min(93, ((clientX - rect.left) / rect.width) * 100));
    basketRef.current = pct;
    setBasket(pct);
  };

  return (
    <GameTop title="Tangkap Bintang" desc="Geser wadah menangkap bintang pahala emas yang jatuh dan tepis abu badai rintangan. Kumpulkan sebanyak mungkin dalam 25 detik!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>⭐ Bintang: {caught}</span>
          <span>⏱ Waktu: {timeLeft} dtk</span>
        </div>
        <div
          className="catch-arena"
          ref={arenaRef}
          onMouseMove={onPointerMove}
          onTouchMove={onPointerMove}
        >
          {items.map((it) => (
            <span
              key={it.id}
              className={`falling-item ${it.type}`}
              style={{ left: `${it.x}%`, top: `${it.y}%` }}
              aria-hidden="true"
            >
              {it.type === 'star' ? '⭐' : '💨'}
            </span>
          ))}
          <div className="basket" style={{ left: `${basket}%` }} aria-hidden="true">🧺</div>
          {!running && !ended && (
            <div className="catch-start">
              <span aria-hidden="true">🌟</span>
              <h3>Siap Menangkap Bintang?</h3>
              <p>Geser ke kiri dan kanan. Tangkap ⭐, hindari 💨!</p>
              <button type="button" className="btn-amber" onClick={start}>Mulai Tangkap Bintang</button>
            </div>
          )}
        </div>
        <div className="catch-controls">
          <button type="button" onClick={() => moveBasket(-9)} disabled={!running} aria-label="Geser kiri">◀ Geser Kiri</button>
          <button type="button" onClick={() => moveBasket(9)} disabled={!running} aria-label="Geser kanan">Geser Kanan ▶</button>
        </div>
        {ended && (
          <div className="game-win">
            <p>🎉 Selesai! Kamu menangkap {caught} bintang dan menabung +{lastEarn} XP!</p>
            <button type="button" className="btn-amber" onClick={start}>Main Kembali</button>
          </div>
        )}
      </div>
    </GameTop>
  );
}

function RukunGame({ onEarnXp, onBack }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const q = data.Kt[index];
  const letters = ['A', 'B', 'C', 'D'];

  const answer = (opt) => {
    if (selected) return;
    setSelected(opt);
    if (opt === q.correct) {
      setScore((s) => s + 1);
      audio.success();
      onEarnXp(15, 'Muazin Berilmu');
    } else {
      audio.failure();
    }
  };

  const next = () => {
    if (index + 1 < data.Kt.length) {
      setIndex((i) => i + 1);
      setSelected(null);
      audio.pop();
    } else {
      setDone(true);
      audio.sparkle();
      onEarnXp(20, 'Muazin Berilmu');
    }
  };

  const restart = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setDone(false);
    audio.pop();
  };

  if (done) {
    return (
      <GameTop title="Kuis Rukun Iman & Islam" desc="Alhamdulillah, kamu telah menyelesaikan semua soal rukun iman dan rukun Islam!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">🏆</span>
          <h3>Piala Terkumpul: {score} / {data.Kt.length} Poin</h3>
          <p>Skor: {score} Poin • Bonus +20 XP sudah masuk ke akunmu!</p>
          <button type="button" className="btn-amber" onClick={restart}>Main Kembali</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Kuis Rukun Iman & Islam" desc="Jawab kuis interaktif seru pilar rukun iman & rukun Islam untuk mengumpulkan piala." onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Soal: {index + 1} / {data.Kt.length}</span>
          <span>Piala Terkumpul: {score * 15} XP</span>
        </div>
        <h3 className="game-question">{q.q}</h3>
        <div className="quiz-options compact">
          {q.options.map((opt, i) => {
            let cls = '';
            if (selected) {
              if (opt === q.correct) cls = ' correct';
              else if (opt === selected) cls = ' wrong';
            }
            return (
              <button type="button" key={opt} className={`quiz-option${cls}`} disabled={!!selected} onClick={() => answer(opt)}>
                <span className="option-letter">{letters[i]}</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
        {selected && (
          <>
            <div className={`game-feedback ${selected === q.correct ? 'ok' : 'bad'}`}>
              {selected === q.correct ? '🌟 Maa Syaa Allah, jawaban tepat! (+15 XP)' : `Jawaban yang benar: ${q.correct}`}
            </div>
            <button type="button" className="btn-emerald-full" onClick={next}>
              {index + 1 === data.Kt.length ? 'Selesai & Ambil Piala' : 'Lanjut Kuis →'}
            </button>
          </>
        )}
      </div>
    </GameTop>
  );
}

function makeAsmaulRound() {
  return shuffle(data.ot).map((answer) => {
    const others = data.ot.filter((n) => n.name !== answer.name).sort(() => Math.random() - 0.5).slice(0, 3);
    return { answer, options: shuffle([answer, ...others]) };
  });
}

function AsmaulGame({ onEarnXp, onBack }) {
  const [rounds, setRounds] = useState(makeAsmaulRound);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const current = rounds[index];

  const answer = (opt) => {
    if (selected) return;
    setSelected(opt.name);
    if (opt.name === current.answer.name) {
      setScore((s) => s + 1);
      audio.success();
      onEarnXp(10, 'Sultan Asmaul Husna');
    } else {
      audio.failure();
    }
  };

  const next = () => {
    if (index + 1 < rounds.length) {
      setIndex((i) => i + 1);
      setSelected(null);
      audio.pop();
    } else {
      setDone(true);
      audio.sparkle();
      onEarnXp(20, 'Sultan Asmaul Husna');
    }
  };

  const restart = () => {
    setRounds(makeAsmaulRound());
    setIndex(0);
    setSelected(null);
    setScore(0);
    setDone(false);
    audio.pop();
  };

  if (done) {
    return (
      <GameTop title="Sanding Arti Asmaul Husna" desc="Masya Allah, hatimu makin mengenal nama-nama indah Allah!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">👑</span>
          <h3>Skor: {score} Poin</h3>
          <p>Kamu berhasil menjawab {score} dari {rounds.length} kartu. Bonus +20 XP sudah ditambahkan!</p>
          <button type="button" className="btn-amber" onClick={restart}>Main Kembali</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Sanding Arti Asmaul Husna" desc="Sandingkan nama indah Allah dengan arti maknanya agar hati bertaut ikhlas." onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Kartu: {index + 1} / {rounds.length}</span>
          <span>Skor: {score * 10} Poin</span>
        </div>
        <p className="asmaul-game-lafadz">Lafadz: <strong>{current.answer.arabic}</strong></p>
        <h3 className="game-question">Apakah arti harfiah dari nama <em>{current.answer.name}</em> di atas?</h3>
        <div className="asmaul-game-options">
          {current.options.map((opt) => {
            let cls = '';
            if (selected) {
              if (opt.name === current.answer.name) cls = ' correct';
              else if (opt.name === selected) cls = ' wrong';
            }
            return (
              <button type="button" key={opt.name} className={cls} disabled={!!selected} onClick={() => answer(opt)}>
                {opt.meaning}
              </button>
            );
          })}
        </div>
        {selected && (
          <>
            <div className={`game-feedback ${selected === current.answer.name ? 'ok' : 'bad'}`}>
              {selected === current.answer.name ? '🎉 Benar! Ma Sya Allah! (+10 XP)' : `Arti yang benar: ${current.answer.meaning}`}
            </div>
            <button type="button" className="btn-emerald-full" onClick={next}>
              {index + 1 === rounds.length ? 'Selesaikan Game' : 'Atribut Selanjutnya →'}
            </button>
          </>
        )}
      </div>
    </GameTop>
  );
}

const AYAT_POOL = data.Ul.flatMap((surah) =>
  surah.verses
    .map((v) => ({ surah: surah.name, ...v }))
    .filter((v) => {
      const words = v.arabic.trim().split(/\s+/);
      return words.length >= 3 && words.length <= 9;
    }),
);

function makeAyatPuzzle(avoidText = '') {
  const pool = AYAT_POOL.filter((v) => v.arabic !== avoidText);
  const verse = pool[Math.floor(Math.random() * pool.length)] || AYAT_POOL[0];
  const words = verse.arabic.trim().split(/\s+/).map((w, i) => ({ id: i, w }));
  return { verse, tokens: shuffle(words) };
}

function SusunAyatGame({ onEarnXp, onBack }) {
  const TOTAL = 5;
  const [round, setRound] = useState(1);
  const [puzzle, setPuzzle] = useState(() => makeAyatPuzzle());
  const [picked, setPicked] = useState([]);
  const [result, setResult] = useState(null);
  const [score, setScore] = useState(0);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState(false);

  const pickToken = (token) => {
    if (result) return;
    audio.pop();
    setPicked((prev) => (prev.some((p) => p.id === token.id) ? prev.filter((p) => p.id !== token.id) : [...prev, token]));
  };

  const check = () => {
    const ok = picked.length === puzzle.tokens.length && picked.every((t, i) => t.id === i);
    if (ok) {
      setResult('ok');
      setScore((s) => s + 1);
      setEarned((e) => e + 15);
      onEarnXp(15, 'Ahli Ayat');
      audio.success();
    } else {
      setResult('bad');
      audio.failure();
    }
  };

  const next = () => {
    if (round >= TOTAL) {
      setDone(true);
      audio.sparkle();
      return;
    }
    setPuzzle(makeAyatPuzzle(puzzle.verse.arabic));
    setPicked([]);
    setResult(null);
    setRound((r) => r + 1);
    audio.pop();
  };

  if (done) {
    return (
      <GameTop title="Susun Ayat Al-Quran" desc="Masya Allah, kamu sudah selesai menyusun ayat!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">🧩</span>
          <h3>Skor: {score} / {TOTAL} ayat benar</h3>
          <p>Kamu mengumpulkan +{earned} XP dari game ini.</p>
          <button type="button" className="btn-amber" onClick={() => { setRound(1); setPuzzle(makeAyatPuzzle()); setPicked([]); setResult(null); setScore(0); setEarned(0); setDone(false); audio.pop(); }}>Main Lagi</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Susun Ayat Al-Quran" desc="Ketuk kata-kata Arab di bawah sesuai urutan ayat. Gunakan arti ayat sebagai petunjuk!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Ayat: {round} / {TOTAL}</span>
          <span>Skor: {score} benar</span>
        </div>
        <p className="game-prompt">Susun ayat dari surah <strong>{puzzle.verse.surah}</strong>:</p>
        <div className="ayat-meaning">“{puzzle.verse.translation}”</div>
        <div className="ayat-answer-box">
          {picked.length === 0 ? (
            <span className="muted">Ketuk kata di bawah untuk mulai menyusun...</span>
          ) : (
            picked.map((t) => (
              <button type="button" key={t.id} className="word-tile picked" onClick={() => pickToken(t)} disabled={!!result}>{t.w}</button>
            ))
          )}
        </div>
        <div className="word-bank">
          {puzzle.tokens.map((t) => {
            const used = picked.some((p) => p.id === t.id);
            return (
              <button type="button" key={t.id} className={`word-tile${used ? ' used' : ''}`} onClick={() => pickToken(t)} disabled={used || !!result}>{t.w}</button>
            );
          })}
        </div>
        {result === 'ok' && <div className="game-feedback ok">🎉 Maa Syaa Allah! Susunan ayat tepat. (+15 XP)</div>}
        {result === 'bad' && <div className="game-feedback bad">Belum tepat. Perhatikan lagi urutan katanya, lalu coba susun ulang.</div>}
        {!result && (
          <button type="button" className="btn-emerald-full" onClick={check} disabled={picked.length !== puzzle.tokens.length}>Periksa Susunan</button>
        )}
        {result && (
          <button type="button" className="btn-emerald-full" onClick={next}>{round >= TOTAL ? 'Lihat Hasil' : result === 'bad' ? 'Coba Ayat Baru →' : 'Lanjut Ayat Baru →'}</button>
        )}
      </div>
    </GameTop>
  );
}

function AmalGame({ onEarnXp, onBack }) {
  const TOTAL = 12;
  const [items, setItems] = useState(() => shuffle(AMAL_ITEMS).slice(0, TOTAL));
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState(false);
  const current = items[index];

  const answer = (good) => {
    if (feedback) return;
    const ok = good === current.good;
    setFeedback(ok ? 'ok' : 'bad');
    if (ok) {
      const nextCombo = combo + 1;
      setCorrect((c) => c + 1);
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setEarned((e) => e + 5);
      onEarnXp(5, 'Pemilah Amal');
      audio.success();
    } else {
      setCombo(0);
      audio.failure();
    }
  };

  const next = () => {
    if (index + 1 >= items.length) {
      setDone(true);
      audio.sparkle();
    } else {
      setIndex((i) => i + 1);
      setFeedback(null);
      audio.pop();
    }
  };

  if (done) {
    return (
      <GameTop title="Pilah Amal Shalih" desc="Masya Allah, hati yang peka bisa membedakan kebaikan!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">⚖️</span>
          <h3>Skor: {correct} / {TOTAL} tepat</h3>
          <p>Combo terbaikmu {bestCombo}x • +{earned} XP masuk ke akunmu.</p>
          <button type="button" className="btn-amber" onClick={() => { setItems(shuffle(AMAL_ITEMS).slice(0, TOTAL)); setIndex(0); setFeedback(null); setCorrect(0); setCombo(0); setBestCombo(0); setEarned(0); setDone(false); audio.pop(); }}>Main Kembali</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Pilah Amal Shalih" desc="Baca perbuatan di bawah, lalu pilih apakah itu amal shalih atau bukan. Jawaban benar memberi +5 XP!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Soal: {index + 1} / {TOTAL}</span>
          <span>Skor: {correct} benar</span>
          {combo >= 2 && <span className="combo-badge">🔥 Combo {combo}x</span>}
        </div>
        <div className="amal-card-prompt">
          <span className="amal-quote">“</span>
          <p>{current.text}</p>
        </div>
        {!feedback && (
          <div className="amal-buttons">
            <button type="button" className="btn-emerald-full" onClick={() => answer(true)}>✓ Amal Shalih</button>
            <button type="button" className="btn-outline-emerald danger-outline" onClick={() => answer(false)}>✕ Bukan Amal Shalih</button>
          </div>
        )}
        {feedback && (
          <>
            <div className={`game-feedback ${feedback}`}>
              {feedback === 'ok' ? '🎉 Tepat! ' : '💡 Belum tepat. '}{current.why}
            </div>
            <button type="button" className="btn-emerald-full" onClick={next}>{index + 1 >= TOTAL ? 'Lihat Hasil' : 'Lanjut Soal →'}</button>
          </>
        )}
      </div>
    </GameTop>
  );
}

function TebakNabiGame({ onEarnXp, onBack }) {
  const TOTAL = 8;
  const makeRounds = () => shuffle(NABI_CLUES).slice(0, TOTAL).map((q) => {
    const others = shuffle(data.iA.filter((p) => p.name !== q.answer)).slice(0, 3).map((p) => p.name);
    return { ...q, options: shuffle([q.answer, ...others]) };
  });
  const [rounds, setRounds] = useState(makeRounds);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(1);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState(false);
  const q = rounds[index];
  const letters = ['A', 'B', 'C', 'D'];

  const answer = (opt) => {
    if (selected) return;
    setSelected(opt);
    if (opt === q.answer) {
      setScore((s) => s + 1);
      setEarned((e) => e + 10);
      onEarnXp(10, 'Detektif Nabi');
      audio.success();
    } else {
      audio.failure();
    }
  };

  const next = () => {
    if (index + 1 >= rounds.length) {
      setDone(true);
      audio.sparkle();
    } else {
      setIndex((i) => i + 1);
      setRevealed(1);
      setSelected(null);
      audio.pop();
    }
  };

  if (done) {
    return (
      <GameTop title="Tebak Nabi dari Petunjuk" desc="Hebat, kamu makin mengenal para nabi Allah!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">🕵️</span>
          <h3>Skor: {score} / {TOTAL} nabi benar</h3>
          <p>Kamu mengumpulkan +{earned} XP dari game ini.</p>
          <button type="button" className="btn-amber" onClick={() => { setRounds(makeRounds()); setIndex(0); setRevealed(1); setSelected(null); setScore(0); setEarned(0); setDone(false); audio.pop(); }}>Main Lagi</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Tebak Nabi dari Petunjuk" desc="Buka petunjuk satu per satu, lalu pilih nama nabi yang sesuai. Makin sedikit petunjuk, makin seru!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Soal: {index + 1} / {TOTAL}</span>
          <span>Skor: {score} benar</span>
        </div>
        <div className="clue-card">
          {q.clues.slice(0, revealed).map((clue, i) => (
            <div className="clue-item" key={i}><span>{i + 1}</span><p>{clue}</p></div>
          ))}
          {revealed < q.clues.length && !selected && (
            <button type="button" className="btn-soft" onClick={() => { setRevealed((r) => r + 1); audio.pop(); }}>Buka Petunjuk Tambahan</button>
          )}
        </div>
        <h3 className="game-question">Siapakah nabi yang dimaksud?</h3>
        <div className="quiz-options compact">
          {q.options.map((opt, i) => {
            let cls = '';
            if (selected) {
              if (opt === q.answer) cls = ' correct';
              else if (opt === selected) cls = ' wrong';
            }
            return (
              <button type="button" key={opt} className={`quiz-option${cls}`} disabled={!!selected} onClick={() => answer(opt)}>
                <span className="option-letter">{letters[i]}</span>
                <span>Nabi {opt}</span>
              </button>
            );
          })}
        </div>
        {selected && (
          <>
            <div className={`game-feedback ${selected === q.answer ? 'ok' : 'bad'}`}>
              {selected === q.answer ? '🌟 Tepat! Maa Syaa Allah! (+10 XP)' : `Belum tepat. Jawaban yang benar: Nabi ${q.answer}`}
            </div>
            <button type="button" className="btn-emerald-full" onClick={next}>{index + 1 >= rounds.length ? 'Lihat Hasil' : 'Nabi Berikutnya →'}</button>
          </>
        )}
      </div>
    </GameTop>
  );
}

function makeWuduSteps() {
  return shuffle(WUDU_STEPS.map((step, i) => ({ ...step, idx: i })));
}

function WuduGame({ onEarnXp, onBack }) {
  const [steps, setSteps] = useState(makeWuduSteps);
  const [order, setOrder] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [mistakes, setMistakes] = useState(0);
  const [won, setWon] = useState(false);
  const [wrongKey, setWrongKey] = useState(0);
  const total = WUDU_STEPS.length;

  const choose = (step) => {
    if (won || order.some((o) => o.idx === step.idx)) return;
    const expected = order.length;
    if (step.idx === expected) {
      const nextOrder = [...order, step];
      setOrder(nextOrder);
      setFeedback('');
      if (nextOrder.length === total) {
        setWon(true);
        audio.sparkle();
        onEarnXp(80, 'Ahli Wudu');
      } else {
        audio.pop();
      }
    } else {
      setMistakes((m) => m + 1);
      setWrongKey((k) => k + 1);
      setFeedback(`Belum tepat untuk urutan ke-${expected + 1}. Perhatikan lagi, lalu coba lagi ya.`);
      audio.failure();
    }
  };

  const restart = () => {
    setSteps(makeWuduSteps());
    setOrder([]);
    setFeedback('');
    setMistakes(0);
    setWon(false);
    audio.pop();
  };

  if (won) {
    return (
      <GameTop title="Urutkan Tata Cara Wudu" desc="Alhamdulillah, kamu sudah hafal urutan wudu!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">💧</span>
          <h3>Wudu Sempurna! +80 XP</h3>
          <p>Kamu menyelesaikan {total} langkah dengan {mistakes} kesalahan.</p>
          <div className="wudu-correct-list">
            {WUDU_STEPS.map((s, i) => <span key={s.text}>{i + 1}. {s.text}</span>)}
          </div>
          <button type="button" className="btn-amber" onClick={restart}>Main Lagi</button>
        </div>
      </GameTop>
    );
  }

  return (
    <GameTop title="Urutkan Tata Cara Wudu" desc="Ketuk langkah wudu mulai dari yang pertama sampai terakhir. Jika salah, kamu boleh mencoba lagi!" onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Langkah benar: {order.length} / {total}</span>
          <span>Kesalahan: {mistakes}</span>
        </div>
        <div className="wudu-slots">
          {WUDU_STEPS.map((_, i) => (
            <div key={i} className={`wudu-slot${order[i] ? ' filled' : ''}${i === order.length ? ' current' : ''}`}>
              <span className="wudu-slot-num">{order[i] ? order[i].icon : i + 1}</span>
              <small>{order[i] ? order[i].text : i === order.length ? 'Urutan berikutnya' : '—'}</small>
            </div>
          ))}
        </div>
        {feedback && <div className="game-feedback bad" key={wrongKey}>💡 {feedback}</div>}
        <p className="game-prompt">Pilih langkah yang benar:</p>
        <div className="wudu-step-grid">
          {steps.map((step) => {
            const placed = order.some((o) => o.idx === step.idx);
            return (
              <button type="button" key={step.idx} className={`wudu-step${placed ? ' placed' : ''}`} disabled={placed} onClick={() => choose(step)}>
                <span aria-hidden="true">{step.icon}</span>
                <small>{placed ? '✓ Sudah dipilih' : step.text}</small>
              </button>
            );
          })}
        </div>
      </div>
    </GameTop>
  );
}

const ARBAIN_ROUNDS = 8;
const ARBAIN_XP = 10;
const ARBAIN_BONUS = 20;
const ARBAIN_BADGE = 'Pendekar Hadits';

const ARBAIN_MODES = [
  { id: 'judul', emoji: '🏷️', title: 'Tebak Judul', desc: "Baca potongan terjemahan hadits, lalu pilih judul Arba'in yang tepat." },
  { id: 'lanjutan', emoji: '➡️', title: 'Lanjutan Hadits', desc: 'Baca awal terjemahan hadits, lalu pilih lanjutan kalimat yang benar.' },
  { id: 'campur', emoji: '🎲', title: 'Mode Campur', desc: 'Gabungan tebak judul dan lanjutan hadits untuk tantangan hafalan.' },
];

function toSentences(text) {
  return text.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

function trimEnd(text, max) {
  return text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')} …`;
}

function trimStart(text, max) {
  return text.length <= max ? text : `… ${text.slice(-max).replace(/^\S*\s/, '')}`;
}

function quotedMatan(translation) {
  const start = translation.indexOf('"');
  const end = translation.lastIndexOf('"');
  return start >= 0 && end > start + 20 ? translation.slice(start + 1, end).trim() : translation;
}

const CONTINUATION_POOL = arbainHadiths.flatMap((hadith) => {
  const sentences = toSentences(quotedMatan(hadith.translation));
  return sentences.slice(0, -1).map((_, i) => ({
    hadith,
    prompt: trimStart(sentences.slice(0, i + 1).join(' '), 190),
    answer: sentences[i + 1],
  }));
});

const CONTINUATION_ANSWERS = [...new Set(CONTINUATION_POOL.map((p) => p.answer))];

function buildArbainRound(type, used) {
  if (type === 'judul') {
    const fresh = arbainHadiths.filter((h) => !used.has(h.number));
    const pool = fresh.length >= 4 ? fresh : arbainHadiths;
    const hadith = pool[Math.floor(Math.random() * pool.length)];
    used.add(hadith.number);
    const others = shuffle(arbainHadiths.filter((h) => h.number !== hadith.number && !used.has(h.number)));
    const fallback = shuffle(arbainHadiths.filter((h) => h.number !== hadith.number));
    const distractors = (others.length >= 3 ? others : fallback).slice(0, 3);
    return {
      type,
      hadith,
      prompt: trimEnd(quotedMatan(hadith.translation), 180),
      options: shuffle([{ text: hadith.title, correct: true }, ...distractors.map((h) => ({ text: h.title, correct: false }))]),
    };
  }
  const fresh = CONTINUATION_POOL.filter((p) => !used.has(p.hadith.number));
  const pool = fresh.length ? fresh : CONTINUATION_POOL;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  used.add(pick.hadith.number);
  const options = [{ text: trimEnd(pick.answer, 130), correct: true }];
  const texts = new Set([options[0].text]);
  for (const answer of shuffle(CONTINUATION_ANSWERS)) {
    if (options.length >= 4) break;
    const text = trimEnd(answer, 130);
    if (texts.has(text)) continue;
    texts.add(text);
    options.push({ text, correct: false });
  }
  return { type, hadith: pick.hadith, prompt: pick.prompt, options: shuffle(options) };
}

function makeArbainRounds(mode) {
  const used = new Set();
  const types = Array.from({ length: ARBAIN_ROUNDS }, (_, i) => (mode === 'campur' ? (i % 2 === 0 ? 'judul' : 'lanjutan') : mode));
  return shuffle(types).map((type) => buildArbainRound(type, used));
}

function ArbainGame({ onEarnXp, onBack }) {
  const [mode, setMode] = useState(null);
  const [rounds, setRounds] = useState([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [earned, setEarned] = useState(0);
  const [done, setDone] = useState(false);
  const desc = "Tebak judul atau lanjutan terjemahan hadits Arba'in Nawawi. Setiap jawaban benar memberi +10 XP!";

  const start = (nextMode) => {
    setMode(nextMode);
    setRounds(makeArbainRounds(nextMode));
    setIndex(0);
    setSelected(null);
    setScore(0);
    setEarned(0);
    setDone(false);
    audio.pop();
  };

  const answer = (i) => {
    if (selected !== null) return;
    setSelected(i);
    if (current.options[i].correct) {
      setScore((s) => s + 1);
      setEarned((e) => e + ARBAIN_XP);
      onEarnXp(ARBAIN_XP, ARBAIN_BADGE);
      audio.success();
    } else {
      audio.failure();
    }
  };

  const next = () => {
    if (index + 1 >= rounds.length) {
      setDone(true);
      setEarned((e) => e + ARBAIN_BONUS);
      onEarnXp(ARBAIN_BONUS, ARBAIN_BADGE);
      audio.sparkle();
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
      audio.pop();
    }
  };

  if (!mode) {
    return (
      <GameTop title="Kuis Hadits Arba'in Nawawi" desc={desc} onBack={onBack}>
        <div className="game-panel panel">
          <p className="game-prompt">Pilih cara bermain:</p>
          <div className="arbain-game-modes">
            {ARBAIN_MODES.map((m) => (
              <button type="button" key={m.id} className="arbain-mode-card" onClick={() => start(m.id)}>
                <span aria-hidden="true">{m.emoji}</span>
                <strong>{m.title}</strong>
                <small>{m.desc}</small>
              </button>
            ))}
          </div>
        </div>
      </GameTop>
    );
  }

  if (done) {
    const modeTitle = ARBAIN_MODES.find((m) => m.id === mode).title;
    return (
      <GameTop title="Kuis Hadits Arba'in Nawawi" desc="Alhamdulillah, kamu sudah menyelesaikan kuis hadits!" onBack={onBack}>
        <div className="game-panel panel game-center">
          <span className="big-emoji" aria-hidden="true">🏆</span>
          <h3>Skor: {score} / {ARBAIN_ROUNDS} tepat</h3>
          <p>{modeTitle} • Kamu mengumpulkan +{earned} XP dari kuis ini.</p>
          <button type="button" className="btn-amber" onClick={() => start(mode)}>Main Lagi</button>
          <button type="button" className="btn-soft" onClick={() => { setMode(null); audio.pop(); }}>Ganti Mode</button>
        </div>
      </GameTop>
    );
  }

  const current = rounds[index];
  const chosen = selected === null ? null : current.options[selected];
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <GameTop title="Kuis Hadits Arba'in Nawawi" desc={desc} onBack={onBack}>
      <div className="game-panel panel">
        <div className="game-stat-row">
          <span>Soal: {index + 1} / {ARBAIN_ROUNDS}</span>
          <span>Skor: {score} benar</span>
        </div>
        <div className="arbain-game-quote">
          <small>{current.type === 'judul' ? 'Tebak judul hadits ini' : 'Lanjutkan terjemahan hadits ini'}</small>
          <p>“{current.prompt}”</p>
        </div>
        <h3 className="game-question">{current.type === 'judul' ? "Apa judul hadits Arba'in di atas?" : 'Apa lanjutan terjemahan hadits di atas?'}</h3>
        <div className="quiz-options compact">
          {current.options.map((opt, i) => {
            let cls = '';
            if (selected !== null) {
              if (opt.correct) cls = ' correct';
              else if (i === selected) cls = ' wrong';
            }
            return (
              <button type="button" key={`${index}-${i}`} className={`quiz-option${cls}`} disabled={selected !== null} onClick={() => answer(i)}>
                <span className="option-letter">{letters[i]}</span>
                <span>{opt.text}</span>
              </button>
            );
          })}
        </div>
        {chosen && (
          <>
            <div className={`game-feedback ${chosen.correct ? 'ok' : 'bad'}`}>
              {chosen.correct ? `🎉 Tepat! +${ARBAIN_XP} XP. ` : '💡 Belum tepat. '}
              Hadits Arba'in ke-{current.hadith.number}: {current.hadith.title}
            </div>
            <button type="button" className="btn-emerald-full" onClick={next}>
              {index + 1 >= ARBAIN_ROUNDS ? 'Lihat Hasil' : 'Hadits Berikutnya →'}
            </button>
          </>
        )}
      </div>
    </GameTop>
  );
}

export default function Arcade({ onEarnXp, initialGame }) {
  const [game, setGame] = useState(initialGame || null);
  const back = () => { setGame(null); audio.pop(); };

  if (game === 'arbain') return <div className="page arcade-page"><ArbainGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'hijaiyah') return <div className="page arcade-page"><HijaiyahGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'memory') return <div className="page arcade-page"><MemoryGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'maze') return <div className="page arcade-page"><MazeGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'catch') return <div className="page arcade-page"><CatchGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'rukun') return <div className="page arcade-page"><RukunGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'asmaul') return <div className="page arcade-page"><AsmaulGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'amal') return <div className="page arcade-page"><AmalGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'susun') return <div className="page arcade-page"><SusunAyatGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'tebak') return <div className="page arcade-page"><TebakNabiGame onEarnXp={onEarnXp} onBack={back} /></div>;
  if (game === 'wudu') return <div className="page arcade-page"><WuduGame onEarnXp={onEarnXp} onBack={back} /></div>;

  return (
    <div className="page arcade-page">
      <div className="page-heading">
        <span className="page-icon" aria-hidden="true">🎮</span>
        <h1>Game Edukasi Islami</h1>
        <p>Pilih dari {GAME_MENU.length} game seru yang melatih konsentrasi, ingatan, kejujuran, dan ketaqwaan!</p>
      </div>
      <div className="arcade-grid">
        {GAME_MENU.map((g) => (
          <button type="button" key={g.id} className="arcade-card" onClick={() => { setGame(g.id); audio.pop(); }}>
            <h3><span aria-hidden="true">{g.emoji}</span> {g.title}</h3>
            <p>{g.desc}</p>
            <span className="arcade-play">Main Sekarang →</span>
          </button>
        ))}
      </div>
    </div>
  );
}
