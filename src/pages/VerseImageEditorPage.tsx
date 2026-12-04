import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { APP_IMAGES } from '../data/plansAndDevotionals';

const BACKGROUNDS = [
  { id: 'sky', label: 'Crepúsculo Sereno', src: APP_IMAGES.verseSky, type: 'image' as const },
  { id: 'forest', label: 'Luz na Floresta', src: APP_IMAGES.verseForest, type: 'image' as const },
  { id: 'morning', label: 'Monte das Oliveiras', src: APP_IMAGES.heroMorning, type: 'image' as const },
  { id: 'sanctuary', label: 'Santuário', src: APP_IMAGES.prayerSanctuary, type: 'image' as const },
  { id: 'navy', label: 'Azul-Marinho & Ouro', src: '#0F2342', type: 'gradient' as const },
  { id: 'ivory', label: 'Marfim Editorial', src: '#F8F5EE', type: 'solid' as const },
];

export const VerseImageEditorPage: React.FC = () => {
  const { verseForImageEditor, toast } = useApp();

  const [verseText, setVerseText] = useState(
    verseForImageEditor?.text ||
      'O Senhor é o meu pastor; de nada terei falta.'
  );
  const [reference, setReference] = useState(verseForImageEditor?.reference || 'Salmos 23:1');
  const [bgId, setBgId] = useState('sky');
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#FBBF24');
  const [fontFamily, setFontFamily] = useState<'Fraunces, Georgia, serif' | '"Plus Jakarta Sans", sans-serif'>(
    'Fraunces, Georgia, serif'
  );
  const [fontSize, setFontSize] = useState(44);
  const [position, setPosition] = useState<'top' | 'center' | 'bottom'>('center');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (verseForImageEditor) {
      setVerseText(verseForImageEditor.text);
      setReference(verseForImageEditor.reference);
    }
  }, [verseForImageEditor]);

  useEffect(() => {
    const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[0];
    if (bg.id === 'ivory') {
      setTextColor('#0F2342');
      setAccentColor('#A67521');
    } else if (textColor === '#0F2342') {
      setTextColor('#FFFFFF');
      setAccentColor('#FBBF24');
    }
  }, [bgId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;

    const drawText = () => {
      // Decorative subtle hairline frame
      ctx.strokeStyle = accentColor;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      ctx.strokeRect(56, 56, width - 112, height - 112);
      ctx.globalAlpha = 1;

      // Wrap text
      ctx.fillStyle = textColor;
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxWidth = width - 190;
      const words = `“${verseText}”`.split(' ');
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);

      const lineHeight = fontSize * 1.38;
      const totalHeight = lines.length * lineHeight;

      let startY = height / 2 - totalHeight / 2;
      if (position === 'top') startY = 220;
      if (position === 'bottom') startY = height - totalHeight - 280;

      lines.forEach((line, idx) => {
        ctx.fillText(line, width / 2, startY + idx * lineHeight);
      });

      // Reference
      ctx.fillStyle = accentColor;
      ctx.font = `700 32px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(reference.toUpperCase(), width / 2, startY + totalHeight + 64);

      // Brand watermark discreetly at bottom
      ctx.fillStyle = textColor;
      ctx.globalAlpha = 0.65;
      ctx.font = `500 22px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('BÍBLIA APP CALVÁRIO', width / 2, height - 105);
      ctx.globalAlpha = 1;
    };

    const bg = BACKGROUNDS.find((b) => b.id === bgId) ?? BACKGROUNDS[0];
    if (bg.type === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#091529');
      grad.addColorStop(1, '#1B3B6F');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      drawText();
    } else if (bg.type === 'solid') {
      ctx.fillStyle = bg.src;
      ctx.fillRect(0, 0, width, height);
      drawText();
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const scale = Math.max(width / img.width, height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
        // Contrast scrim
        ctx.fillStyle = 'rgba(10, 22, 42, 0.48)';
        ctx.fillRect(0, 0, width, height);
        drawText();
      };
      img.src = bg.src;
    }
  }, [accentColor, bgId, fontFamily, fontSize, position, reference, textColor, verseText]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `biblia-viva-${reference.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
    toast('Imagem exportada em PNG!', 'success');
  };

  const handleShareImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], 'versiculo-biblia-viva.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: reference,
            text: `"${verseText}" — ${reference}`,
            files: [file],
          });
        } catch {
          // user cancelled
        }
      } else {
        handleDownloadPng();
      }
    }, 'image/png');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Criador de Imagens com Versículos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Personalize tipografia, plano de fundo, cores e exporte em PNG de alta resolução para compartilhar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Texto do versículo
            </label>
            <textarea
              rows={3}
              value={verseText}
              onChange={(e) => setVerseText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Referência bíblica
            </label>
            <input
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Modelo de fundo
            </label>
            <div className="grid grid-cols-3 gap-2">
              {BACKGROUNDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBgId(b.id)}
                  className={`rounded-xl border p-2 text-xs font-medium text-left transition-colors ${
                    bgId === b.id
                      ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-500/10 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tipografia
              </label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as typeof fontFamily)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="Fraunces, Georgia, serif">Fraunces (Editorial)</option>
                <option value='"Plus Jakarta Sans", sans-serif'>Plus Jakarta (Moderna)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Posição do texto
              </label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as typeof position)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value="top">Superior</option>
                <option value="center">Centralizado</option>
                <option value="bottom">Inferior</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 items-center">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Cor do texto
              </label>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-full h-10 rounded-lg cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Cor destaque
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-10 rounded-lg cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Tamanho ({fontSize}px)
              </label>
              <input
                type="range"
                min={28}
                max={64}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full accent-[#0F2342]"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white py-3 text-xs font-semibold min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              Exportar PNG
            </button>
            <button
              type="button"
              onClick={handleShareImage}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-5 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
            >
              <Share2 className="w-4 h-4" />
              Compartilhar
            </button>
          </div>
        </div>

        {/* Live Preview Canvas */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg bg-slate-900">
            <canvas ref={canvasRef} className="w-full h-auto block" />
          </div>
        </div>
      </div>
    </div>
  );
};
