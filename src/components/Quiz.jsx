import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import { audio } from '../audio.js';

const QUESTIONS = data.Kl;
const TIME_PER_QUESTION = 15;

export default function Quiz({ onEarnXp, userXp }) {
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [answers, setAnswers] = useState([]);
  const lockRef = useRef(false);
  const nextTimer = useRef(null);
  const rewardedRef = useRef(false);

  const question = QUESTIONS[index];

  useEffect(() => {
    if (!playing || finished || selected !== null) return undefined;
    if (timeLeft <= 0) {
      submitAnswer(null);
      return undefined;
    }
    const id = setTimeout(() => {
      setTimeLeft((t) => t - 1);
      if (timeLeft <= 4) audio.tick();
    }, 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, playing, finished, selected]);

  useEffect(() => () => clearTimeout(nextTimer.current), []);

  const startQuiz = () => {
    clearTimeout(nextTimer.current);
    rewardedRef.current = false;
    lockRef.current = false;
    setPlaying(true);
    setFinished(false);
    setIndex(0);
    setSelected(null);
    setTimeLeft(TIME_PER_QUESTION);
    setCorrectCount(0);
    setHintOpen(false);
    setHintIndex(0);
    setAnswers([]);
    audio.success();
  };

  const submitAnswer = (option) => {
    if (lockRef.current || selected !== null) return;
    lockRef.current = true;
    const isCorrect = option !== null && option === question.correctAnswer;
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      audio.success();
    } else {
      audio.failure();
    }
    setSelected(option === null ? '__timeout__' : option);
    setAnswers((prev) => [
      ...prev,
      {
        q: question.question,
        user: option || '(Waktu Habis)',
        correct: question.correctAnswer,
        isOk: isCorrect,
      },
    ]);

    nextTimer.current = setTimeout(() => {
      if (index + 1 < QUESTIONS.length) {
        setIndex((i) => i + 1);
        setSelected(null);
        setTimeLeft(TIME_PER_QUESTION);
        setHintOpen(false);
        setHintIndex(0);
        lockRef.current = false;
      } else {
        setFinished(true);
        if (!rewardedRef.current) {
          rewardedRef.current = true;
          onEarnXp(nextCorrect * 25 + 50, nextCorrect >= 6 ? 'Badge Hafiz Cilik' : 'Sobat Sirah');
        }
      }
    }, 1500);
  };

  const skipQuestion = () => submitAnswer(null);

  const showHint = () => {
    setHintOpen(true);
    setHintIndex((i) => (i + 1) % question.hints.length);
    audio.pop();
  };

  const leaderboard = useMemo(() => {
    return data.sA
      .map((row) => (row.name.includes('Kamu') ? { ...row, xp: 420 + userXp } : row))
      .sort((a, b) => b.xp - a.xp)
      .map((row, i) => ({ ...row, rank: i + 1 }));
  }, [userXp]);

  if (!playing) {
    return (
      <div className="page quiz-page">
        <div className="quiz-cover-grid">
          <section className="quiz-hero panel">
            <span className="quiz-medal" aria-hidden="true">🎖️</span>
            <h1>Kuis Harian Islami</h1>
            <p>Uji kemampuan wawasan sejarahmu mengupas kemuliaan akhlak, silsilah keturunan, hingga kebesaran tumpukan mukjizat 25 nabi Allah SWT!</p>
            <div className="quiz-facts">
              <span>🕐 15 Detik per soal</span>
              <span>⚡ 25 XP tiap jawaban benar</span>
            </div>
            <button type="button" className="btn-amber quiz-start" onClick={startQuiz}>
              Mulai Kuis Sekarang! <span aria-hidden="true">›</span>
            </button>
          </section>

          <aside className="leaderboard">
            <div className="leaderboard-head">
              <h3><span aria-hidden="true">🏆</span> Leaderboard Anak Muslim</h3>
              <span className="live-badge">LIVE</span>
            </div>
            <div className="leaderboard-list">
              {leaderboard.map((row) => (
                <div key={row.name} className={`leaderboard-row${row.name.includes('Kamu') ? ' me' : ''}`}>
                  <span className="rank">#{row.rank}</span>
                  <div className="leader-info">
                    <strong>{row.name}</strong>
                    <small>{row.badge}</small>
                  </div>
                  <span className="leader-xp">{row.xp} XP</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (finished) {
    const bonus = correctCount * 25 + 50;
    return (
      <div className="page quiz-page">
        <section className="quiz-result panel">
          <div className="result-head">
            <span className="result-emoji" aria-hidden="true">🕌</span>
            <h1>Kuis Selesai!</h1>
            <p>Alhamdulillah, perjuangan belajarmu hari ini membuahkan hasil luar biasa!</p>
          </div>
          <div className="result-stats">
            <div className="result-stat">
              <span>NILAI SKOR</span>
              <strong>{correctCount} / {QUESTIONS.length}</strong>
            </div>
            <div className="result-stat bonus">
              <span>BONUS XP</span>
              <strong>+{bonus} XP</strong>
            </div>
          </div>
          <div className="result-review">
            {answers.map((a, i) => (
              <div key={i} className={`review-row ${a.isOk ? 'ok' : 'bad'}`}>
                <span className="review-mark">{a.isOk ? '✔️' : '❌'}</span>
                <div>
                  <strong>{a.q}</strong>
                  <p>Jawabanmu: {a.user}</p>
                  {!a.isOk && <p>Jawaban benar: {a.correct}</p>}
                </div>
              </div>
            ))}
          </div>
          <div className="result-actions">
            <button type="button" className="btn-amber" onClick={startQuiz}>Coba Kuis Lagi</button>
            <button type="button" className="btn-outline-emerald" onClick={() => { setPlaying(false); setFinished(false); audio.pop(); }}>Kembali ke Utama</button>
          </div>
        </section>
      </div>
    );
  }

  const answered = selected !== null;
  const isCorrect = answered && selected === question.correctAnswer;

  return (
    <div className="page quiz-page">
      <section className="quiz-play panel">
        <div className="quiz-play-top">
          <div>
            <span className="eyebrow">Soal {index + 1} dari {QUESTIONS.length}</span>
            <div className="quiz-progress">
              <span style={{ width: `${((index + (answered ? 1 : 0)) / QUESTIONS.length) * 100}%` }} />
            </div>
          </div>
          <div className={`timer${timeLeft <= 5 ? ' danger' : ''}`} aria-label={`Sisa waktu ${timeLeft} detik`}>
            ⏱ {timeLeft} dtk
          </div>
        </div>

        <div className="quiz-question">
          <span className="question-type">{question.type.replace('-', ' ').toUpperCase()}</span>
          <h2>{question.question}</h2>
        </div>

        <div className="quiz-options">
          {question.options.map((opt, i) => {
            let cls = '';
            if (answered) {
              if (opt === question.correctAnswer) cls = ' correct';
              else if (opt === selected) cls = ' wrong';
            }
            return (
              <button
                type="button"
                key={opt}
                className={`quiz-option${cls}`}
                disabled={answered}
                onClick={() => submitAnswer(opt)}
              >
                <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                <span>{opt}</span>
                {answered && opt === question.correctAnswer && <span className="option-mark">✔</span>}
                {answered && opt === selected && opt !== question.correctAnswer && <span className="option-mark">✕</span>}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={`answer-feedback ${isCorrect ? 'ok' : 'bad'}`}>
            {isCorrect ? '🌟 Maa Syaa Allah! Jawabanmu tepat.' : selected === '__timeout__' ? '⏰ Waktu habis! Lihat jawaban yang benar di atas.' : '💡 Belum tepat. Lihat jawaban yang benar di atas, ya!'}
          </div>
        )}

        {hintOpen && !answered && (
          <div className="hint-box">
            <strong>💡 Hint:</strong> {question.hints[hintIndex]}
          </div>
        )}

        <div className="quiz-controls">
          <button type="button" className="btn-outline-emerald" onClick={showHint} disabled={answered}>
            💡 Butuh Clue Bantuan?
          </button>
          <button type="button" className="btn-outline-emerald" onClick={skipQuestion} disabled={answered}>
            Lewati Soal
          </button>
        </div>
      </section>
    </div>
  );
}
