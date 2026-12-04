import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  createId,
  db,
  googleProvider,
  logFirestoreError,
  testConnection,
} from '../lib/firebase';
import {
  AiConversationItem,
  AppConfigItem,
  CommunityPostItem,
  DevotionalItem,
  FriendshipItem,
  HighlightColor,
  HighlightItem,
  NavRoute,
  NoteItem,
  NotificationItem,
  PlanProgressItem,
  PrayerItem,
  ReadingPlanCatalogItem,
  StudyGroupItem,
  UserPrivateSettings,
  UserPublicProfile,
} from '../types/app';
import { BUILTIN_DEVOTIONALS, BUILTIN_READING_PLANS } from '../data/plansAndDevotionals';
import { BIBLE_TRANSLATIONS, BibleTranslationId } from '../data/bibleCatalog';

interface ReadingState {
  bookNr: number;
  chapter: number;
  translation: BibleTranslationId;
}

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  route: NavRoute;
  setRoute: (r: NavRoute) => void;
  user: User | null;
  authReady: boolean;
  publicProfile: UserPublicProfile | null;
  settings: UserPrivateSettings;
  isAdmin: boolean;
  isModerator: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  updateSettings: (partial: Partial<UserPrivateSettings>) => Promise<void>;
  reading: ReadingState;
  openBibleAt: (bookNr: number, chapter: number, translation?: ReadingState['translation']) => void;
  readingHistory: Array<{ bookNr: number; bookName: string; chapter: number; translation: string; at: string }>;
  recordChapterRead: (bookNr: number, bookName: string, chapter: number, translation: string) => Promise<void>;
  // Auth
  showAuthModal: boolean;
  setShowAuthModal: (v: boolean) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  updateDisplayNameAndBio: (displayName: string, bio: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  // Data
  highlights: HighlightItem[];
  notes: NoteItem[];
  prayers: PrayerItem[];
  planProgressList: PlanProgressItem[];
  allPlans: ReadingPlanCatalogItem[];
  allDevotionals: DevotionalItem[];
  communityPosts: CommunityPostItem[];
  studyGroups: StudyGroupItem[];
  friendships: FriendshipItem[];
  notifications: NotificationItem[];
  aiConversations: AiConversationItem[];
  appConfig: AppConfigItem;
  // Actions
  saveHighlight: (payload: {
    translation: string;
    bookNr: number;
    bookName: string;
    chapter: number;
    verse: number;
    verseText: string;
    color: HighlightColor;
    folder?: string;
    isFavorite?: boolean;
  }) => Promise<void>;
  updateHighlight: (id: string, data: Partial<Pick<HighlightItem, 'color' | 'folder' | 'isFavorite'>>) => Promise<void>;
  removeHighlight: (id: string) => Promise<void>;
  saveNote: (payload: {
    id?: string;
    title: string;
    content: string;
    category: string;
    bookNr?: number;
    bookName?: string;
    chapter?: number;
    verse?: number;
    isFavorite?: boolean;
    isPrivate?: boolean;
  }) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  savePrayer: (payload: {
    id?: string;
    title: string;
    description: string;
    category: string;
    visibility: 'private' | 'shared';
    isAnswered?: boolean;
    testimony?: string;
  }) => Promise<void>;
  removePrayer: (id: string) => Promise<void>;
  incrementPrayedCount: (prayer: PrayerItem) => Promise<void>;
  startOrTogglePlanDay: (plan: ReadingPlanCatalogItem, day?: number) => Promise<void>;
  togglePlanPaused: (progress: PlanProgressItem) => Promise<void>;
  createCustomPlan: (title: string, description: string, totalDays: number) => Promise<void>;
  deletePlanProgress: (id: string) => Promise<void>;
  createCommunityPost: (payload: {
    type: CommunityPostItem['type'];
    title?: string;
    content: string;
    verseRef?: string;
  }) => Promise<void>;
  togglePostLike: (post: CommunityPostItem, currentlyLiked: boolean) => Promise<void>;
  addPostComment: (post: CommunityPostItem, content: string) => Promise<void>;
  createStudyGroup: (name: string, description: string, topic: string) => Promise<void>;
  joinStudyGroup: (group: StudyGroupItem) => Promise<void>;
  sendFriendRequest: (recipientUid: string, recipientName: string) => Promise<void>;
  updateFriendshipStatus: (friendship: FriendshipItem, status: 'accepted' | 'blocked') => Promise<void>;
  reportContent: (targetType: 'post' | 'prayer' | 'user', targetId: string, reason: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  createNotification: (title: string, body: string, type: NotificationItem['type']) => Promise<void>;
  saveAiConversation: (conv: { id?: string; title: string; messages: AiConversationItem['messages'] }) => Promise<string | null>;
  deleteAiConversation: (id: string) => Promise<void>;
  // Toast
  toast: (text: string, type?: ToastMessage['type']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  // Image Editor pre-fill
  verseForImageEditor: { text: string; reference: string } | null;
  openVerseImageEditor: (text: string, reference: string) => void;
}

const DEFAULT_SETTINGS: UserPrivateSettings = {
  uid: 'guest',
  theme: 'light',
  fontSize: 18,
  lineHeight: 1.75,
  defaultTranslation: 'livre',
  notificationsEnabled: true,
  verseReminderTime: '07:30',
  prayerReminderTime: '21:00',
  language: 'pt-BR',
  lastReadBook: 43,
  lastReadChapter: 3,
  lastReadTranslation: 'livre',
  readingDays: [],
};

const DEFAULT_APP_CONFIG: AppConfigItem = {
  id: 'main',
  enabledFeatures: ['biblia', 'buscar', 'planos', 'devocionais', 'audio', 'oracoes', 'anotacoes', 'favoritos', 'comunidade', 'assistente', 'editor-imagem'],
  enabledTranslations: BIBLE_TRANSLATIONS.map((t) => t.id),
  updatedBy: 'system',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<NavRoute>('inicio');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [settings, setSettings] = useState<UserPrivateSettings>(() => {
    const savedTheme = (localStorage.getItem('bv_theme') as 'light' | 'dark') || 'light';
    const savedBook = Number(localStorage.getItem('bv_last_book')) || 43;
    const savedChapter = Number(localStorage.getItem('bv_last_chapter')) || 3;
    const savedTr = (localStorage.getItem('bv_last_tr') as ReadingState['translation']) || 'livre';
    return {
      ...DEFAULT_SETTINGS,
      theme: savedTheme,
      lastReadBook: savedBook,
      lastReadChapter: savedChapter,
      lastReadTranslation: savedTr,
    };
  });

  const [reading, setReading] = useState<ReadingState>(() => ({
    bookNr: Number(localStorage.getItem('bv_last_book')) || 43,
    chapter: Number(localStorage.getItem('bv_last_chapter')) || 3,
    translation: (localStorage.getItem('bv_last_tr') as ReadingState['translation']) || 'livre',
  }));

  const [readingHistory, setReadingHistory] = useState<
    Array<{ bookNr: number; bookName: string; chapter: number; translation: string; at: string }>
  >(() => {
    try {
      const raw = localStorage.getItem('bv_history');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [adminRole, setAdminRole] = useState<'admin' | 'moderator' | null>(null);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [prayers, setPrayers] = useState<PrayerItem[]>([]);
  const [planProgressList, setPlanProgressList] = useState<PlanProgressItem[]>([]);
  const [adminPlans, setAdminPlans] = useState<ReadingPlanCatalogItem[]>([]);
  const [adminDevotionals, setAdminDevotionals] = useState<DevotionalItem[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPostItem[]>([]);
  const [studyGroups, setStudyGroups] = useState<StudyGroupItem[]>([]);
  const [friendships, setFriendships] = useState<FriendshipItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [aiConversations, setAiConversations] = useState<AiConversationItem[]>([]);
  const [appConfig, setAppConfig] = useState<AppConfigItem>(DEFAULT_APP_CONFIG);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [verseForImageEditor, setVerseForImageEditor] = useState<{ text: string; reference: string } | null>(null);
  const hydratedReadingForUidRef = useRef<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Apply light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('bv_theme', settings.theme);
  }, [settings.theme]);

  // Startup connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Ensure user docs exist upon verified sign-in
  const ensureUserProfileDocs = useCallback(async (u: User) => {
    if (!u.emailVerified) return;
    try {
      const pubRef = doc(db, 'users', u.uid);
      const pubSnap = await getDoc(pubRef);
      const safeName = (u.displayName || u.email?.split('@')[0] || 'Leitor').slice(0, 100);
      if (!pubSnap.exists()) {
        await setDoc(pubRef, {
          uid: u.uid,
          displayName: safeName,
          photoURL: (u.photoURL || '').slice(0, 500),
          bio: '',
          role: 'user',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const privRef = doc(db, 'users', u.uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (!privSnap.exists()) {
        await setDoc(privRef, {
          uid: u.uid,
          email: (u.email || '').slice(0, 200),
          theme: settings.theme,
          fontSize: settings.fontSize,
          lineHeight: settings.lineHeight,
          defaultTranslation: settings.defaultTranslation,
          notificationsEnabled: true,
          verseReminderTime: '07:30',
          prayerReminderTime: '21:00',
          language: 'pt-BR',
          lastReadBook: reading.bookNr,
          lastReadChapter: reading.chapter,
          lastReadTranslation: reading.translation,
          readingDays: [],
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Erro ao inicializar perfil:', err);
    }
  }, [reading.bookNr, reading.chapter, reading.translation, settings.defaultTranslation, settings.fontSize, settings.lineHeight, settings.theme]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        await ensureUserProfileDocs(firebaseUser);
      } else {
        hydratedReadingForUidRef.current = null;
        setPublicProfile(null);
        setAdminRole(null);
        setHighlights([]);
        setNotes([]);
        setPrayers([]);
        setPlanProgressList([]);
        setCommunityPosts([]);
        setStudyGroups([]);
        setFriendships([]);
        setNotifications([]);
        setAiConversations([]);
      }
    });
    return () => unsub();
  }, [ensureUserProfileDocs]);

  // Public Firestore listeners (Plans, Devotionals, AppConfig)
  useEffect(() => {
    const unsubPlans = onSnapshot(
      query(collection(db, 'readingPlans'), where('isActive', '==', true)),
      (snap) => {
        const rows: ReadingPlanCatalogItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            title: String(data.title),
            description: String(data.description),
            category: String(data.category),
            durationDays: Number(data.durationDays) || 7,
            devotionalTheme: String(data.category),
            dailyReadings: Array.from({ length: Math.min(Number(data.durationDays) || 7, 30) }, (_, i) => ({
              day: i + 1,
              label: `Dia ${i + 1} · Salmos ${((i % 150) + 1)}`,
              bookNr: 19,
              chapter: (i % 150) + 1,
            })),
            isActive: Boolean(data.isActive),
            fromAdmin: true,
          };
        });
        setAdminPlans(rows);
      },
      (err) => {
        console.warn('readingPlans listener:', err.message);
      }
    );

    const unsubDev = onSnapshot(
      query(collection(db, 'devotionals'), where('publishDate', '>=', ''), orderBy('publishDate', 'desc')),
      (snap) => {
        const rows: DevotionalItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id),
            title: String(data.title),
            category: String(data.category),
            verseRef: String(data.verseRef),
            verseText: String(data.verseText),
            reflection: String(data.reflection),
            application: String(data.application),
            question: String(data.question),
            prayer: String(data.prayer),
            publishDate: String(data.publishDate),
            fromAdmin: true,
          };
        });
        setAdminDevotionals(rows);
      },
      (err) => {
        console.warn('devotionals listener:', err.message);
      }
    );

    const unsubCfg = onSnapshot(
      doc(db, 'appConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          setAppConfig(snap.data() as AppConfigItem);
        }
      },
      () => {
        // default config used
      }
    );

    return () => {
      unsubPlans();
      unsubDev();
      unsubCfg();
    };
  }, []);

  // Authenticated user Firestore listeners
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'users', user.uid),
        (snap) => {
          if (snap.exists()) setPublicProfile(snap.data() as UserPublicProfile);
        },
        (err) => logFirestoreError(err, OperationType.GET, `users/${user.uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'users', user.uid, 'private', 'info'),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserPrivateSettings;
            setSettings((prev) => ({ ...prev, ...data }));
            if (
              hydratedReadingForUidRef.current !== user.uid &&
              data.lastReadBook &&
              data.lastReadChapter
            ) {
              hydratedReadingForUidRef.current = user.uid;
              setReading({
                bookNr: data.lastReadBook,
                chapter: data.lastReadChapter,
                translation: (data.lastReadTranslation as ReadingState['translation']) || data.defaultTranslation || 'livre',
              });
            }
          }
        },
        (err) => logFirestoreError(err, OperationType.GET, `users/${user.uid}/private/info`)
      )
    );

    unsubs.push(
      onSnapshot(
        doc(db, 'admins', user.uid),
        (snap) => {
          if (snap.exists()) {
            const role = snap.data().role;
            setAdminRole(role === 'admin' || role === 'moderator' ? role : null);
          } else {
            setAdminRole(null);
          }
        },
        () => setAdminRole(null)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'highlights'), where('userId', '==', user.uid)),
        (snap) => {
          setHighlights(snap.docs.map((d) => d.data() as HighlightItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'highlights')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notes'), where('userId', '==', user.uid)),
        (snap) => {
          setNotes(snap.docs.map((d) => d.data() as NoteItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'notes')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'prayers'), where('userId', '==', user.uid)),
        (snap) => {
          const own = snap.docs.map((d) => d.data() as PrayerItem);
          setPrayers((prev) => {
            const sharedOthers = prev.filter((p) => p.userId !== user.uid);
            const map = new Map<string, PrayerItem>();
            [...own, ...sharedOthers].forEach((p) => map.set(p.id, p));
            return Array.from(map.values());
          });
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'prayers')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'prayers'), where('visibility', '==', 'shared')),
        (snap) => {
          const shared = snap.docs.map((d) => d.data() as PrayerItem);
          setPrayers((prev) => {
            const ownOnly = prev.filter((p) => p.userId === user.uid && p.visibility === 'private');
            const map = new Map<string, PrayerItem>();
            [...ownOnly, ...shared].forEach((p) => map.set(p.id, p));
            return Array.from(map.values());
          });
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'prayers-shared')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'planProgress'), where('userId', '==', user.uid)),
        (snap) => {
          setPlanProgressList(snap.docs.map((d) => d.data() as PlanProgressItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'planProgress')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'communityPosts'), where('status', '==', 'active')),
        (snap) => {
          setCommunityPosts(snap.docs.map((d) => d.data() as CommunityPostItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'communityPosts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'studyGroups'), where('memberCount', '>=', 1)),
        (snap) => {
          setStudyGroups(snap.docs.map((d) => d.data() as StudyGroupItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'studyGroups')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendships'), where('participants', 'array-contains', user.uid)),
        (snap) => {
          setFriendships(snap.docs.map((d) => d.data() as FriendshipItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'friendships')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', user.uid)),
        (snap) => {
          setNotifications(snap.docs.map((d) => d.data() as NotificationItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'aiConversations'), where('userId', '==', user.uid)),
        (snap) => {
          setAiConversations(snap.docs.map((d) => d.data() as AiConversationItem));
        },
        (err) => logFirestoreError(err, OperationType.LIST, 'aiConversations')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email === BOOTSTRAPPED_ADMIN_EMAIL || adminRole === 'admin';
  }, [adminRole, user]);

  const isModerator = useMemo(() => {
    return isAdmin || adminRole === 'moderator';
  }, [adminRole, isAdmin]);

  const requireVerifiedAuth = useCallback((): User | null => {
    if (!user) {
      setShowAuthModal(true);
      toast('Entre na sua conta para salvar e sincronizar seus dados.', 'info');
      return null;
    }
    if (!user.emailVerified) {
      toast('Verifique seu e-mail para liberar gravações na nuvem.', 'error');
      return null;
    }
    return user;
  }, [toast, user]);

  const updateSettings = useCallback(
    async (partial: Partial<UserPrivateSettings>) => {
      const next = { ...settings, ...partial };
      setSettings(next);
      if (partial.theme) localStorage.setItem('bv_theme', partial.theme);
      if (user && user.emailVerified) {
        try {
          const ref = doc(db, 'users', user.uid, 'private', 'info');
          await setDoc(
            ref,
            {
              uid: user.uid,
              email: (user.email || '').slice(0, 200),
              theme: next.theme,
              fontSize: Math.min(32, Math.max(12, Number(next.fontSize) || 18)),
              lineHeight: Math.min(2.4, Math.max(1.2, Number(next.lineHeight) || 1.75)),
              defaultTranslation: next.defaultTranslation,
              notificationsEnabled: Boolean(next.notificationsEnabled),
              verseReminderTime: (next.verseReminderTime || '07:30').slice(0, 10),
              prayerReminderTime: (next.prayerReminderTime || '21:00').slice(0, 10),
              language: (next.language || 'pt-BR').slice(0, 20),
              lastReadBook: next.lastReadBook,
              lastReadChapter: next.lastReadChapter,
              lastReadTranslation: next.lastReadTranslation,
              readingDays: (next.readingDays || []).slice(-366),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          logFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/info`);
        }
      }
    },
    [settings, user]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    void updateSettings({ theme: nextTheme });
  }, [settings.theme, updateSettings]);

  const openBibleAt = useCallback(
    (bookNr: number, chapter: number, translation?: ReadingState['translation']) => {
      const tr = translation ?? reading.translation;
      setReading({ bookNr, chapter, translation: tr });
      localStorage.setItem('bv_last_book', String(bookNr));
      localStorage.setItem('bv_last_chapter', String(chapter));
      localStorage.setItem('bv_last_tr', tr);
      setRoute('biblia');
    },
    [reading.translation]
  );

  const recordChapterRead = useCallback(
    async (bookNr: number, bookName: string, chapter: number, translation: string) => {
      localStorage.setItem('bv_last_book', String(bookNr));
      localStorage.setItem('bv_last_chapter', String(chapter));
      localStorage.setItem('bv_last_tr', translation);

      const entry = {
        bookNr,
        bookName,
        chapter,
        translation,
        at: new Date().toISOString(),
      };
      setReadingHistory((prev) => {
        const filtered = prev.filter((x) => !(x.bookNr === bookNr && x.chapter === chapter && x.translation === translation));
        const next = [entry, ...filtered].slice(0, 25);
        localStorage.setItem('bv_history', JSON.stringify(next));
        return next;
      });

      const today = new Date().toISOString().slice(0, 10);
      const existingDays = settings.readingDays || [];
      const nextDays = existingDays.includes(today) ? existingDays : [...existingDays, today].slice(-366);
      await updateSettings({
        lastReadBook: bookNr,
        lastReadChapter: chapter,
        lastReadTranslation: translation,
        readingDays: nextDays,
      });
    },
    [settings.readingDays, updateSettings]
  );

  // Auth methods
  const loginWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    await ensureUserProfileDocs(res.user);
    setShowAuthModal(false);
    toast(`Bem-vindo(a), ${res.user.displayName || 'irmão(ã)'}!`, 'success');
  };

  const loginWithEmail = async (email: string, pass: string) => {
    const res = await signInWithEmailAndPassword(auth, email, pass);
    if (res.user.emailVerified) {
      await ensureUserProfileDocs(res.user);
    }
    setShowAuthModal(false);
    toast('Sessão iniciada com sucesso.', 'success');
  };

  const registerWithEmail = async (name: string, email: string, pass: string) => {
    const res = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(res.user, { displayName: name.trim().slice(0, 100) });
    await sendEmailVerification(res.user);
    setShowAuthModal(false);
    toast('Conta criada! Enviamos um e-mail de confirmação para liberar o sincronismo.', 'info');
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
    toast('E-mail de recuperação de senha enviado.', 'success');
  };

  const refreshVerification = async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      await ensureUserProfileDocs(auth.currentUser);
      setUser({ ...auth.currentUser } as User);
      toast('E-mail verificado! Sincronização ativada.', 'success');
      return true;
    }
    toast('E-mail ainda não confirmado. Verifique sua caixa de entrada.', 'info');
    return false;
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    toast('Novo link de confirmação enviado para seu e-mail.', 'success');
  };

  const logout = async () => {
    await signOut(auth);
    toast('Você saiu da sua conta.', 'info');
  };

  const updateDisplayNameAndBio = async (displayName: string, bio: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await updateProfile(u, { displayName: displayName.trim().slice(0, 100) || 'Leitor' });
      await updateDoc(doc(db, 'users', u.uid), {
        displayName: (displayName.trim() || 'Leitor').slice(0, 100),
        bio: bio.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      toast('Perfil atualizado com sucesso.', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
      toast('Não foi possível atualizar seu perfil no momento.', 'error');
    }
  };

  const deleteAccount = async () => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'users', u.uid, 'private', 'info'));
      await deleteDoc(doc(db, 'users', u.uid));
      await deleteUser(u);
      toast('Conta removida permanentemente.', 'info');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir conta.';
      toast(msg, 'error');
    }
  };

  // Highlights & Favorites
  const saveHighlight: AppContextValue['saveHighlight'] = async (payload) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const id = createId('hl');
    try {
      await setDoc(doc(db, 'highlights', id), {
        id,
        userId: u.uid,
        translation: payload.translation.slice(0, 20),
        bookNr: payload.bookNr,
        bookName: payload.bookName.slice(0, 60),
        chapter: payload.chapter,
        verse: payload.verse,
        verseText: payload.verseText.slice(0, 2000),
        color: payload.color,
        folder: (payload.folder || 'Geral').trim().slice(0, 80) || 'Geral',
        isFavorite: Boolean(payload.isFavorite ?? true),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast(`${payload.bookName} ${payload.chapter}:${payload.verse} salvo.`, 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `highlights/${id}`);
      toast('Não foi possível salvar o destaque.', 'error');
    }
  };

  const updateHighlight: AppContextValue['updateHighlight'] = async (id, data) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const cleanData: Partial<Pick<HighlightItem, 'color' | 'folder' | 'isFavorite'>> = { ...data };
    if (cleanData.folder !== undefined) {
      cleanData.folder = cleanData.folder.trim().slice(0, 80) || 'Geral';
    }
    try {
      await updateDoc(doc(db, 'highlights', id), {
        ...cleanData,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `highlights/${id}`);
      toast('Não foi possível atualizar a marcação.', 'error');
    }
  };

  const removeHighlight = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'highlights', id));
      toast('Marcação removida.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `highlights/${id}`);
      toast('Não foi possível remover a marcação.', 'error');
    }
  };

  // Notes
  const saveNote: AppContextValue['saveNote'] = async (payload) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!payload.title.trim() || !payload.content.trim()) {
      toast('Preencha o título e o conteúdo da anotação.', 'error');
      return;
    }
    const isEdit = Boolean(payload.id);
    const id = payload.id || createId('note');
    try {
      if (isEdit) {
        const updatePayload: Record<string, unknown> = {
          title: payload.title.trim().slice(0, 200),
          content: payload.content.trim().slice(0, 5000),
          category: (payload.category || 'Estudo').trim().slice(0, 80) || 'Estudo',
          isFavorite: Boolean(payload.isFavorite),
          isPrivate: payload.isPrivate !== false,
          updatedAt: serverTimestamp(),
        };
        if (payload.bookNr) updatePayload.bookNr = payload.bookNr;
        if (payload.bookName) updatePayload.bookName = payload.bookName.slice(0, 60);
        if (payload.chapter) updatePayload.chapter = payload.chapter;
        if (payload.verse) updatePayload.verse = payload.verse;
        await updateDoc(doc(db, 'notes', id), updatePayload);
        toast('Anotação atualizada.', 'success');
      } else {
        const docData: Record<string, unknown> = {
          id,
          userId: u.uid,
          title: payload.title.trim().slice(0, 200),
          content: payload.content.trim().slice(0, 5000),
          category: (payload.category || 'Estudo').trim().slice(0, 80) || 'Estudo',
          isFavorite: Boolean(payload.isFavorite),
          isPrivate: payload.isPrivate !== false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (payload.bookNr) docData.bookNr = payload.bookNr;
        if (payload.bookName) docData.bookName = payload.bookName.slice(0, 60);
        if (payload.chapter) docData.chapter = payload.chapter;
        if (payload.verse) docData.verse = payload.verse;
        await setDoc(doc(db, 'notes', id), docData);
        toast('Anotação salva no seu caderno.', 'success');
      }
    } catch (err) {
      logFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, `notes/${id}`);
      toast('Não foi possível salvar a anotação.', 'error');
    }
  };

  const removeNote = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'notes', id));
      toast('Anotação excluída.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `notes/${id}`);
      toast('Não foi possível excluir a anotação.', 'error');
    }
  };

  // Prayers
  const savePrayer: AppContextValue['savePrayer'] = async (payload) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!payload.title.trim() || !payload.description.trim()) {
      toast('Informe o título e os detalhes do pedido de oração.', 'error');
      return;
    }
    const isEdit = Boolean(payload.id);
    const id = payload.id || createId('pray');
    const authorName = (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100);
    try {
      if (isEdit) {
        const updateData: Record<string, unknown> = {
          title: payload.title.trim().slice(0, 200),
          description: payload.description.trim().slice(0, 3000),
          category: (payload.category || 'Pessoal').trim().slice(0, 80) || 'Pessoal',
          visibility: payload.visibility,
          isAnswered: Boolean(payload.isAnswered),
          updatedAt: serverTimestamp(),
        };
        if (payload.testimony !== undefined) {
          updateData.testimony = payload.testimony.trim().slice(0, 3000);
        }
        await updateDoc(doc(db, 'prayers', id), updateData);
        toast('Pedido de oração atualizado.', 'success');
      } else {
        await setDoc(doc(db, 'prayers', id), {
          id,
          userId: u.uid,
          authorName,
          title: payload.title.trim().slice(0, 200),
          description: payload.description.trim().slice(0, 3000),
          category: (payload.category || 'Pessoal').trim().slice(0, 80) || 'Pessoal',
          visibility: payload.visibility,
          isAnswered: Boolean(payload.isAnswered),
          testimony: (payload.testimony || '').trim().slice(0, 3000),
          prayedCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        toast('Oração registrada com carinho.', 'success');
      }
    } catch (err) {
      logFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, `prayers/${id}`);
      toast('Não foi possível salvar o pedido de oração.', 'error');
    }
  };

  const removePrayer = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'prayers', id));
      toast('Pedido de oração removido.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `prayers/${id}`);
      toast('Não foi possível remover o pedido.', 'error');
    }
  };

  const incrementPrayedCount = async (prayer: PrayerItem) => {
    const u = requireVerifiedAuth();
    if (!u || prayer.visibility !== 'shared') return;
    try {
      await updateDoc(doc(db, 'prayers', prayer.id), {
        prayedCount: prayer.prayedCount + 1,
        updatedAt: serverTimestamp(),
      });
      toast('Você orou por este pedido.', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `prayers/${prayer.id}`);
      toast('Não foi possível registrar sua intercessão agora.', 'error');
    }
  };

  // Reading Plans
  const startOrTogglePlanDay = async (plan: ReadingPlanCatalogItem, day?: number) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const existing = planProgressList.find((p) => p.planId === plan.id);
    if (!existing) {
      const id = createId('pp');
      const initialDays = day ? [day] : [];
      try {
        await setDoc(doc(db, 'planProgress', id), {
          id,
          userId: u.uid,
          planId: plan.id.slice(0, 128),
          planTitle: plan.title.slice(0, 200),
          category: plan.category.slice(0, 80),
          totalDays: Math.min(366, Math.max(1, plan.durationDays)),
          completedDays: initialDays,
          isPaused: false,
          isCustom: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        toast(`Plano "${plan.title}" iniciado!`, 'success');
      } catch (err) {
        logFirestoreError(err, OperationType.CREATE, `planProgress/${id}`);
        toast('Não foi possível iniciar o plano agora.', 'error');
      }
      return;
    }

    if (day === undefined) return;
    const has = existing.completedDays.includes(day);
    const nextDays = has
      ? existing.completedDays.filter((d) => d !== day)
      : [...existing.completedDays, day].slice(0, 366);
    try {
      await updateDoc(doc(db, 'planProgress', existing.id), {
        completedDays: nextDays,
        updatedAt: serverTimestamp(),
      });
      toast(has ? `Dia ${day} desmarcado.` : `Dia ${day} concluído!`, 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `planProgress/${existing.id}`);
      toast('Não foi possível atualizar o progresso do plano.', 'error');
    }
  };

  const togglePlanPaused = async (progress: PlanProgressItem) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await updateDoc(doc(db, 'planProgress', progress.id), {
        isPaused: !progress.isPaused,
        updatedAt: serverTimestamp(),
      });
      toast(progress.isPaused ? 'Plano retomado.' : 'Plano pausado.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `planProgress/${progress.id}`);
      toast('Não foi possível alterar o status do plano.', 'error');
    }
  };

  const createCustomPlan = async (title: string, description: string, totalDays: number) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!title.trim()) {
      toast('Informe um título para o plano personalizado.', 'error');
      return;
    }
    const id = createId('cplan');
    try {
      await setDoc(doc(db, 'planProgress', id), {
        id,
        userId: u.uid,
        planId: id,
        planTitle: title.trim().slice(0, 200),
        category: 'Plano Personalizado',
        totalDays: Math.min(366, Math.max(1, totalDays)),
        completedDays: [],
        isPaused: false,
        isCustom: true,
        customDescription: description.trim().slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast('Seu plano personalizado foi criado!', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `planProgress/${id}`);
      toast('Não foi possível criar o plano personalizado.', 'error');
    }
  };

  const deletePlanProgress = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'planProgress', id));
      toast('Plano removido da sua lista.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `planProgress/${id}`);
      toast('Não foi possível remover o plano.', 'error');
    }
  };

  // Community
  const createCommunityPost: AppContextValue['createCommunityPost'] = async (payload) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!payload.content.trim()) {
      toast('Escreva uma mensagem antes de publicar.', 'error');
      return;
    }
    const id = createId('post');
    const authorName = (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100);
    try {
      await setDoc(doc(db, 'communityPosts', id), {
        id,
        userId: u.uid,
        authorName,
        type: payload.type,
        title: (payload.title || '').trim().slice(0, 200),
        content: payload.content.trim().slice(0, 3000),
        verseRef: (payload.verseRef || '').trim().slice(0, 120),
        likesCount: 0,
        commentsCount: 0,
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast('Publicação compartilhada com a comunidade.', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `communityPosts/${id}`);
      toast('Não foi possível compartilhar sua publicação.', 'error');
    }
  };

  const togglePostLike = async (post: CommunityPostItem, currentlyLiked: boolean) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const batch = writeBatch(db);
    const likeRef = doc(db, 'communityPosts', post.id, 'likes', u.uid);
    const postRef = doc(db, 'communityPosts', post.id);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, {
        likesCount: Math.max(0, post.likesCount - 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, { userId: u.uid, createdAt: serverTimestamp() });
      batch.update(postRef, {
        likesCount: post.likesCount + 1,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `communityPosts/${post.id}/likes/${u.uid}`);
      toast('Não foi possível registrar sua curtida.', 'error');
    }
  };

  const addPostComment = async (post: CommunityPostItem, content: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!content.trim()) {
      toast('Escreva um comentário antes de enviar.', 'error');
      return;
    }
    const cid = createId('cmt');
    const authorName = (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100);
    const batch = writeBatch(db);
    batch.set(doc(db, 'communityPosts', post.id, 'comments', cid), {
      id: cid,
      postId: post.id,
      userId: u.uid,
      authorName,
      content: content.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'communityPosts', post.id), {
      commentsCount: post.commentsCount + 1,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      toast('Comentário publicado.', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `communityPosts/${post.id}/comments/${cid}`);
      toast('Não foi possível enviar seu comentário.', 'error');
    }
  };

  const createStudyGroup = async (name: string, description: string, topic: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    if (!name.trim() || !description.trim() || !topic.trim()) {
      toast('Preencha nome, tema e descrição do grupo.', 'error');
      return;
    }
    const id = createId('grp');
    const ownerName = (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100);
    try {
      await setDoc(doc(db, 'studyGroups', id), {
        id,
        name: name.trim().slice(0, 120),
        description: description.trim().slice(0, 1000),
        topic: topic.trim().slice(0, 100),
        ownerId: u.uid,
        ownerName,
        memberCount: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'studyGroups', id, 'members', u.uid), {
        userId: u.uid,
        displayName: ownerName,
        joinedAt: serverTimestamp(),
      });
      toast('Grupo de estudo criado!', 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `studyGroups/${id}`);
      toast('Não foi possível criar o grupo de estudo.', 'error');
    }
  };

  const joinStudyGroup = async (group: StudyGroupItem) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      const memberRef = doc(db, 'studyGroups', group.id, 'members', u.uid);
      const snap = await getDoc(memberRef);
      if (snap.exists()) {
        toast('Você já participa deste grupo.', 'info');
        return;
      }
      const batch = writeBatch(db);
      batch.set(memberRef, {
        userId: u.uid,
        displayName: (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100),
        joinedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'studyGroups', group.id), {
        memberCount: group.memberCount + 1,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      toast(`Você entrou no grupo "${group.name}".`, 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.WRITE, `studyGroups/${group.id}`);
      toast('Não foi possível entrar no grupo agora.', 'error');
    }
  };

  const sendFriendRequest = async (recipientUid: string, recipientName: string) => {
    const u = requireVerifiedAuth();
    if (!u || recipientUid === u.uid) return;
    const id = createId('fr');
    try {
      await setDoc(doc(db, 'friendships', id), {
        id,
        requesterId: u.uid,
        requesterName: (publicProfile?.displayName || u.displayName || 'Irmão(ã)').slice(0, 100),
        recipientId: recipientUid,
        recipientName: recipientName.slice(0, 100),
        participants: [u.uid, recipientUid],
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      toast(`Convite de amizade enviado para ${recipientName}.`, 'success');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `friendships/${id}`);
      toast('Não foi possível enviar o convite.', 'error');
    }
  };

  const updateFriendshipStatus = async (friendship: FriendshipItem, status: 'accepted' | 'blocked') => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await updateDoc(doc(db, 'friendships', friendship.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      toast(status === 'accepted' ? 'Amizade confirmada!' : 'Usuário bloqueado.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `friendships/${friendship.id}`);
      toast('Não foi possível atualizar a solicitação.', 'error');
    }
  };

  const reportContent = async (targetType: 'post' | 'prayer' | 'user', targetId: string, reason: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) {
      toast('Informe o motivo da denúncia.', 'error');
      return;
    }
    const id = createId('rep');
    try {
      await setDoc(doc(db, 'reports', id), {
        id,
        reporterId: u.uid,
        targetType,
        targetId: targetId.slice(0, 128),
        reason: cleanReason.slice(0, 500),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      toast('Denúncia enviada à moderação. Obrigado por zelar pela comunidade.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `reports/${id}`);
      toast('Não foi possível enviar a denúncia.', 'error');
    }
  };

  // Notifications
  const markNotificationRead = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      logFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  const createNotification = async (title: string, body: string, type: NotificationItem['type']) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    const id = createId('ntf');
    try {
      await setDoc(doc(db, 'notifications', id), {
        id,
        userId: u.uid,
        title: title.slice(0, 160),
        body: body.slice(0, 500),
        type,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      logFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
    }
  };

  // AI Conversations
  const saveAiConversation = async (conv: {
    id?: string;
    title: string;
    messages: AiConversationItem['messages'];
  }): Promise<string | null> => {
    const u = requireVerifiedAuth();
    if (!u) return null;
    const isEdit = Boolean(conv.id);
    const id = conv.id || createId('ai');
    const safeMessages = conv.messages.slice(-50);
    try {
      if (isEdit) {
        await updateDoc(doc(db, 'aiConversations', id), {
          title: (conv.title.trim() || 'Estudo Bíblico').slice(0, 200),
          messages: safeMessages,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'aiConversations', id), {
          id,
          userId: u.uid,
          title: (conv.title.trim() || 'Estudo Bíblico').slice(0, 200),
          messages: safeMessages,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (err) {
      logFirestoreError(err, isEdit ? OperationType.UPDATE : OperationType.CREATE, `aiConversations/${id}`);
      return null;
    }
  };

  const deleteAiConversation = async (id: string) => {
    const u = requireVerifiedAuth();
    if (!u) return;
    try {
      await deleteDoc(doc(db, 'aiConversations', id));
      toast('Conversa excluída.', 'info');
    } catch (err) {
      logFirestoreError(err, OperationType.DELETE, `aiConversations/${id}`);
      toast('Não foi possível excluir a conversa.', 'error');
    }
  };

  const openVerseImageEditor = (text: string, reference: string) => {
    setVerseForImageEditor({ text, reference });
    setRoute('editor-imagem');
  };

  const allPlans = useMemo(() => {
    const map = new Map<string, ReadingPlanCatalogItem>();
    BUILTIN_READING_PLANS.forEach((p) => map.set(p.id, p));
    adminPlans.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [adminPlans]);

  const allDevotionals = useMemo(() => {
    const map = new Map<string, DevotionalItem>();
    adminDevotionals.forEach((d) => map.set(d.id, d));
    BUILTIN_DEVOTIONALS.forEach((d) => {
      if (!map.has(d.id)) map.set(d.id, d);
    });
    return Array.from(map.values());
  }, [adminDevotionals]);

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        user,
        authReady,
        publicProfile,
        settings,
        isAdmin,
        isModerator,
        theme: settings.theme,
        toggleTheme,
        updateSettings,
        reading,
        openBibleAt,
        readingHistory,
        recordChapterRead,
        showAuthModal,
        setShowAuthModal,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        refreshVerification,
        resendVerification,
        logout,
        updateDisplayNameAndBio,
        deleteAccount,
        highlights,
        notes,
        prayers,
        planProgressList,
        allPlans,
        allDevotionals,
        communityPosts,
        studyGroups,
        friendships,
        notifications,
        aiConversations,
        appConfig,
        saveHighlight,
        updateHighlight,
        removeHighlight,
        saveNote,
        removeNote,
        savePrayer,
        removePrayer,
        incrementPrayedCount,
        startOrTogglePlanDay,
        togglePlanPaused,
        createCustomPlan,
        deletePlanProgress,
        createCommunityPost,
        togglePostLike,
        addPostComment,
        createStudyGroup,
        joinStudyGroup,
        sendFriendRequest,
        updateFriendshipStatus,
        reportContent,
        markNotificationRead,
        createNotification,
        saveAiConversation,
        deleteAiConversation,
        toast,
        toasts,
        dismissToast,
        verseForImageEditor,
        openVerseImageEditor,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
