import React, { useEffect, useState } from 'react';
import { collection, getDocs, onSnapshot, query, where } from '../lib/localFirestore';
import { Flag, Heart, MessageCircle, Plus, Send, ShieldBan, UserPlus, Users, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { CommunityPostItem, PostCommentItem, UserPublicProfile } from '../types/app';

export const CommunityPage: React.FC = () => {
  const {
    user,
    communityPosts,
    studyGroups,
    friendships,
    createCommunityPost,
    togglePostLike,
    addPostComment,
    createStudyGroup,
    joinStudyGroup,
    sendFriendRequest,
    updateFriendshipStatus,
    reportContent,
    setShowAuthModal,
  } = useApp();

  const [tab, setTab] = useState<'feed' | 'grupos' | 'amigos'>('feed');
  const [postType, setPostType] = useState<CommunityPostItem['type']>('reflection');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postVerseRef, setPostVerseRef] = useState('');

  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsMap, setCommentsMap] = useState<Record<string, PostCommentItem[]>>({});
  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [commentDraft, setCommentDraft] = useState('');

  // Groups
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupTopic, setGroupTopic] = useState('');
  const [groupDesc, setGroupDesc] = useState('');

  // Users directory for friendships
  const [directoryUsers, setDirectoryUsers] = useState<UserPublicProfile[]>([]);

  useEffect(() => {
    if (!user) return;
    getDocs(query(collection(db, 'users'), where('uid', '>', '')))
      .then((snap) => {
        setDirectoryUsers(
          snap.docs.map((d) => d.data() as UserPublicProfile).filter((u) => u.uid !== user.uid)
        );
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!openCommentsPostId || !user) return;
    const unsub = onSnapshot(
      query(collection(db, 'communityPosts', openCommentsPostId, 'comments'), where('postId', '==', openCommentsPostId)),
      (snap) => {
        const rows = snap.docs.map((d) => d.data() as PostCommentItem);
        rows.sort((a, b) => {
          const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return aSec - bSec;
        });
        setCommentsMap((prev) => ({
          ...prev,
          [openCommentsPostId]: rows,
        }));
      },
      () => {}
    );
    return () => unsub();
  }, [openCommentsPostId, user]);

  useEffect(() => {
    if (!user || communityPosts.length === 0) return;
    Promise.all(
      communityPosts.slice(0, 20).map((p) =>
        getDocs(query(collection(db, 'communityPosts', p.id, 'likes'), where('userId', '==', user.uid)))
          .then((s) => (s.empty ? null : p.id))
          .catch(() => null)
      )
    ).then((ids) => {
      setLikedPostIds(new Set(ids.filter(Boolean) as string[]));
    });
  }, [communityPosts, user]);

  const blockedUserIds = new Set(
    friendships
      .filter((f) => f.status === 'blocked')
      .flatMap((f) => f.participants)
      .filter((id) => id !== user?.uid)
  );

  const visiblePosts = communityPosts.filter((p) => !blockedUserIds.has(p.userId));

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim()) return;
    await createCommunityPost({
      type: postType,
      title: postTitle,
      content: postContent,
      verseRef: postVerseRef,
    });
    setPostTitle('');
    setPostContent('');
    setPostVerseRef('');
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    await createStudyGroup(groupName, groupDesc, groupTopic);
    setGroupName('');
    setGroupTopic('');
    setGroupDesc('');
    setShowGroupModal(false);
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4">
        <Users className="w-10 h-10 text-amber-500 mx-auto" />
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white font-editorial">
          Comunidade Bíblia App Calvário
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Entre na sua conta para compartilhar reflexões, testemunhos, adicionar amigos e participar de grupos de estudo bíblico.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="rounded-xl bg-[#0F2342] text-white px-6 py-3 text-sm font-semibold"
        >
          Entrar ou criar conta
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-white font-editorial">
            Comunidade e Comunhão
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Compartilhe reflexões, testemunhos, versículos e estude em grupo com outros cristãos.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          {[
            { id: 'feed' as const, label: 'Publicações' },
            { id: 'grupos' as const, label: 'Grupos de Estudo' },
            { id: 'amigos' as const, label: 'Amigos' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Publish Box */}
          <form
            onSubmit={handlePublish}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
              Nova publicação
            </h2>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'reflection' as const, label: 'Reflexão' },
                { id: 'verse' as const, label: 'Versículo' },
                { id: 'testimony' as const, label: 'Testemunho' },
                { id: 'plan' as const, label: 'Plano' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPostType(t.id)}
                  className={`py-2 rounded-xl text-xs font-medium border transition-colors ${
                    postType === t.id
                      ? 'bg-[#0F2342] text-white border-[#0F2342] dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Título opcional"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />

            <input
              type="text"
              value={postVerseRef}
              onChange={(e) => setPostVerseRef(e.target.value)}
              placeholder="Referência bíblica (ex.: Romanos 8:28)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />

            <textarea
              rows={4}
              required
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="Compartilhe algo edificante..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-[#0F2342] hover:bg-[#162D50] text-white py-3 text-xs font-semibold transition-colors"
            >
              Publicar na comunidade
            </button>
          </form>

          {/* Feed */}
          <div className="lg:col-span-7 space-y-4">
            {visiblePosts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
                Seja o primeiro a compartilhar uma reflexão ou testemunho!
              </div>
            ) : (
              visiblePosts.map((p) => {
                const liked = likedPostIds.has(p.id);
                const comments = commentsMap[p.id] || [];
                const showComments = openCommentsPostId === p.id;
                const typeLabel =
                  p.type === 'verse'
                    ? 'Versículo'
                    : p.type === 'testimony'
                    ? 'Testemunho'
                    : p.type === 'plan'
                    ? 'Plano de Leitura'
                    : 'Reflexão';
                return (
                  <article
                    key={p.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <div>
                        <strong className="text-slate-900 dark:text-white">{p.authorName}</strong> · {typeLabel}
                        {p.verseRef ? ` · ${p.verseRef}` : ''}
                      </div>
                      {p.userId !== user.uid && (
                        <button
                          type="button"
                          onClick={() => reportContent('post', p.id, 'Denúncia enviada por usuário')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600"
                          title="Denunciar publicação"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {p.title && (
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">{p.title}</h3>
                    )}
                    <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {p.content}
                    </p>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-4">
                      <button
                        type="button"
                        onClick={async () => {
                          await togglePostLike(p, liked);
                          setLikedPostIds((prev) => {
                            const next = new Set(prev);
                            if (liked) next.delete(p.id);
                            else next.add(p.id);
                            return next;
                          });
                        }}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          liked ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500' : ''}`} />
                        <span className="font-tabular">{p.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOpenCommentsPostId(showComments ? null : p.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span className="font-tabular">{p.commentsCount}</span> comentários
                      </button>
                    </div>

                    {showComments && (
                      <div className="pt-3 space-y-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="space-y-2 max-h-56 overflow-y-auto">
                          {comments.map((c) => (
                            <div key={c.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white">{c.authorName}</div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{c.content}</p>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder="Escreva um comentário..."
                            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!commentDraft.trim()) return;
                              await addPostComment(p, commentDraft);
                              setCommentDraft('');
                            }}
                            className="rounded-xl bg-[#0F2342] text-white px-3.5 py-2 text-xs font-semibold"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {tab === 'grupos' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F2342] text-white px-4 py-2.5 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Criar grupo de estudo
            </button>
          </div>

          {studyGroups.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
              Nenhum grupo criado ainda. Crie um grupo para estudar um livro bíblico em comunhão!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {studyGroups.map((g) => (
                <div
                  key={g.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                      {g.topic} · <span className="font-tabular">{g.memberCount}</span> membros
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                      {g.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{g.description}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Líder: {g.ownerName}</span>
                    <button
                      type="button"
                      onClick={() => joinStudyGroup(g)}
                      className="rounded-xl bg-[#0F2342] text-white px-3.5 py-2 text-xs font-semibold"
                    >
                      Participar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showGroupModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
              <form
                onSubmit={handleCreateGroup}
                className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white font-editorial">
                    Novo Grupo de Estudo
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowGroupModal(false)}
                    className="p-2 rounded-lg text-slate-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Nome do grupo (ex.: Estudo em Romanos)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={groupTopic}
                  onChange={(e) => setGroupTopic(e.target.value)}
                  placeholder="Tema (ex.: Epístolas Paulinas)"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <textarea
                  rows={3}
                  required
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="Objetivo e frequência do grupo..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <button type="submit" className="w-full rounded-xl bg-[#0F2342] text-white py-2.5 text-xs font-semibold">
                  Criar grupo
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {tab === 'amigos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
              Minhas conexões e convites
            </h2>
            {friendships.length === 0 ? (
              <p className="text-sm text-slate-500">Você ainda não adicionou amigos.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {friendships.map((f) => {
                  const otherName = f.requesterId === user.uid ? f.recipientName : f.requesterName;
                  const isRecipient = f.recipientId === user.uid;
                  return (
                    <div key={f.id} className="py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{otherName}</div>
                        <div className="text-xs text-slate-500">
                          {f.status === 'accepted'
                            ? 'Amigos'
                            : f.status === 'blocked'
                            ? 'Bloqueado'
                            : isRecipient
                            ? 'Convite recebido'
                            : 'Aguardando resposta'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {f.status === 'pending' && isRecipient && (
                          <button
                            type="button"
                            onClick={() => updateFriendshipStatus(f, 'accepted')}
                            className="rounded-xl bg-[#0F2342] text-white px-3 py-1.5 text-xs font-semibold"
                          >
                            Aceitar
                          </button>
                        )}
                        {f.status !== 'blocked' && (
                          <button
                            type="button"
                            onClick={() => updateFriendshipStatus(f, 'blocked')}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                            title="Bloquear usuário"
                          >
                            <ShieldBan className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white font-editorial">
              Membros na plataforma
            </h2>
            {directoryUsers.length === 0 ? (
              <p className="text-sm text-slate-500">Outros leitores aparecerão aqui conforme se cadastrarem.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {directoryUsers.map((u) => {
                  const existing = friendships.find((f) => f.participants.includes(u.uid));
                  return (
                    <div key={u.uid} className="py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-white">{u.displayName}</div>
                        {u.bio && <div className="text-xs text-slate-500 line-clamp-1">{u.bio}</div>}
                      </div>
                      {existing ? (
                        <span className="text-xs text-slate-400">
                          {existing.status === 'accepted' ? 'Amigo' : existing.status === 'blocked' ? 'Bloqueado' : 'Pendente'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => sendFriendRequest(u.uid, u.displayName)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Adicionar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
