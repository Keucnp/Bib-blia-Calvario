import { BibleTranslationId } from '../data/bibleCatalog';

export type NavRoute =
  | 'inicio'
  | 'biblia'
  | 'buscar'
  | 'planos'
  | 'devocionais'
  | 'audio'
  | 'oracoes'
  | 'anotacoes'
  | 'favoritos'
  | 'comunidade'
  | 'assistente'
  | 'perfil'
  | 'versiculo-dia'
  | 'editor-imagem'
  | 'configuracoes'
  | 'admin';

export type HighlightColor = 'gold' | 'sky' | 'emerald' | 'rose' | 'violet';

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  role: 'user' | 'moderator' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateSettings {
  uid: string;
  email?: string;
  theme: 'light' | 'dark';
  fontSize: number;
  lineHeight: number;
  defaultTranslation: BibleTranslationId;
  notificationsEnabled: boolean;
  verseReminderTime: string;
  prayerReminderTime: string;
  language: string;
  lastReadBook: number;
  lastReadChapter: number;
  lastReadTranslation: string;
  readingDays: string[];
  updatedAt?: unknown;
}

export interface HighlightItem {
  id: string;
  userId: string;
  translation: string;
  bookNr: number;
  bookName: string;
  chapter: number;
  verse: number;
  verseText: string;
  color: HighlightColor;
  folder: string;
  isFavorite: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NoteItem {
  id: string;
  userId: string;
  title: string;
  content: string;
  category: string;
  bookNr?: number;
  bookName?: string;
  chapter?: number;
  verse?: number;
  isFavorite: boolean;
  isPrivate: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrayerItem {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  description: string;
  category: string;
  visibility: 'private' | 'shared';
  isAnswered: boolean;
  testimony?: string;
  prayedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlanProgressItem {
  id: string;
  userId: string;
  planId: string;
  planTitle: string;
  category?: string;
  totalDays: number;
  completedDays: number[];
  isPaused: boolean;
  isCustom: boolean;
  customDescription?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReadingPlanCatalogItem {
  id: string;
  title: string;
  description: string;
  category: string;
  durationDays: number;
  image?: string;
  dailyReadings: Array<{ day: number; label: string; bookNr: number; chapter: number }>;
  devotionalTheme: string;
  isActive: boolean;
  fromAdmin?: boolean;
}

export interface DevotionalItem {
  id: string;
  title: string;
  category: string;
  verseRef: string;
  verseText: string;
  reflection: string;
  application: string;
  question: string;
  prayer: string;
  publishDate: string;
  image?: string;
  fromAdmin?: boolean;
}

export interface CommunityPostItem {
  id: string;
  userId: string;
  authorName: string;
  type: 'verse' | 'testimony' | 'reflection' | 'plan';
  title?: string;
  content: string;
  verseRef?: string;
  likesCount: number;
  commentsCount: number;
  status: 'active' | 'flagged' | 'removed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PostCommentItem {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  content: string;
  createdAt?: unknown;
}

export interface StudyGroupItem {
  id: string;
  name: string;
  description: string;
  topic: string;
  ownerId: string;
  ownerName: string;
  memberCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FriendshipItem {
  id: string;
  requesterId: string;
  requesterName: string;
  recipientId: string;
  recipientName: string;
  participants: string[];
  status: 'pending' | 'accepted' | 'blocked';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiMessage {
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface AiConversationItem {
  id: string;
  userId: string;
  title: string;
  messages: AiMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'verse' | 'plan' | 'prayer' | 'devotional' | 'community';
  read: boolean;
  createdAt?: unknown;
}

export interface AppConfigItem {
  id: string;
  enabledFeatures: string[];
  enabledTranslations: string[];
  updatedBy: string;
  updatedAt?: unknown;
}
