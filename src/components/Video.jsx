import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import { audio, speak, stopSpeaking } from '../audio.js';

const DEMO_DURATION = 25;

// Adegan animasi untuk setiap episode: latar, tokoh utama, benda bergerak, dan judul babak.
const SCENES = {
  1: {
    hero: '🦅', kind: 'hill',
    chapters: ['Langit pagi yang tenang', 'Doa Nabi Ibrahim', 'Perintah Allah', 'Burung kembali hidup'],
    ambient: [
      { e: '☁️', x: 12, y: 16, size: 34, anim: 'drift', dur: 18 },
      { e: '☁️', x: 72, y: 12, size: 28, anim: 'drift', dur: 23, delay: 2 },
      { e: '🕊️', x: 22, y: 34, size: 26, anim: 'fly', dur: 9 },
      { e: '🕊️', x: 80, y: 42, size: 22, anim: 'fly', dur: 11, delay: 1.5 },
      { e: '⛰️', x: 14, y: 70, size: 44, anim: 'sway', dur: 7 },
      { e: '⛰️', x: 84, y: 72, size: 38, anim: 'sway', dur: 8, delay: 1 },
      { e: '✨', x: 64, y: 30, size: 18, anim: 'twinkle', dur: 3 },
    ],
  },
  2: {
    hero: '🌊', kind: 'sea',
    chapters: ['Laut Merah membentang', 'Tongkat Nabi Musa', 'Laut terbelah', 'Bani Israil selamat'],
    ambient: [
      { e: '☁️', x: 18, y: 15, size: 32, anim: 'drift', dur: 20 },
      { e: '☁️', x: 68, y: 13, size: 26, anim: 'drift', dur: 24, delay: 2 },
      { e: '✨', x: 52, y: 28, size: 20, anim: 'twinkle', dur: 2.6 },
      { e: '🐟', x: 16, y: 74, size: 26, anim: 'swim', dur: 8 },
      { e: '🐠', x: 82, y: 72, size: 24, anim: 'swim', dur: 9, delay: 1 },
    ],
  },
  3: {
    hero: '🚢', kind: 'storm',
    chapters: ['Kaum Nabi Nuh mengejek', 'Membuat bahtera', 'Banjir besar datang', 'Bahtera mendarat'],
    ambient: [
      { e: '☁️', x: 10, y: 12, size: 40, anim: 'drift', dur: 16 },
      { e: '☁️', x: 52, y: 10, size: 36, anim: 'drift', dur: 19, delay: 1.5 },
      { e: '🌧️', x: 30, y: 26, size: 22, anim: 'fall', dur: 2.6 },
      { e: '🌧️', x: 70, y: 24, size: 22, anim: 'fall', dur: 3, delay: 0.8 },
      { e: '🐘', x: 20, y: 68, size: 26, anim: 'sway', dur: 5 },
      { e: '🦒', x: 80, y: 66, size: 28, anim: 'sway', dur: 6, delay: 0.6 },
      { e: '🐑', x: 32, y: 72, size: 22, anim: 'sway', dur: 5.5, delay: 1 },
    ],
  },
  4: {
    hero: '🌙', kind: 'night',
    chapters: ['Mimpi sebelas bintang', 'Yusuf di Mesir', 'Mimpi Raja Mesir', 'Yusuf memaafkan'],
    ambient: [
      { e: '⭐', x: 14, y: 18, size: 18, anim: 'twinkle', dur: 2.4 },
      { e: '⭐', x: 28, y: 28, size: 14, anim: 'twinkle', dur: 3.1, delay: 0.5 },
      { e: '⭐', x: 70, y: 16, size: 20, anim: 'twinkle', dur: 2.7, delay: 1 },
      { e: '⭐', x: 84, y: 30, size: 15, anim: 'twinkle', dur: 3.4, delay: 0.2 },
      { e: '⭐', x: 50, y: 12, size: 16, anim: 'twinkle', dur: 2.9, delay: 1.4 },
      { e: '🐪', x: 18, y: 72, size: 34, anim: 'walk', dur: 7 },
      { e: '🏜️', x: 82, y: 72, size: 38, anim: 'sway', dur: 8 },
    ],
  },
  5: {
    hero: '🐋', kind: 'deep',
    chapters: ['Yunus meninggalkan Ninawa', 'Badai di laut', 'Di dalam perut ikan', 'Doa Yunus dikabulkan'],
    ambient: [
      { e: '🫧', x: 20, y: 60, size: 20, anim: 'bubble', dur: 5 },
      { e: '🫧', x: 72, y: 66, size: 16, anim: 'bubble', dur: 6, delay: 1.2 },
      { e: '🫧', x: 42, y: 72, size: 13, anim: 'bubble', dur: 4.4, delay: 0.6 },
      { e: '🐟', x: 14, y: 34, size: 28, anim: 'swim', dur: 9 },
      { e: '🐠', x: 84, y: 40, size: 24, anim: 'swim', dur: 10, delay: 1.5 },
      { e: '🌊', x: 30, y: 16, size: 26, anim: 'sway', dur: 4 },
    ],
  },
  6: {
    hero: '🌿', kind: 'hill',
    chapters: ['Ayyub bersyukur', 'Ujian datang', 'Ayyub tetap sabar', 'Allah menyembuhkan'],
    ambient: [
      { e: '☀️', x: 80, y: 15, size: 44, anim: 'sun', dur: 12 },
      { e: '🦋', x: 24, y: 36, size: 24, anim: 'fly', dur: 8 },
      { e: '🌸', x: 16, y: 72, size: 24, anim: 'sway', dur: 5 },
      { e: '🌷', x: 82, y: 74, size: 24, anim: 'sway', dur: 6, delay: 0.5 },
      { e: '💧', x: 64, y: 54, size: 20, anim: 'fall', dur: 2.8 },
      { e: '✨', x: 50, y: 26, size: 18, anim: 'twinkle', dur: 3 },
    ],
  },
};

const SPARKLES = Array.from({ length: 10 }, (_, i) => ({
  left: (i * 37 + 11) % 96,
  top: (i * 53 + 9) % 90,
  delay: (i % 5) * 0.7,
  dur: 3 + (i % 4) * 0.9,
}));

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function Video({ onEarnXp }) {
  const [episodeId, setEpisodeId] = useState(data.ql[0].id);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [voiceOn, setVoiceOn] = useState(true);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState(null);
  const [finished, setFinished] = useState(false);
  const rewardedRef = useRef(new Set());
  const spokenRef = useRef(new Set());
  const episode = data.ql.find((q) => q.id === episodeId) || data.ql[0];
  const scene = SCENES[episode.id] || SCENES[1];

  const { activeSubtitle, activeIndex } = useMemo(() => {
    let current = null;
    let idx = -1;
    episode.script.forEach((s, i) => {
      if (time >= s.triggerSec) {
        current = s;
        idx = i;
      }
    });
    return { activeSubtitle: current, activeIndex: idx };
  }, [episode, time]);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => {
      setTime((t) => Math.min(DEMO_DURATION, t + 0.25));
    }, 250);
    return () => clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (time >= DEMO_DURATION && playing) {
      setPlaying(false);
      setFinished(true);
      setShowQuiz(true);
      stopSpeaking();
    }
  }, [time, playing]);

  useEffect(() => {
    if (!playing || !voiceOn || !activeSubtitle) return;
    const key = `${episode.id}-${activeSubtitle.triggerSec}`;
    if (spokenRef.current.has(key)) return;
    spokenRef.current.add(key);
    speak(activeSubtitle.subtitle, 'id-ID');
  }, [activeSubtitle, playing, voiceOn, episode.id]);

  useEffect(() => () => stopSpeaking(), []);

  const chooseEpisode = (id) => {
    stopSpeaking();
    audio.pop();
    setEpisodeId(id);
    setPlaying(false);
    setTime(0);
    setShowQuiz(false);
    setQuizAnswer(null);
    setFinished(false);
    spokenRef.current = new Set();
  };

  const togglePlay = () => {
    if (finished || time >= DEMO_DURATION) {
      setTime(0);
      setFinished(false);
      setShowQuiz(false);
      setQuizAnswer(null);
      spokenRef.current = new Set();
    }
    audio.pop();
    if (playing) stopSpeaking();
    setPlaying((p) => !p);
  };

  const rewind = () => {
    stopSpeaking();
    setPlaying(false);
    setTime(0);
    setFinished(false);
    setShowQuiz(false);
    setQuizAnswer(null);
    spokenRef.current = new Set();
    audio.pop();
  };

  const replay = () => {
    stopSpeaking();
    setTime(0);
    setFinished(false);
    setShowQuiz(false);
    setQuizAnswer(null);
    spokenRef.current = new Set();
    setPlaying(true);
    audio.pop();
  };

  const answerQuiz = (opt) => {
    if (quizAnswer) return;
    setQuizAnswer(opt);
    if (opt === episode.quiz.correct) {
      audio.success();
      if (!rewardedRef.current.has(episode.id)) {
        rewardedRef.current.add(episode.id);
        onEarnXp(40, 'Sobat Sirah');
      }
    } else {
      audio.failure();
    }
  };

  const chapterLabel = scene.chapters[Math.max(0, Math.min(activeIndex, scene.chapters.length - 1))] || scene.chapters[0];

  return (
    <div className="page video-page">
      <div className="video-layout">
        <div className="video-main">
          <div className={`video-player${playing ? ' playing' : ''}`}>
            <div className="video-topbar">
              <span className="video-views">{episode.views} VIEWING</span>
              <span className="video-brand">Kabi - Kisah Teladan Nabi</span>
            </div>

            <div className={`video-scene vscene-${episode.id} kind-${scene.kind}`}>
              <div className="v-sky" aria-hidden="true" />
              <div className="v-stars" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} style={{ left: `${8 + i * 13}%`, top: `${8 + (i % 3) * 7}%`, animationDelay: `${i * 0.4}s` }}>✦</span>)}
              </div>
              <div className="v-hills" aria-hidden="true"><span /><span /></div>
              <div className="v-waves" aria-hidden="true"><span /><span /></div>
              <div className="v-sparkles" aria-hidden="true">
                {SPARKLES.map((sp, i) => (
                  <i key={i} style={{ left: `${sp.left}%`, top: `${sp.top}%`, animationDelay: `${sp.delay}s`, animationDuration: `${sp.dur}s` }} />
                ))}
              </div>
              <div className="v-ambient" aria-hidden="true">
                {scene.ambient.map((a, i) => (
                  <span
                    key={`${episode.id}-${i}`}
                    className={`v-item anim-${a.anim}`}
                    style={{ left: `${a.x}%`, top: `${a.y}%`, fontSize: `${a.size}px`, animationDuration: `${a.dur}s`, animationDelay: `${a.delay || 0}s` }}
                  >
                    {a.e}
                  </span>
                ))}
              </div>
              <div className="v-spotlight" aria-hidden="true" />
              <span className="video-emoji" aria-hidden="true">{scene.hero}</span>
              {activeSubtitle && (
                <span className="v-chapter" key={`ch-${activeIndex}`}>Babak {Math.min(activeIndex + 1, scene.chapters.length)}: {chapterLabel}</span>
              )}
              {playing && activeSubtitle && (
                <p className="video-subtitle" key={activeSubtitle.triggerSec}>{activeSubtitle.subtitle}</p>
              )}
              {!playing && (
                <button type="button" className="v-big-play" onClick={togglePlay} aria-label="Putar animasi">
              ▶
                </button>
              )}
              {!playing && !activeSubtitle && <span className="video-ready">SIAP DIPUTAR</span>}
            </div>

            <div className="video-controls">
              <button type="button" className="video-play" onClick={togglePlay} aria-label={playing ? 'Jeda video' : 'Putar video'}>
                {playing ? '❚❚' : '▶'}
              </button>
              <button type="button" className="video-rewind" onClick={rewind} aria-label="Putar ulang dari awal">↺</button>
              <span className="video-time">{fmt(time)}</span>
              <input
                type="range"
                min="0"
                max={DEMO_DURATION}
                step="0.25"
                value={time}
                onChange={(e) => { setTime(Number(e.target.value)); stopSpeaking(); spokenRef.current = new Set(); }}
                aria-label="Waktu video"
                className="video-range"
                style={{ '--pct': `${(time / DEMO_DURATION) * 100}%` }}
              />
              <span className="video-time">{fmt(DEMO_DURATION)}</span>
            </div>

            {showQuiz && (
              <div className="video-quiz-overlay" role="dialog" aria-label="Mini Kuis Video">
                <div className="video-quiz-card">
                  <span className="eyebrow">🎯 Mini Kuis Video</span>
                  <h3>{episode.quiz.question}</h3>
                  <div className="video-quiz-options">
                    {episode.quiz.options.map((opt) => {
                      const isCorrect = opt === episode.quiz.correct;
                      let cls = '';
                      if (quizAnswer) {
                        if (isCorrect) cls = 'correct';
                        else if (opt === quizAnswer) cls = 'wrong';
                      }
                      return (
                        <button type="button" key={opt} className={cls} disabled={!!quizAnswer} onClick={() => answerQuiz(opt)}>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizAnswer && (
                    <p className={`quiz-fb ${quizAnswer === episode.quiz.correct ? 'ok' : 'bad'}`}>
                      {quizAnswer === episode.quiz.correct
                        ? '🎉 Maa Syaa Allah Benar! (+40 XP)'
                        : `Ayo ulangi dan pelajari lagi! ✨ Jawaban benar: ${episode.quiz.correct}`}
                    </p>
                  )}
                  <div className="video-quiz-actions">
                    <button type="button" className="btn-soft" onClick={replay}>Nonton Kembali</button>
                    <button type="button" className="btn-amber" onClick={() => { setShowQuiz(false); audio.pop(); }}>Lanjut Jelajah</button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="video-info panel">
            <div>
              <h2>{episode.title}</h2>
              <p>{episode.summary}</p>
              <button type="button" className="btn-outline-amber small" onClick={() => { const next = !voiceOn; setVoiceOn(next); stopSpeaking(); if (!next) spokenRef.current = new Set(); audio.pop(); }}>
                {voiceOn ? '🎙️ Suara ON' : '🔇 Suara OFF'}
              </button>
            </div>
            <span className="video-badge-duration">⏱ {episode.duration}</span>
          </div>
        </div>

        <aside className="video-side panel">
          <h3>Episode Tersedia ({data.ql.length})</h3>
          <div className="episode-list">
            {data.ql.map((q) => (
              <button
                type="button"
                key={q.id}
                className={`episode-item${q.id === episodeId ? ' active' : ''}`}
                onClick={() => chooseEpisode(q.id)}
              >
                <span className="episode-emoji" aria-hidden="true">{q.previewEmoji}</span>
                <span className="episode-info">
                  <strong>{q.title}</strong>
                  <small>Durasi: {q.duration} • {q.views}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
