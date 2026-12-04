import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Timer,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_BOOKS, BIBLE_TRANSLATIONS, getBookByNr } from '../data/bibleCatalog';

const VOICES = [
  { id: 'Kore', label: 'Clara (Serena)' },
  { id: 'Charon', label: 'Mateus (Grave e Pausada)' },
  { id: 'Zephyr', label: 'Helena (Suave)' },
  { id: 'Puck', label: 'Lucas (Expressiva)' },
];

export const AudioBiblePage: React.FC = () => {
  const { reading, openBibleAt, toast } = useApp();
  const [bookNr, setBookNr] = useState(reading.bookNr);
  const [chapter, setChapter] = useState(reading.chapter);
  const [translation, setTranslation] = useState(reading.translation);
  const [voiceName, setVoiceName] = useState('Kore');

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [continuousPlay, setContinuousPlay] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bookMeta = getBookByNr(bookNr);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutes === null) {
      setSleepRemaining(null);
      return;
    }
    setSleepRemaining(sleepMinutes * 60);
    const interval = setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          audioRef.current?.pause();
          setIsPlaying(false);
          setSleepMinutes(null);
          toast('Temporizador concluído. Reprodução pausada.', 'info');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepMinutes, toast]);

  const loadAndPlayChapter = async (targetBook: number, targetChapter: number) => {
    setLoadingAudio(true);
    setErrorMsg(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    try {
      const resp = await fetch('./api/ai/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookNr: targetBook,
          chapter: targetChapter,
          translation,
          voiceName,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('A narração neural em áudio requer o servidor ativo (não disponível em hospedagem estática como GitHub Pages).');
      }
      const data = await resp.json();
      if (!resp.ok || !data.audioBase64) {
        throw new Error(data.error || 'Áudio indisponível para este capítulo.');
      }

      const byteChars = atob(data.audioBase64);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNums)], { type: data.mimeType || 'audio/wav' });
      const url = URL.createObjectURL(blob);
      setAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });

      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.playbackRate = playbackRate;
          audioRef.current.volume = volume;
          audioRef.current
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      }, 80);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao gerar narração bíblica.');
    } finally {
      setLoadingAudio(false);
    }
  };

  const togglePlay = () => {
    if (!audioUrl) {
      void loadAndPlayChapter(bookNr, chapter);
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const skipSeconds = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
  };

  const handleNextChapter = () => {
    let nextB = bookNr;
    let nextC = chapter + 1;
    if (nextC > bookMeta.chapters) {
      if (bookNr < 66) {
        nextB = bookNr + 1;
        nextC = 1;
      } else {
        return;
      }
    }
    setBookNr(nextB);
    setChapter(nextC);
    void loadAndPlayChapter(nextB, nextC);
  };

  const handlePrevChapter = () => {
    let prevB = bookNr;
    let prevC = chapter - 1;
    if (prevC < 1) {
      if (bookNr > 1) {
        prevB = bookNr - 1;
        prevC = getBookByNr(prevB).chapters;
      } else {
        return;
      }
    }
    setBookNr(prevB);
    setChapter(prevC);
    void loadAndPlayChapter(prevB, prevC);
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Bíblia em Áudio
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ouça os capítulos das Escrituras com narração em português gerada sob demanda a partir do texto bíblico real.
        </p>
      </div>

      {/* Chapter & Voice Selector */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Livro</label>
            <select
              value={bookNr}
              onChange={(e) => {
                setBookNr(Number(e.target.value));
                setChapter(1);
                setAudioUrl(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              {BIBLE_BOOKS.map((b) => (
                <option key={b.nr} value={b.nr}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Capítulo</label>
            <select
              value={chapter}
              onChange={(e) => {
                setChapter(Number(e.target.value));
                setAudioUrl(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white font-tabular"
            >
              {Array.from({ length: bookMeta.chapters }, (_, i) => i + 1).map((c) => (
                <option key={c} value={c}>
                  Capítulo {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Tradução</label>
            <select
              value={translation}
              onChange={(e) => {
                setTranslation(e.target.value as typeof translation);
                setAudioUrl(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              {BIBLE_TRANSLATIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Voz</label>
            <select
              value={voiceName}
              onChange={(e) => {
                setVoiceName(e.target.value);
                setAudioUrl(null);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Audio Player Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#0F2342] text-white p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Headphones className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs text-amber-300 font-medium">
                {BIBLE_TRANSLATIONS.find((t) => t.id === translation)?.name}
              </div>
              <h2 className="text-2xl font-semibold font-editorial">
                {bookMeta.name} {chapter}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openBibleAt(bookNr, chapter, translation)}
            className="rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-medium transition-colors"
          >
            Ler texto
          </button>
        </div>

        {/* Hidden HTML Audio */}
        <audio
          ref={audioRef}
          src={audioUrl || undefined}
          onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
          onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
          onEnded={() => {
            setIsPlaying(false);
            if (continuousPlay) handleNextChapter();
          }}
        />

        {/* Progress Bar */}
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (audioRef.current) audioRef.current.currentTime = val;
              setCurrentTime(val);
            }}
            disabled={!audioUrl}
            aria-label="Progresso do áudio"
            className="w-full accent-amber-400 cursor-pointer"
          />
          <div className="flex justify-between text-xs font-tabular text-slate-300">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={handlePrevChapter}
            title="Capítulo anterior"
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
          >
            <SkipBack className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => skipSeconds(-15)}
            disabled={!audioUrl}
            title="Voltar 15 segundos"
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={loadingAudio}
            className="w-16 h-16 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0F2342] flex items-center justify-center shadow-lg transition-transform active:scale-95 disabled:opacity-60"
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
          >
            {loadingAudio ? (
              <Loader2 className="w-7 h-7 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-7 h-7" />
            ) : (
              <Play className="w-7 h-7 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => skipSeconds(15)}
            disabled={!audioUrl}
            title="Avançar 15 segundos"
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 transition-colors"
          >
            <RotateCw className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNextChapter}
            title="Próximo capítulo"
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>

        {/* Speed, Volume, Sleep Timer, Auto-advance */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-300 mr-1">Velocidade:</span>
            {[0.8, 1, 1.25, 1.5].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => {
                  setPlaybackRate(rate);
                  if (audioRef.current) audioRef.current.playbackRate = rate;
                }}
                className={`px-2.5 py-1 rounded-lg font-tabular ${
                  playbackRate === rate ? 'bg-amber-400 text-[#0F2342] font-semibold' : 'bg-white/10 text-slate-200'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-slate-300" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (audioRef.current) audioRef.current.volume = v;
              }}
              aria-label="Volume"
              className="w-24 accent-amber-400"
            />
          </div>

          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-slate-300" />
            <select
              value={sleepMinutes ?? ''}
              onChange={(e) => setSleepMinutes(e.target.value ? Number(e.target.value) : null)}
              className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-white"
            >
              <option value="" className="text-slate-900">
                Temporizador: Desligado
              </option>
              <option value="5" className="text-slate-900">
                5 minutos
              </option>
              <option value="15" className="text-slate-900">
                15 minutos
              </option>
              <option value="30" className="text-slate-900">
                30 minutos
              </option>
            </select>
            {sleepRemaining !== null && (
              <span className="font-tabular text-amber-300">{formatTime(sleepRemaining)}</span>
            )}
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={continuousPlay}
              onChange={(e) => setContinuousPlay(e.target.checked)}
              className="accent-amber-400 rounded"
            />
            <span>Reprodução contínua</span>
          </label>
        </div>
      </div>
    </div>
  );
};
