import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, NotebookPen, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BIBLE_BOOKS } from '../data/bibleCatalog';
import { NoteItem } from '../types/app';

export const NotesPage: React.FC = () => {
  const { notes, saveNote, removeNote, openBibleAt } = useApp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Estudo Bíblico');
  const [bookNr, setBookNr] = useState<number | ''>('');
  const [chapter, setChapter] = useState<number | ''>('');
  const [verse, setVerse] = useState<number | ''>('');
  const [isFavorite, setIsFavorite] = useState(false);

  const categories = useMemo(() => {
    const s = new Set<string>(['Todas', 'Estudo Bíblico', 'Sermões', 'Devocionais', 'Oração']);
    notes.forEach((n) => s.add(n.category));
    return Array.from(s);
  }, [notes]);

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (categoryFilter !== 'Todas' && n.category !== categoryFilter) return false;
      if (onlyFavorites && !n.isFavorite) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.bookName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, notes, onlyFavorites, search]);

  const openNew = () => {
    setEditingNote(null);
    setTitle('');
    setContent('');
    setCategory('Estudo Bíblico');
    setBookNr('');
    setChapter('');
    setVerse('');
    setIsFavorite(false);
    setModalOpen(true);
  };

  const openEdit = (n: NoteItem) => {
    setEditingNote(n);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setBookNr(n.bookNr || '');
    setChapter(n.chapter || '');
    setVerse(n.verse || '');
    setIsFavorite(n.isFavorite);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bookMeta = bookNr ? BIBLE_BOOKS.find((b) => b.nr === Number(bookNr)) : undefined;
    await saveNote({
      id: editingNote?.id,
      title,
      content,
      category: category.trim() || 'Estudo Bíblico',
      bookNr: bookMeta?.nr,
      bookName: bookMeta?.name,
      chapter: chapter ? Number(chapter) : undefined,
      verse: verse ? Number(verse) : undefined,
      isFavorite,
      isPrivate: true,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Caderno de Anotações
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Suas anotações particulares de estudos bíblicos, sermões e meditações vinculadas às Escrituras.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-5 py-2.5 text-xs font-semibold transition-colors min-h-[42px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          Nova anotação
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar em suas anotações..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium border transition-colors ${
              onlyFavorites
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Favoritas
          </button>
        </div>
      </div>

      {/* Notes Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <NotebookPen className="w-8 h-8 text-amber-500 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
            Nenhuma anotação encontrada
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Crie sua primeira anotação para guardar estudos e referências bíblicas sincronizadas.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="mt-4 rounded-xl bg-[#0F2342] text-white px-5 py-2.5 text-xs font-semibold"
          >
            Criar anotação
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <article
              key={n.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {n.category}
                    {n.bookName ? ` · ${n.bookName} ${n.chapter || 1}${n.verse ? `:${n.verse}` : ''}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      saveNote({
                        id: n.id,
                        title: n.title,
                        content: n.content,
                        category: n.category,
                        bookNr: n.bookNr,
                        bookName: n.bookName,
                        chapter: n.chapter,
                        verse: n.verse,
                        isFavorite: !n.isFavorite,
                        isPrivate: n.isPrivate,
                      })
                    }
                    className={n.isFavorite ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}
                    title="Favoritar anotação"
                  >
                    <Star className={`w-4 h-4 ${n.isFavorite ? 'fill-amber-400' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-2 text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                  {n.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line line-clamp-5 leading-relaxed">
                  {n.content}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                {n.bookNr && n.chapter ? (
                  <button
                    type="button"
                    onClick={() => openBibleAt(n.bookNr!, n.chapter!)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2342] dark:text-amber-300 hover:underline"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Abrir texto bíblico
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Anotação particular</span>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(n)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Editar"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeNote(n.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Note Editor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                {editingNote ? 'Editar Anotação' : 'Nova Anotação'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Título</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título da anotação"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Categoria</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFavorite}
                    onChange={(e) => setIsFavorite(e.target.checked)}
                    className="accent-amber-500"
                  />
                  Marcar como favorita
                </label>
              </div>
            </div>

            {/* Optional Bible Reference */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Livro (opcional)
                </label>
                <select
                  value={bookNr}
                  onChange={(e) => setBookNr(e.target.value ? Number(e.target.value) : '')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Nenhum</option>
                  {BIBLE_BOOKS.map((b) => (
                    <option key={b.nr} value={b.nr}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Capítulo
                </label>
                <input
                  type="number"
                  min={1}
                  max={150}
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value ? Number(e.target.value) : '')}
                  placeholder="Cap."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-tabular text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Versículo
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={verse}
                  onChange={(e) => setVerse(e.target.value ? Number(e.target.value) : '')}
                  placeholder="Vers."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-2 text-xs font-tabular text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Conteúdo</label>
              <textarea
                rows={6}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Escreva suas reflexões..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Cancelar
              </button>
              <button type="submit" className="rounded-xl bg-[#0F2342] text-white px-5 py-2 text-xs font-semibold">
                Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
