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
import { fetchBibleChapter } from '../lib/bibleApi';

const VOICES = [
  { id: 'Kore', label: 'Clara (Serena)' },
  { id: 'Charon', label: 'Mateus (Grave e Pausada)' },
  { id: 'Zephyr', label: 'Helena (Suave)' },
  { id: 'Puck', label: 'Lucas (Expressiva)' },
];

type AudioMode = 'neural' | 'speech';

export const AudioBiblePage: React.FC = () => {
  const { reading, openBibleAt, toast } = useApp();
  const [bookNr, setBookNr] = useState(reading.bookNr);
  const [chapter, setChapter] = useState(reading.chapter);
  const [translation, setTranslation] = useState(reading.translation);
  const [voiceName, setVoiceName] = useState('Kore');

  const [audioMode, setAudioMode] = useState<AudioMode>('neural');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Browser Web Speech fallback state (works natively on GitHub Pages)
  const [speechVerses, setSpeechVerses] = useState<Array<{ verse: number; text: string }>>([]);
  const [speechIndex, setSpeechIndex] = useState(0);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedBrowserVoiceURI, setSelectedBrowserVoiceURI] = useState<string>('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(0.9);
  const [continuousPlay, setContinuousPlay] = useState(true);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechSessionRef = useRef(0);
  const speechVersesRef = useRef<Array<{ verse: number; text: string }>>([]);
  const speechIndexRef = useRef(0);
  const playbackRateRef = useRef(playbackRate);
  const volumeRef = useRef(volume);
  const continuousPlayRef = useRef(continuousPlay);
  const bookNrRef = useRef(bookNr);
  const chapterRef = useRef(chapter);
  const browserVoiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const bookMeta = getBookByNr(bookNr);

  playbackRateRef.current = playbackRate;
  volumeRef.current = volume;
  continuousPlayRef.current = continuousPlay;
  bookNrRef.current = bookNr;
  chapterRef.current = chapter;

  const stopSpeech = () => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Load available Portuguese browser voices for static fallback
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const updateVoices = () => {
      const all = window.speechSynthesis.getVoices();
      const pt = all.filter((v) => v.lang.toLowerCase().startsWith('pt'));
      const list = pt.length > 0 ? pt : all;
      setBrowserVoices(list);
      if (list.length > 0) {
        const preferred =
          list.find((v) => v.lang.toLowerCase() === 'pt-br' && v.localService) ||
          list.find((v) => v.lang.toLowerCase() === 'pt-br') ||
          list[0];
        setSelectedBrowserVoiceURI((prev) => prev || preferred.voiceURI);
      }
    };
    updateVoices();
    window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
    };
  }, []);

  useEffect(() => {
    browserVoiceRef.current =
      browserVoices.find((v) => v.voiceURI === selectedBrowserVoiceURI) || browserVoices[0] || null;
  }, [browserVoices, selectedBrowserVoiceURI]);

  useEffect(() => {
    return () => {
      stopSpeech();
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
          stopSpeech();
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

  const speakVerseAt = (
    index: number,
    verses: Array<{ verse: number; text: string }>,
    targetBook: number,
    targetChapter: number,
    sessionId: number
  ) => {
    if (sessionId !== speechSessionRef.current) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Este navegador não suporta síntese de voz.');
      setIsPlaying(false);
      return;
    }

    if (index >= verses.length) {
      setIsPlaying(false);
      setSpeechIndex(0);
      speechIndexRef.current = 0;
      if (continuousPlayRef.current) {
        const meta = getBookByNr(targetBook);
        let nextB = targetBook;
        let nextC = targetChapter + 1;
        if (nextC > meta.chapters) {
          if (targetBook < 66) {
            nextB = targetBook + 1;
            nextC = 1;
          } else {
            return;
          }
        }
        setBookNr(nextB);
        setChapter(nextC);
        void loadAndPlayChapter(nextB, nextC);
      }
      return;
    }

    const safeIdx = Math.max(0, index);
    speechIndexRef.current = safeIdx;
    setSpeechIndex(safeIdx);

    const item = verses[safeIdx];
    const bookName = getBookByNr(targetBook).name;
    const textToSpeak =
      safeIdx === 0
        ? `${bookName}, capítulo ${targetChapter}. Versículo ${item.verse}. ${item.text}`
        : `${item.text}`;

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = browserVoiceRef.current?.lang || 'pt-BR';
    if (browserVoiceRef.current) {
      utterance.voice = browserVoiceRef.current;
    }
    utterance.rate = playbackRateRef.current;
    utterance.volume = volumeRef.current;

    utterance.onend = () => {
      if (sessionId !== speechSessionRef.current) return;
      speakVerseAt(safeIdx + 1, verses, targetBook, targetChapter, sessionId);
    };

    utterance.onerror = (ev) => {
      if (sessionId !== speechSessionRef.current) return;
      if (ev.error === 'interrupted' || ev.error === 'canceled') return;
      setIsPlaying(false);
      setErrorMsg('Não foi possível reproduzir o áudio neste navegador.');
    };

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
  };

  const startBrowserSpeechForChapter = async (targetBook: number, targetChapter: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      throw new Error('Este navegador não suporta leitura em áudio nativa.');
    }
    const chData = await fetchBibleChapter(translation, targetBook, targetChapter);
    if (!chData.verses || chData.verses.length === 0) {
      throw new Error('Capítulo sem texto disponível para narração.');
    }
    stopSpeech();
    const sessionId = speechSessionRef.current;
    speechVersesRef.current = chData.verses;
    setSpeechVerses(chData.verses);
    setSpeechIndex(0);
    speechIndexRef.current = 0;
    setAudioMode('speech');
    speakVerseAt(0, chData.verses, targetBook, targetChapter, sessionId);
  };

  const loadAndPlayChapter = async (targetBook: number, targetChapter: number) => {
    setLoadingAudio(true);
    setErrorMsg(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    stopSpeech();

    try {
      let neuralOk = false;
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
        if (resp.ok && ct.includes('application/json')) {
          const data = await resp.json();
          if (data.audioBase64) {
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
            setAudioMode('neural');
            setSpeechVerses([]);
            neuralOk = true;

            setTimeout(() => {
              if (audioRef.current) {
                audioRef.current.playbackRate = playbackRateRef.current;
                audioRef.current.volume = volumeRef.current;
                audioRef.current
                  .play()
                  .then(() => setIsPlaying(true))
                  .catch(() => setIsPlaying(false));
              }
            }, 80);
          }
        }
      } catch {
        // Fallback to browser SpeechSynthesis below (e.g. GitHub Pages static hosting)
      }

      if (!neuralOk) {
        await startBrowserSpeechForChapter(targetBook, targetChapter);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao gerar narração bíblica.');
    } finally {
      setLoadingAudio(false);
    }
  };

  const togglePlay = () => {
    if (audioMode === 'speech' && speechVersesRef.current.length > 0) {
      if (isPlaying) {
        stopSpeech();
        setIsPlaying(false);
      } else {
        stopSpeech();
        const sessionId = speechSessionRef.current;
        speakVerseAt(
          speechIndexRef.current,
          speechVersesRef.current,
          bookNrRef.current,
          chapterRef.current,
          sessionId
        );
      }
      return;
    }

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
    if (audioMode === 'speech' && speechVersesRef.current.length > 0) {
      const step = delta < 0 ? -1 : 1;
      const targetIdx = Math.max(0, Math.min(speechVersesRef.current.length - 1, speechIndexRef.current + step));
      stopSpeech();
      const sessionId = speechSessionRef.current;
      speakVerseAt(targetIdx, speechVersesRef.current, bookNrRef.current, chapterRef.current, sessionId);
      return;
    }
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

  const hasLoadedAudio = audioMode === 'speech' ? speechVerses.length > 0 : Boolean(audioUrl);
  const activeSpeechVerse = audioMode === 'speech' ? speechVerses[speechIndex] : null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Bíblia em Áudio
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ouça os capítulos das Escrituras em português diretamente no navegador ou com narração neural quando o servidor estiver ativo.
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
                stopSpeech();
                setBookNr(Number(e.target.value));
                setChapter(1);
                setAudioUrl(null);
                setSpeechVerses([]);
                setIsPlaying(false);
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
                stopSpeech();
                setChapter(Number(e.target.value));
                setAudioUrl(null);
                setSpeechVerses([]);
                setIsPlaying(false);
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
                stopSpeech();
                setTranslation(e.target.value as typeof translation);
                setAudioUrl(null);
                setSpeechVerses([]);
                setIsPlaying(false);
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
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              {audioMode === 'speech' && browserVoices.length > 0 ? 'Voz do dispositivo' : 'Voz'}
            </label>
            {audioMode === 'speech' && browserVoices.length > 0 ? (
              <select
                value={selectedBrowserVoiceURI}
                onChange={(e) => {
                  setSelectedBrowserVoiceURI(e.target.value);
                  if (isPlaying && speechVersesRef.current.length > 0) {
                    const chosen = browserVoices.find((v) => v.voiceURI === e.target.value) || null;
                    browserVoiceRef.current = chosen;
                    stopSpeech();
                    const sessionId = speechSessionRef.current;
                    speakVerseAt(
                      speechIndexRef.current,
                      speechVersesRef.current,
                      bookNrRef.current,
                      chapterRef.current,
                      sessionId
                    );
                  }
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
              >
                {browserVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            ) : (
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
            )}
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
                {audioMode === 'speech' && speechVerses.length > 0 ? ' · Voz do navegador' : ''}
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

        {activeSpeechVerse && (
          <div className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-slate-200 leading-relaxed">
            <span className="font-semibold text-amber-300 mr-2 font-tabular">
              {bookMeta.name} {chapter}:{activeSpeechVerse.verse}
            </span>
            {activeSpeechVerse.text}
          </div>
        )}

        {/* Hidden HTML Audio (Neural server mode) */}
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
          {audioMode === 'speech' && speechVerses.length > 0 ? (
            <>
              <input
                type="range"
                min={0}
                max={Math.max(0, speechVerses.length - 1)}
                value={speechIndex}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setSpeechIndex(idx);
                  speechIndexRef.current = idx;
                  if (isPlaying) {
                    stopSpeech();
                    const sessionId = speechSessionRef.current;
                    speakVerseAt(idx, speechVersesRef.current, bookNrRef.current, chapterRef.current, sessionId);
                  }
                }}
                aria-label="Progresso por versículo"
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-xs font-tabular text-slate-300">
                <span>Versículo {speechVerses[speechIndex]?.verse ?? 1}</span>
                <span>{speechVerses.length} versículos</span>
              </div>
            </>
          ) : (
            <>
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
            </>
          )}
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
            disabled={!hasLoadedAudio}
            title={audioMode === 'speech' ? 'Versículo anterior' : 'Voltar 15 segundos'}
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
            disabled={!hasLoadedAudio}
            title={audioMode === 'speech' ? 'Próximo versículo' : 'Avançar 15 segundos'}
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
                  playbackRateRef.current = rate;
                  if (audioRef.current) audioRef.current.playbackRate = rate;
                  if (audioMode === 'speech' && isPlaying && speechVersesRef.current.length > 0) {
                    stopSpeech();
                    const sessionId = speechSessionRef.current;
                    speakVerseAt(
                      speechIndexRef.current,
                      speechVersesRef.current,
                      bookNrRef.current,
                      chapterRef.current,
                      sessionId
                    );
                  }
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
                volumeRef.current = v;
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
              onChange={(e) => {
                setContinuousPlay(e.target.checked);
                continuousPlayRef.current = e.target.checked;
              }}
              className="accent-amber-400 rounded"
            />
            <span>Reprodução contínua</span>
          </label>
        </div>
      </div>
    </div>
  );
};
