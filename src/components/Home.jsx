import { useEffect, useMemo, useRef, useState } from 'react';
import data from '../data/kabi.json';
import regions from '../data/regions.json';
import { EXTRA_QUOTES } from '../data/quotes.js';
import { audio } from '../audio.js';

const PRAYERS = ['Subuh', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
const PRAYER_LABEL = { Subuh: 'Subuh', Dzuhur: 'Dzuhur', Ashar: 'Ashar', Maghrib: 'Maghrib', Isya: 'Isya' };
const QUOTES = [...data.Ec, ...EXTRA_QUOTES];
const LOCATION_KEY = 'kabi_prayer_location_v1';
const CACHE_KEY = 'kabi_prayer_cache_v1';
const DEFAULT_CITY_ID = '2622';

function toMinutes(hhmm) {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function dateKeyOf(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function findCityById(cityId) {
  for (const island of regions.islands) {
    for (const province of island.provinces) {
      const city = province.cities.find((c) => c.id === cityId);
      if (city) return { islandId: island.id, province: province.name, cityId: city.id, cityName: city.name };
    }
  }
  return null;
}

function defaultLocation() {
  try {
    const raw = localStorage.getItem(LOCATION_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const found = saved?.cityId && findCityById(saved.cityId);
      if (found) return found;
    }
  } catch { /* ignore */ }
  return findCityById(DEFAULT_CITY_ID) || {
    islandId: 'sulawesi',
    province: 'Sulawesi Selatan',
    cityId: DEFAULT_CITY_ID,
    cityName: 'Kota Makassar',
  };
}

function getNextPrayer(schedule) {
  if (!schedule) return null;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  for (const name of PRAYERS) {
    const t = toMinutes(schedule[name]);
    if (t !== null && t > nowMin) return { name, time: schedule[name], diff: t - nowMin };
  }
  const first = toMinutes(schedule.Subuh);
  if (first === null) return null;
  return { name: 'Subuh', time: schedule.Subuh, diff: 24 * 60 - nowMin + first };
}

function offlineSchedule(cityName) {
  const clean = cityName.replace(/^(Kota|Kab\.)\s+/i, '').toLowerCase();
  const key = Object.keys(data.zc).find((k) => k.toLowerCase().split(' (')[0] === clean);
  if (!key) return null;
  return { ...data.zc[key], tanggal: '' };
}

function QuoteCard() {
  const [idx, setIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const quote = QUOTES[idx % QUOTES.length];

  const next = () => {
    setIdx((i) => (i + 1) % QUOTES.length);
    setCopied(false);
    audio.pop();
  };

  const share = async () => {
    const text = `"${quote.text}" - ${quote.source} (Dibagikan dari aplikasi Kabi - Kisah Teladan Nabi)`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      audio.success();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Salin kutipan berikut:', text);
    }
  };

  return (
    <div className="quote-card">
      <div className="quote-card-dots" aria-hidden="true" />
      <div className="quote-top">
        <span className="quote-theme">{quote.theme}</span>
        <div className="quote-actions">
          <button type="button" onClick={next} title="Kutipan Lain" aria-label="Kutipan Lain">⟳</button>
          <button type="button" onClick={share} title="Bagikan Kutipan">
            {copied ? '✓ Disalin!' : '🔗 Bagikan'}
          </button>
        </div>
      </div>
      <div className="quote-body" key={idx}>
        <p className="quote-text"><span aria-hidden="true">❝</span>{quote.text}</p>
        <p className="quote-source">— {quote.source}</p>
      </div>
      <div className="quote-foot">
        <span>Kata penyemangat {idx + 1} dari {QUOTES.length}</span>
        <button type="button" onClick={next}>Kata Lain →</button>
      </div>
    </div>
  );
}

function PrayerCard() {
  const [location, setLocation] = useState(defaultLocation);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [activeIsland, setActiveIsland] = useState(location.islandId);
  const [activeProvince, setActiveProvince] = useState(location.province);
  const [cityQuery, setCityQuery] = useState('');
  const [schedule, setSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('');
  const [dateKey, setDateKey] = useState(dateKeyOf);
  const [retryKey, setRetryKey] = useState(0);
  const [tick, setTick] = useState(0);
  const [alarm, setAlarm] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const cityListRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => t + 1);
      const key = dateKeyOf();
      setDateKey((prev) => (prev === key ? prev : key));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cacheKey = `${location.cityId}:${dateKey}`;
    let cached = null;
    try {
      const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      cached = cache[cacheKey] || null;
    } catch { /* ignore */ }
    setError('');
    setLoading(true);
    if (cached) {
      setSchedule(cached);
      setSource('cache');
    } else {
      setSchedule(null);
    }
    fetch(`https://api.myquran.com/v2/sholat/jadwal/${location.cityId}/${dateKey}`)
      .then((res) => {
        if (!res.ok) throw new Error('Gagal mengambil jadwal.');
        return res.json();
      })
      .then((payload) => {
        if (cancelled) return;
        const jd = payload?.data?.jadwal;
        if (!jd || !jd.subuh) throw new Error('Data jadwal tidak lengkap.');
        const next = {
          Subuh: jd.subuh,
          Dzuhur: jd.dzuhur,
          Ashar: jd.ashar,
          Maghrib: jd.maghrib,
          Isya: jd.isya,
          Imsak: jd.imsak,
          Terbit: jd.terbit,
          tanggal: jd.tanggal || '',
        };
        setSchedule(next);
        setSource('kemenag');
        try {
          const cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
          cache[cacheKey] = next;
          const keys = Object.keys(cache);
          if (keys.length > 24) keys.slice(0, keys.length - 24).forEach((k) => delete cache[k]);
          localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
        } catch { /* ignore quota */ }
      })
      .catch(() => {
        if (cancelled) return;
        if (!cached) {
          const fallback = offlineSchedule(location.cityName);
          if (fallback) {
            setSchedule(fallback);
            setSource('offline');
          } else {
            setSchedule(null);
            setSource('');
            setError('Jadwal sholat belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.');
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [location.cityId, location.cityName, dateKey, retryKey]);

  const next = useMemo(() => getNextPrayer(schedule), [schedule, tick]);
  const totalSec = next ? Math.max(0, Math.floor(next.diff * 60)) : 0;
  const hours = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSec % 60).padStart(2, '0');

  const islandObj = regions.islands.find((i) => i.id === activeIsland);
  const provinceObj = islandObj?.provinces.find((p) => p.name === activeProvince);
  const cityList = useMemo(() => {
    if (!provinceObj) return [];
    const q = cityQuery.trim().toLowerCase();
    return provinceObj.cities.filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [provinceObj, cityQuery]);

  const openPicker = () => {
    setActiveIsland(location.islandId);
    setActiveProvince(location.province);
    setCityQuery('');
    setPickerOpen(true);
    audio.pop();
  };

  const chooseIsland = (id) => {
    setActiveIsland(id);
    setActiveProvince(null);
    setCityQuery('');
    audio.pop();
  };

  const chooseProvince = (name) => {
    setActiveProvince(name);
    setCityQuery('');
    audio.pop();
    if (cityListRef.current) cityListRef.current.scrollTop = 0;
  };

  const chooseCity = (city) => {
    const nextLoc = {
      islandId: activeIsland,
      province: activeProvince,
      cityId: city.id,
      cityName: city.name,
    };
    setLocation(nextLoc);
    try { localStorage.setItem(LOCATION_KEY, JSON.stringify(nextLoc)); } catch { /* ignore */ }
    setPickerOpen(false);
    setCityQuery('');
    audio.success();
  };

  const toggleAlarm = () => {
    if (!schedule || !next) return;
    const value = !alarm;
    setAlarm(value);
    audio.pop();
    if (value) {
      setShowModal(true);
      try {
        if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
      } catch { /* notifications are optional */ }
    }
  };

  const currentIslandName = regions.islands.find((i) => i.id === location.islandId)?.name || '';

  return (
    <div className="prayer-wrap">
      <div className="prayer-location-bar">
        <div className="prayer-location-info">
          <span aria-hidden="true">📍</span>
          <div>
            <strong>{location.cityName}</strong>
            <small>{currentIslandName} › {location.province}</small>
          </div>
        </div>
        <button type="button" className="btn-soft" onClick={() => (pickerOpen ? setPickerOpen(false) : openPicker())}>
          {pickerOpen ? 'Tutup' : 'Ganti Lokasi'}
        </button>
      </div>

      {pickerOpen && (
        <div className="location-picker">
          <p className="loc-step-label">1. Pilih Pulau</p>
          <div className="island-grid">
            {regions.islands.map((island) => (
              <button
                type="button"
                key={island.id}
                className={`island-btn${activeIsland === island.id ? ' active' : ''}`}
                onClick={() => chooseIsland(island.id)}
              >
                {island.name}
              </button>
            ))}
          </div>
          {islandObj && (
            <>
              <p className="loc-step-label">2. Pilih Provinsi di {islandObj.name}</p>
              <div className="province-grid">
                {islandObj.provinces.map((p) => (
                  <button
                    type="button"
                    key={p.name}
                    className={`province-btn${activeProvince === p.name ? ' active' : ''}`}
                    onClick={() => chooseProvince(p.name)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {provinceObj && (
            <>
              <p className="loc-step-label">3. Pilih Kota / Kabupaten ({provinceObj.cities.length})</p>
              <div className="search-box compact loc-search">
                <span aria-hidden="true">🔍</span>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={`Cari kota di ${provinceObj.name}...`}
                  aria-label="Cari kota"
                />
              </div>
              <div className="city-pick-list" ref={cityListRef}>
                {cityList.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    className={`city-pick-btn${c.id === location.cityId ? ' active' : ''}`}
                    onClick={() => chooseCity(c)}
                  >
                    <span>{c.name}</span>
                    {c.id === location.cityId && <strong>✓ Dipilih</strong>}
                  </button>
                ))}
                {cityList.length === 0 && <p className="empty-note small-note">Kota tidak ditemukan.</p>}
              </div>
            </>
          )}
        </div>
      )}

      <div className="prayer-card">
        <div className="prayer-next-top">
          {schedule && next ? (
            <>
              <span className="muted">Berikutnya:</span>
              <strong>{next.name}</strong>
              <span className="muted">dalam</span>
              <span className="countdown">{hours}j {minutes}m {seconds}d</span>
            </>
          ) : (
            <strong>{loading ? 'Memuat jadwal sholat...' : 'Jadwal belum tersedia'}</strong>
          )}
        </div>
        <button type="button" className={`alarm-btn${alarm ? ' on' : ''}`} onClick={toggleAlarm} disabled={!schedule || !next}>
          🔔 {alarm ? 'Alarm Adzan Aktif' : 'Alarm Adzan Senyap'}
        </button>
        <div className="prayer-times">
          {PRAYERS.map((name) => (
            <div key={name} className={`prayer-time${next?.name === name ? ' active' : ''}`}>
              <span>{PRAYER_LABEL[name].toUpperCase()}</span>
              <strong>{schedule?.[name] || '--:--'}</strong>
            </div>
          ))}
        </div>
        <div className="prayer-meta">
          {schedule?.Imsak && <span>Imsak {schedule.Imsak}</span>}
          {schedule?.Terbit && <span>Terbit {schedule.Terbit}</span>}
          {schedule?.tanggal && <span>{schedule.tanggal}</span>}
        </div>
        <p className="prayer-source">
          {source === 'kemenag' && 'Sumber: Kemenag RI (MyQuran) • diperbarui otomatis.'}
          {source === 'cache' && 'Menampilkan jadwal tersimpan. Sedang memperbarui dari Kemenag RI...'}
          {source === 'offline' && 'Mode offline: jadwal cadangan. Sambungkan internet untuk jadwal terbaru.'}
          {error && <span className="prayer-error"> {error} <button type="button" onClick={() => setRetryKey((k) => k + 1)}>Coba lagi</button></span>}
        </p>
      </div>

      {showModal && next && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Panggilan Berkah Adzan" onClick={() => setShowModal(false)}>
          <div className="modal-card alarm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="alarm-modal-icon" aria-hidden="true">🕌</div>
            <p className="eyebrow centered">Panggilan Berkah: Azan Sholat {next.name}</p>
            <h3>Barakallah! Waktu Sholat {next.name} untuk wilayah {location.cityName} telah masuk pada pukul {next.time}</h3>
            <div className="alarm-benefit">
              <strong>Keutamaan Sholat Awal Waktu</strong>
              <p>“Amalan yang paling dicintai Allah adalah sholat pada waktunya.” (HR. Bukhari &amp; Muslim)</p>
            </div>
            <button type="button" className="btn-primary full" onClick={() => { setShowModal(false); audio.sparkle(); }}>
              Saya Siap Sholat Berjamaah 🤲
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home({ account, onNavigate, onContinueReading, lastStoryName }) {
  const modules = [
    { id: 'kisah', label: 'Buku Kisah', emoji: '📚', desc: 'Kisah 25 nabi & 4 petualangan' },
    { id: 'quiz', label: 'Quiz Harian', emoji: '🎯', desc: 'Asah pemahaman' },
    { id: 'hafalan', label: 'Al-Quran & Hadits', emoji: '🤲', desc: '30 juz, 42 hadits Arbain, doa' },
    { id: 'video', label: 'Video Animasi', emoji: '🎬', desc: 'Animasi kisah nabi' },
    { id: 'games', label: 'Kamar Game', emoji: '🎮', desc: '10 game seru' },
  ];

  return (
    <div className="page home-page">
      <section className="hero-card">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content">
          <span className="hero-badge">Assalamu'alaikum, {account.name}!</span>
          <h2>Mari Menjelajah Kisah Cahaya Penerang Iman!</h2>
          <p>Pelajari ketakwaan, mukjizat agung, perjuangan herois dan akhlak mulia para Nabi Allah untuk kesucian hati dan kemurnian akhlak.</p>
          <div className="hero-actions">
            <button type="button" className="btn-amber" onClick={() => { onNavigate('kisah'); audio.pop(); }}>
              Mulai Belajar Kisah →
            </button>
            <button type="button" className="btn-ghost-light" onClick={() => { onNavigate('quiz'); audio.pop(); }}>
              Mainkan Kuis Cilik
            </button>
          </div>
        </div>
        <div className="hero-avatar" aria-hidden="true">👦</div>
      </section>

      <section className="home-grid">
        <div className="panel">
          <div className="panel-title"><span>💭</span><h4>Mutiara Hikmah Shalih</h4></div>
          <QuoteCard />
        </div>
        <div className="panel prayer-panel">
          <div className="panel-title"><span>⏰</span><h4>Jadwal Sholat per Pulau</h4></div>
          <PrayerCard />
        </div>
        <div className="panel last-read-panel">
          <div>
            <div className="panel-title"><span>📖</span><h4>Terakhir Dibaca</h4></div>
            <div className="last-read-box">
              <strong>{lastStoryName || 'Kisah Nabi Adam AS'}</strong>
              <span>Interactive Book Mode</span>
            </div>
          </div>
          <button type="button" className="btn-emerald-full" onClick={onContinueReading}>
            LANJUTKAN MEMBACA
          </button>
        </div>
      </section>

      <section className="modules-section">
        <h3 className="modules-title"><span aria-hidden="true">✨</span> Pilih Modul Pembelajaran Islami:</h3>
        <div className="modules-grid">
          {modules.map((m) => (
            <button type="button" key={m.id} className="module-card" onClick={() => { onNavigate(m.id); audio.pop(); }}>
              <span className="module-emoji" aria-hidden="true">{m.emoji}</span>
              <h4>{m.label}</h4>
              <p>{m.desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
