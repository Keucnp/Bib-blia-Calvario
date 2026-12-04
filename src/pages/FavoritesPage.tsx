import React, { useMemo, useState } from 'react';
import { BookOpen, Bookmark, Copy, Folder, Image as ImageIcon, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HighlightColor } from '../types/app';

const COLOR_DOT: Record<HighlightColor, string> = {
  gold: 'bg-amber-400',
  sky: 'bg-sky-400',
  emerald: 'bg-emerald-400',
  rose: 'bg-rose-400',
  violet: 'bg-violet-400',
};

export const FavoritesPage: React.FC = () => {
  const { highlights, updateHighlight, removeHighlight, openBibleAt, openVerseImageEditor, toast } = useApp();
  const [folderFilter, setFolderFilter] = useState('Todas');
  const [colorFilter, setColorFilter] = useState<'all' | HighlightColor>('all');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  const folders = useMemo(() => {
    const s = new Set<string>(['Todas', 'Geral', 'Destaques', 'Promessas', 'Versículo do Dia']);
    highlights.forEach((h) => s.add(h.folder));
    return Array.from(s);
  }, [highlights]);

  const filtered = useMemo(() => {
    return highlights.filter((h) => {
      if (folderFilter !== 'Todas' && h.folder !== folderFilter) return false;
      if (colorFilter !== 'all' && h.color !== colorFilter) return false;
      return true;
    });
  }, [colorFilter, folderFilter, highlights]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
          Marcadores e Favoritos
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Organize seus versículos favoritos e passagens destacadas em pastas personalizadas e cores de marcação.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {folders.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFolderFilter(f)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap ${
                folderFilter === f
                  ? 'bg-[#0F2342] text-white dark:bg-amber-500 dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              {f}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setColorFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
              colorFilter === 'all' ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-500'
            }`}
          >
            Todas cores
          </button>
          {(Object.keys(COLOR_DOT) as HighlightColor[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColorFilter(c)}
              className={`w-6 h-6 rounded-full ${COLOR_DOT[c]} ${
                colorFilter === c ? 'ring-2 ring-offset-2 ring-[#0F2342] dark:ring-amber-400' : 'opacity-70 hover:opacity-100'
              }`}
              aria-label={`Filtrar cor ${c}`}
            />
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <Bookmark className="w-8 h-8 text-amber-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
            Nenhum versículo marcado nesta pasta
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Abra a Bíblia Digital e toque sobre qualquer versículo para destacar ou favoritar.
          </p>
          <button
            type="button"
            onClick={() => openBibleAt(43, 3)}
            className="mt-4 rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-xs font-semibold"
          >
            Ir para leitura bíblica
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((h) => (
            <article
              key={h.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className={`w-3 h-3 rounded-full ${COLOR_DOT[h.color]}`} />
                  <span className="text-sm font-semibold text-[#0F2342] dark:text-amber-300">
                    {h.bookName} {h.chapter}:{h.verse}
                  </span>
                  <span className="text-xs text-slate-400">
                    · {h.translation.toUpperCase()} · Pasta: {h.folder}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFolderId(h.id);
                      setNewFolderName(h.folder);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Mover pasta
                  </button>
                  <button
                    type="button"
                    onClick={() => openVerseImageEditor(h.verseText, `${h.bookName} ${h.chapter}:${h.verse}`)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Criar imagem"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`"${h.verseText}" — ${h.bookName} ${h.chapter}:${h.verse}`);
                        toast('Versículo copiado.', 'success');
                      } catch {
                        toast('Não foi possível copiar automaticamente.', 'error');
                      }
                    }}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Copiar"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openBibleAt(h.bookNr, h.chapter)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Abrir
                  </button>
                  <button
                    type="button"
                    onClick={() => removeHighlight(h.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                    title="Remover"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-base font-editorial text-slate-800 dark:text-slate-100 leading-relaxed">
                “{h.verseText}”
              </p>

              {editingFolderId === h.id && (
                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Nome da pasta personalizada"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await updateHighlight(h.id, { folder: newFolderName.trim() || 'Geral' });
                      setEditingFolderId(null);
                      toast('Pasta atualizada.', 'success');
                    }}
                    className="rounded-xl bg-[#0F2342] text-white px-3 py-1.5 text-xs font-semibold"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingFolderId(null)}
                    className="text-xs text-slate-500 px-2"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
