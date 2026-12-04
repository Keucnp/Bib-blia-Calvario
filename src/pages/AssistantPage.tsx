import React, { useState } from 'react';
import { Loader2, MessageSquarePlus, Send, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getBookByNr } from '../data/bibleCatalog';
import { AiMessage } from '../types/app';

const SUGGESTED_QUESTIONS = [
  'O que significa João 3:16 em seu contexto histórico?',
  'Quem foi Moisés e qual sua importância nas Escrituras?',
  'Qual é a história de José no Egito?',
  'O que a Bíblia ensina sobre casamento e família?',
  'Como desenvolver uma vida de oração constante?',
  'Quais versículos falam sobre fé e esperança?',
  'Como preparar um estudo bíblico sobre a graça de Deus?',
];

export const AssistantPage: React.FC = () => {
  const { user, reading, aiConversations, saveAiConversation, deleteAiConversation } = useApp();

  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentBook = getBookByNr(reading.bookNr);

  const startNewConversation = () => {
    setActiveConvId(undefined);
    setMessages([]);
    setErrorMsg(null);
  };

  const loadConversation = (id: string) => {
    const found = aiConversations.find((c) => c.id === id);
    if (!found) return;
    setActiveConvId(found.id);
    setMessages(found.messages);
    setErrorMsg(null);
  };

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: AiMessage = {
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const resp = await fetch('./api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          contextVerse: `${currentBook.name} ${reading.chapter}`,
        }),
      });
      const ct = resp.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error('O Assistente Bíblico requer o servidor ativo (não disponível em hospedagem estática como GitHub Pages).');
      }
      const data = await resp.json();
      if (!resp.ok || !data.answer) {
        throw new Error(data.error || 'Erro ao obter resposta do Assistente Bíblico.');
      }

      const assistantMsg: AiMessage = {
        role: 'assistant',
        text: data.answer,
        timestamp: new Date().toISOString(),
      };
      const updatedMessages = [...nextMessages, assistantMsg];
      setMessages(updatedMessages);

      if (user && user.emailVerified) {
        const savedId = await saveAiConversation({
          id: activeConvId,
          title: trimmed.slice(0, 100),
          messages: updatedMessages,
        });
        if (savedId) setActiveConvId(savedId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao consultar o assistente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Assistente Bíblico — Bíblia App Calvário
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tire dúvidas sobre versículos, personagens, contexto histórico e temas bíblicos com fidelidade às Escrituras.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewConversation}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-4 py-2.5 text-xs font-semibold transition-colors min-h-[42px] shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Nova conversa
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation History Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Histórico de perguntas</h2>
          {!user ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Entre na sua conta para salvar e consultar seu histórico de estudos.
            </p>
          ) : aiConversations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Suas conversas anteriores aparecerão aqui.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {aiConversations.map((c) => (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition-colors ${
                    activeConvId === c.id
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadConversation(c.id)}
                    className="flex-1 text-left truncate"
                  >
                    {c.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAiConversation(c.id)}
                    className="p-1 text-slate-400 hover:text-red-600"
                    title="Excluir conversa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Chat Area */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-[540px] max-h-[75vh]">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Apoio ao Estudo Bíblico · Contexto atual: {currentBook.name} {reading.chapter}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4 py-4">
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Olá! Sou o <strong>Assistente Bíblico do Bíblia App Calvário</strong>. Posso ajudar com significados de versículos, contexto histórico e cultural, personagens bíblicos e roteiros de estudo — sempre diferenciando o texto bíblico de interpretações teológicas.
                </p>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Sugestões de perguntas:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="text-left rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-amber-500/60 hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#0F2342] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
                Consultando referências e contexto bíblico...
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="p-4 border-t border-slate-100 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre um versículo, tema ou livro bíblico..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white px-5 py-3 text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Enviar
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
