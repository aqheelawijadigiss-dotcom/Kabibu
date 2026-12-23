import { useEffect, useRef, useState } from 'react';
import hadiths from '../data/arbain.json';
import { audio, speak, stopSpeaking } from '../audio.js';

const TOTAL = hadiths.length;
const XP_PER_HADITH = 40;
const SOURCE_URL = 'https://app.santrionline.com/hadits-arbain';

function filterHadiths(query) {
  const q = query.trim().toLowerCase();
  if (!q) return hadiths;
  return hadiths.filter((h) =>
    String(h.number) === q ||
    h.title.toLowerCase().includes(q) ||
    h.theme.toLowerCase().includes(q) ||
    h.translation.toLowerCase().includes(q),
  );
}

function buildCopyText(hadith) {
  return [
    `Hadits Arba'in Nawawi ke-${hadith.number}: ${hadith.title}`,
    hadith.arabic,
    hadith.latin && `Latin: ${hadith.latin}`,
    `Artinya: ${hadith.translation}`,
    hadith.narrator,
    `Pelajaran dari hadits ini:\n${hadith.lessons.map((l, i) => `${i + 1}. ${l}`).join('\n')}`,
    `Sumber teks Arab, terjemahan, dan syarah: SantriOnline (${SOURCE_URL})`,
    '(Dibagikan dari aplikasi Kabi - Kisah Teladan Nabi)',
  ].filter(Boolean).join('\n\n');
}

function SourceLink({ children }) {
  return (
    <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export default function Arbain({ account, onAmal, onOpenGame }) {
  const [selectedId, setSelectedId] = useState(hadiths[0].number);
  const [query, setQuery] = useState('');
  const [showLatin, setShowLatin] = useState(true);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  const doneList = account.hadithList || [];
  const doneSet = new Set(doneList);
  const list = filterHadiths(query);
  const hadith = hadiths.find((h) => h.number === selectedId) || hadiths[0];
  const memorized = doneSet.has(hadith.number);

  useEffect(() => () => {
    stopSpeaking();
    clearTimeout(copyTimer.current);
  }, []);

  const selectHadith = (id) => {
    if (id === selectedId || id < 1 || id > TOTAL) return;
    stopSpeaking();
    clearTimeout(copyTimer.current);
    setCopied(false);
    setSelectedId(id);
    audio.pop();
  };

  const goHadith = (delta) => selectHadith(selectedId + delta);

  const copyHadith = async () => {
    const text = buildCopyText(hadith);
    try {
      await navigator.clipboard.writeText(text);
      clearTimeout(copyTimer.current);
      setCopied(true);
      audio.success();
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Salin hadits berikut:', text);
    }
  };

  return (
    <div className="hafalan-grid">
      <aside className="surah-side panel">
        <h3>HADITS ARBA'IN NAWAWI • {TOTAL} HADITS</h3>
        <p className="surah-side-note">Kumpulan {TOTAL} hadits pilihan Imam an-Nawawi: teks Arab, arti, pelajaran, tanya jawab, dan rujukan.</p>
        <p className="arbain-source">
          📚 Sumber data: <SourceLink>SantriOnline — Hadits Arba'in</SourceLink>
        </p>
        {onOpenGame && (
          <button type="button" className="btn-outline-emerald small arbain-game-btn" onClick={onOpenGame}>
            🎮 Main Kuis Tebak Hadits
          </button>
        )}
        <div className="arbain-progress">
          <div className="arbain-progress-top">
            <span>Progres hafalan</span>
            <strong>{doneList.length}/{TOTAL}</strong>
          </div>
          <div className="arbain-progress-bar">
            <span style={{ width: `${(doneList.length / TOTAL) * 100}%` }} />
          </div>
        </div>
        <div className="search-box compact">
          <span aria-hidden="true">🔍</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor, judul, atau tema..."
            aria-label="Cari hadits Arbain"
          />
        </div>
        <div className="surah-list">
          {list.length === 0 && <p className="empty-note">Hadits tidak ditemukan. Coba kata kunci lain.</p>}
          {list.map((h) => (
            <button
              type="button"
              key={h.number}
              className={`surah-item${h.number === selectedId ? ' active' : ''}${doneSet.has(h.number) ? ' done' : ''}`}
              onClick={() => selectHadith(h.number)}
            >
              <span className="surah-num">{h.number}</span>
              <span className="surah-info">
                <strong>{h.title}</strong>
                <small>{h.theme}</small>
              </span>
            </button>
          ))}
        </div>
      </aside>

      <section className="surah-detail panel">
        <div className="surah-head arbain-head">
          <div>
            <span className="arbain-kicker">Hadits Arba'in ke-{hadith.number} • {hadith.theme}</span>
            <h2>{hadith.title}</h2>
            <span className="surah-sub">IMAM AN-NAWAWI • {TOTAL} HADITS PILIHAN • LENGKAP DENGAN SYARAH</span>
          </div>
          <div className="arbain-tools">
            {hadith.latin && (
              <button type="button" className="btn-outline-emerald small" onClick={() => setShowLatin((v) => !v)}>
                {showLatin ? '🙈 Sembunyikan Latin' : '👁️ Tampilkan Latin'}
              </button>
            )}
            <button type="button" className="btn-outline-emerald small" onClick={copyHadith}>
              {copied ? '✓ Tersalin' : '📋 Salin'}
            </button>
          </div>
        </div>

        <div className="arbain-arabic-card">
          <div className="arbain-arabic-top">
            <span className="arbain-label">📜 Matan Hadits</span>
            <button
              type="button"
              className="speak-btn"
              title="Dengar Lafadz Arab"
              aria-label="Dengar lafadz Arab hadits ini"
              onClick={() => speak(hadith.arabic, 'ar-SA')}
            >
              🔊
            </button>
          </div>
          <p className="arbain-arabic" lang="ar" dir="rtl">{hadith.arabic}</p>
          {hadith.latin && showLatin && <p className="arbain-latin">{hadith.latin}</p>}
        </div>

        <div className="arbain-block">
          <h3 className="arbain-label">📖 Artinya</h3>
          <div className="arbain-meaning">
            <p className="arbain-translation">{hadith.translation}</p>
            <p className="arbain-narrator">📌 {hadith.narrator}</p>
          </div>
        </div>

        <div className="arbain-block">
          <h3 className="arbain-label">💡 Pelajaran dari Hadits Ini ({hadith.lessons.length})</h3>
          <ol className="arbain-lessons">
            {hadith.lessons.map((lesson, i) => (
              <li key={i}>{lesson}</li>
            ))}
          </ol>
        </div>

        <div className="arbain-block">
          <h3 className="arbain-label">❓ Tanya Jawab ({hadith.faq.length})</h3>
          <div className="arbain-faq-list">
            {hadith.faq.map((f, i) => (
              <details className="arbain-faq" key={i}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="arbain-block">
          <details className="arbain-ref">
            <summary>📚 Rujukan &amp; Sumber ({hadith.references.length})</summary>
            <ul className="arbain-refs">
              {hadith.references.map((r, i) => (
                <li key={i}>
                  <strong>{r.source}</strong>{r.detail ? `. ${r.detail}` : ''}
                  {r.note ? <span> — {r.note}</span> : null}
                </li>
              ))}
            </ul>
          </details>
        </div>

        <div className="surah-nav-row">
          <button type="button" className="btn-soft" onClick={() => goHadith(-1)} disabled={selectedId <= 1}>← Hadits Sebelumnya</button>
          <button type="button" className="btn-soft" onClick={() => goHadith(1)} disabled={selectedId >= TOTAL}>Hadits Berikutnya →</button>
        </div>

        <p className="arbain-source arbain-source-note">
          📚 Teks Arab, terjemahan, dan syarah hadits di atas diambil dari{' '}
          <SourceLink>SantriOnline (app.santrionline.com/hadits-arbain)</SourceLink>.
        </p>

        <div className="amal-card">
          <div>
            <strong>📜 Progres Hafalan Hadits</strong>
            <p>Sudah dihafal {doneList.length} dari {TOTAL} hadits Arba'in Nawawi.</p>
          </div>
          <div className="amal-actions">
            <button
              type="button"
              className={`amal-btn hafal${memorized ? ' done' : ''}`}
              onClick={() => !memorized && onAmal('hadits', hadith.number, XP_PER_HADITH)}
            >
              {memorized ? '✓ Sudah Dihafal' : `Tandai Sudah Dihafal (+${XP_PER_HADITH} XP)`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
