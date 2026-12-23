import { isSupabaseConfigured, supabase } from './supabase.ts';
import type {
  DocumentType,
  ExtractedDocData,
  PrivacySettings,
  ScanRecord,
  ThemeMode,
  UserProfile,
  VisitorMetrics,
} from '../types.ts';

const KEYS = {
  theme: 'hia_theme_mode',
  privacy: 'hia_privacy_settings',
  localUsers: 'hia_local_users_v1',
  localSession: 'hia_local_session_v1',
  localRecords: 'hia_scan_records_v1',
  visitorStats: 'hia_visitor_stats_v1',
  visitRecordedSession: 'hia_visit_recorded_this_session',
} as const;

export const DEFAULT_PRIVACY: PrivacySettings = {
  ocrConsent: true,
  clearImageAfterSave: true,
  saveRawText: false,
};

// ---------------- Theme & Privacy Preferences ----------------

export function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEYS.theme);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(KEYS.theme, mode);
  } catch {
    // Ignore storage access errors
  }
}

export function applyThemeMode(mode: ThemeMode): void {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldBeDark);
}

export function loadPrivacySettings(): PrivacySettings {
  try {
    const raw = localStorage.getItem(KEYS.privacy);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PrivacySettings>;
      return {
        ocrConsent: typeof parsed.ocrConsent === 'boolean' ? parsed.ocrConsent : true,
        clearImageAfterSave:
          typeof parsed.clearImageAfterSave === 'boolean' ? parsed.clearImageAfterSave : true,
        saveRawText: typeof parsed.saveRawText === 'boolean' ? parsed.saveRawText : false,
      };
    }
  } catch {
    // Ignore malformed preferences
  }
  return { ...DEFAULT_PRIVACY };
}

export function savePrivacySettings(settings: PrivacySettings): void {
  try {
    localStorage.setItem(KEYS.privacy, JSON.stringify(settings));
  } catch {
    // Ignore storage access errors
  }
}

// ---------------- Local Crypto Helpers (PBKDF2 fallback when Supabase env is absent) ----------------

interface StoredLocalUser {
  id: string;
  email: string;
  fullName: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const pairs = hex.match(/.{1,2}/g) ?? [];
  const buffer = new ArrayBuffer(pairs.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < pairs.length; i += 1) {
    view[i] = parseInt(pairs[i], 16);
  }
  return view;
}

async function hashPasswordPBKDF2(password: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function readLocalUsers(): StoredLocalUser[] {
  try {
    const raw = localStorage.getItem(KEYS.localUsers);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLocalUser[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: StoredLocalUser[]): void {
  localStorage.setItem(KEYS.localUsers, JSON.stringify(users));
}

function safeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------------- Auth Operations (Supabase OR Local PBKDF2) ----------------

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const metaName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : '';
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      fullName: metaName || (data.user.email?.split('@')[0] ?? 'ব্যবহারকারী'),
      mode: 'supabase',
    };
  }

  try {
    const sessionUserId = localStorage.getItem(KEYS.localSession);
    if (!sessionUserId) return null;
    const users = readLocalUsers();
    const matched = users.find((u) => u.id === sessionUserId);
    if (!matched) {
      localStorage.removeItem(KEYS.localSession);
      return null;
    }
    return {
      id: matched.id,
      email: matched.email,
      fullName: matched.fullName,
      mode: 'local',
    };
  } catch {
    return null;
  }
}

export async function registerUser(
  fullName: string,
  email: string,
  password: string
): Promise<{ user: UserProfile | null; error: string | null; info?: string }> {
  const cleanName = fullName.trim().slice(0, 120);
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName) {
    return { user: null, error: 'অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { user: null, error: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।' };
  }
  if (password.length < 6) {
    return { user: null, error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { data: { full_name: cleanName } },
    });
    if (error) {
      return { user: null, error: error.message || 'রেজিস্ট্রেশন সম্পন্ন করা যায়নি।' };
    }
    if (!data.user) {
      return { user: null, error: 'অ্যাকাউন্ট তৈরি করা যায়নি। পরে আবার চেষ্টা করুন।' };
    }
    if (!data.session) {
      return {
        user: null,
        error: null,
        info: 'আপনার ইমেইলে একটি নিশ্চিতকরণ লিংক পাঠানো হয়েছে। ইমেইল যাচাই করে লগইন করুন।',
      };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? cleanEmail,
        fullName: cleanName,
        mode: 'supabase',
      },
      error: null,
    };
  }

  const users = readLocalUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { user: null, error: 'এই ইমেইল দিয়ে আগেই একটি অ্যাকাউন্ট তৈরি করা হয়েছে।' };
  }

  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);
  const hashHex = await hashPasswordPBKDF2(password, salt);

  const newUser: StoredLocalUser = {
    id: safeId(),
    email: cleanEmail,
    fullName: cleanName,
    saltHex: bytesToHex(salt),
    hashHex,
    createdAt: new Date().toISOString(),
  };
  writeLocalUsers([...users, newUser]);
  localStorage.setItem(KEYS.localSession, newUser.id);

  return {
    user: {
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.fullName,
      mode: 'local',
    },
    error: null,
  };
}

export async function signInUser(
  email: string,
  password: string
): Promise<{ user: UserProfile | null; error: string | null }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { user: null, error: 'ইমেইল এবং পাসওয়ার্ড উভয়ই লিখুন।' };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data.user) {
      return { user: null, error: 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' };
    }
    const metaName =
      typeof data.user.user_metadata?.full_name === 'string'
        ? data.user.user_metadata.full_name
        : '';
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? cleanEmail,
        fullName: metaName || (cleanEmail.split('@')[0] ?? 'ব্যবহারকারী'),
        mode: 'supabase',
      },
      error: null,
    };
  }

  const users = readLocalUsers();
  const matched = users.find((u) => u.email === cleanEmail);
  if (!matched) {
    return { user: null, error: 'এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।' };
  }

  const salt = hexToBytes(matched.saltHex);
  const candidateHash = await hashPasswordPBKDF2(password, salt);
  if (candidateHash !== matched.hashHex) {
    return { user: null, error: 'পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।' };
  }

  localStorage.setItem(KEYS.localSession, matched.id);
  return {
    user: {
      id: matched.id,
      email: matched.email,
      fullName: matched.fullName,
      mode: 'local',
    },
    error: null,
  };
}

export async function signOutUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(KEYS.localSession);
}

// ---------------- Scan Records CRUD ----------------

function readAllLocalRecords(): ScanRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.localRecords);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScanRecord[]) : [];
  } catch {
    return [];
  }
}

function writeAllLocalRecords(records: ScanRecord[]): void {
  localStorage.setItem(KEYS.localRecords, JSON.stringify(records));
}

function normalizeRecordFields(row: Record<string, unknown>): ExtractedDocData {
  const legacyFull = String(row.full_name ?? row.fullName ?? '').trim();
  const legacyFather = String(row.father_name ?? row.fatherName ?? '').trim();
  const legacyMother = String(row.mother_name ?? row.motherName ?? '').trim();
  const isBengali = (s: string) => /[\u0980-\u09FF]/.test(s);

  const nameBn =
    String(row.name_bn ?? row.nameBn ?? '').trim() || (isBengali(legacyFull) ? legacyFull : '');
  const nameEn = (
    String(row.name_en ?? row.nameEn ?? '').trim() ||
    (!isBengali(legacyFull) ? legacyFull : '')
  ).toUpperCase();
  const fatherNameBn =
    String(row.father_name_bn ?? row.fatherNameBn ?? '').trim() ||
    (isBengali(legacyFather) ? legacyFather : '');
  const fatherNameEn = (
    String(row.father_name_en ?? row.fatherNameEn ?? '').trim() ||
    (!isBengali(legacyFather) ? legacyFather : '')
  ).toUpperCase();
  const motherNameBn =
    String(row.mother_name_bn ?? row.motherNameBn ?? '').trim() ||
    (isBengali(legacyMother) ? legacyMother : '');
  const motherNameEn = (
    String(row.mother_name_en ?? row.motherNameEn ?? '').trim() ||
    (!isBengali(legacyMother) ? legacyMother : '')
  ).toUpperCase();

  return {
    nameBn,
    nameEn,
    fatherNameBn,
    fatherNameEn,
    motherNameBn,
    motherNameEn,
    dateOfBirth: String(row.date_of_birth ?? row.dateOfBirth ?? '').trim().toUpperCase(),
    documentNumber: String(row.document_number ?? row.documentNumber ?? '').trim(),
    fullName: nameBn || nameEn || legacyFull,
    fatherName: fatherNameBn || fatherNameEn || legacyFather,
    motherName: motherNameBn || motherNameEn || legacyMother,
  };
}

function sanitizeExtracted(extracted: ExtractedDocData) {
  const nameBn = extracted.nameBn.trim().slice(0, 160);
  const nameEn = extracted.nameEn.trim().slice(0, 160).toUpperCase();
  const fatherNameBn = extracted.fatherNameBn.trim().slice(0, 160);
  const fatherNameEn = extracted.fatherNameEn.trim().slice(0, 160).toUpperCase();
  const motherNameBn = extracted.motherNameBn.trim().slice(0, 160);
  const motherNameEn = extracted.motherNameEn.trim().slice(0, 160).toUpperCase();
  const dateOfBirth = extracted.dateOfBirth.trim().slice(0, 60).toUpperCase();
  const documentNumber = extracted.documentNumber.trim().slice(0, 40);

  return {
    nameBn,
    nameEn,
    fatherNameBn,
    fatherNameEn,
    motherNameBn,
    motherNameEn,
    dateOfBirth,
    documentNumber,
    fullName: nameBn || nameEn,
    fatherName: fatherNameBn || fatherNameEn,
    motherName: motherNameBn || motherNameEn,
  };
}

export async function fetchScanRecords(userId: string): Promise<ScanRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('scan_records')
      .select(
        'id, user_id, document_type, name_bn, name_en, father_name_bn, father_name_en, mother_name_bn, mother_name_en, full_name, father_name, mother_name, date_of_birth, document_number, raw_text, notes, created_at, updated_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) {
      throw new Error('সংরক্ষিত তথ্য লোড করা যায়নি।');
    }

    return (data ?? []).map((row) => ({
      id: String(row.id),
      userId: String(row.user_id),
      documentType: row.document_type === 'birth' ? 'birth' : 'nid',
      ...normalizeRecordFields(row as Record<string, unknown>),
      rawText: typeof row.raw_text === 'string' ? row.raw_text : undefined,
      notes: typeof row.notes === 'string' ? row.notes : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    }));
  }

  return readAllLocalRecords()
    .filter((rec) => rec.userId === userId)
    .map((rec) => ({
      ...rec,
      ...normalizeRecordFields(rec as unknown as Record<string, unknown>),
    }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function saveScanRecord(
  userId: string,
  documentType: DocumentType,
  extracted: ExtractedDocData,
  options?: { rawText?: string; notes?: string }
): Promise<ScanRecord> {
  const clean = sanitizeExtracted(extracted);
  const rawText = options?.rawText ? options.rawText.trim().slice(0, 4000) : undefined;
  const notes = options?.notes ? options.notes.trim().slice(0, 500) : undefined;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('scan_records')
      .insert({
        user_id: userId,
        document_type: documentType,
        name_bn: clean.nameBn,
        name_en: clean.nameEn,
        father_name_bn: clean.fatherNameBn,
        father_name_en: clean.fatherNameEn,
        mother_name_bn: clean.motherNameBn,
        mother_name_en: clean.motherNameEn,
        full_name: clean.fullName,
        father_name: clean.fatherName,
        mother_name: clean.motherName,
        date_of_birth: clean.dateOfBirth,
        document_number: clean.documentNumber,
        raw_text: rawText ?? null,
        notes: notes ?? null,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error('তথ্য সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।');
    }

    return {
      id: String(data.id),
      userId: String(data.user_id),
      documentType: data.document_type === 'birth' ? 'birth' : 'nid',
      ...normalizeRecordFields(data as Record<string, unknown>),
      rawText: typeof data.raw_text === 'string' ? data.raw_text : undefined,
      notes: typeof data.notes === 'string' ? data.notes : undefined,
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  const now = new Date().toISOString();
  const record: ScanRecord = {
    id: safeId(),
    userId,
    documentType,
    ...clean,
    rawText,
    notes,
    createdAt: now,
    updatedAt: now,
  };
  const all = readAllLocalRecords();
  writeAllLocalRecords([record, ...all]);
  return record;
}

export async function updateScanRecord(
  userId: string,
  recordId: string,
  extracted: ExtractedDocData
): Promise<ScanRecord> {
  const clean = sanitizeExtracted(extracted);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('scan_records')
      .update({
        name_bn: clean.nameBn,
        name_en: clean.nameEn,
        father_name_bn: clean.fatherNameBn,
        father_name_en: clean.fatherNameEn,
        mother_name_bn: clean.motherNameBn,
        mother_name_en: clean.motherNameEn,
        full_name: clean.fullName,
        father_name: clean.fatherName,
        mother_name: clean.motherName,
        date_of_birth: clean.dateOfBirth,
        document_number: clean.documentNumber,
      })
      .eq('id', recordId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error || !data) {
      throw new Error('তথ্য আপডেট করা যায়নি।');
    }

    return {
      id: String(data.id),
      userId: String(data.user_id),
      documentType: data.document_type === 'birth' ? 'birth' : 'nid',
      ...normalizeRecordFields(data as Record<string, unknown>),
      rawText: typeof data.raw_text === 'string' ? data.raw_text : undefined,
      notes: typeof data.notes === 'string' ? data.notes : undefined,
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  }

  const all = readAllLocalRecords();
  const idx = all.findIndex((r) => r.id === recordId && r.userId === userId);
  if (idx === -1) {
    throw new Error('রেকর্ডটি পাওয়া যায়নি।');
  }
  const updated: ScanRecord = {
    ...all[idx],
    ...clean,
    updatedAt: new Date().toISOString(),
  };
  all[idx] = updated;
  writeAllLocalRecords(all);
  return updated;
}

export async function deleteScanRecord(userId: string, recordId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('scan_records')
      .delete()
      .eq('id', recordId)
      .eq('user_id', userId);

    if (error) {
      throw new Error('তথ্য মুছে ফেলা যায়নি।');
    }
    return;
  }

  const all = readAllLocalRecords();
  writeAllLocalRecords(all.filter((r) => !(r.id === recordId && r.userId === userId)));
}

export function clearTemporarySessionData(): void {
  try {
    sessionStorage.clear();
  } catch {
    // Ignore storage access errors
  }
}

// ---------------- Real Visitor Counter ----------------

interface StoredVisitorData {
  date: string;
  todayCount: number;
  totalCount: number;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function subscribeVisitorMetrics(
  onUpdate: (metrics: VisitorMetrics) => void
): () => void {
  const tabId = safeId();
  const activeTabs = new Map<string, number>();
  activeTabs.set(tabId, Date.now());

  const today = getTodayIsoDate();
  let todayVisitors = 1;
  let totalVisitors = 1;

  const readLocalStats = (): StoredVisitorData => {
    try {
      const raw = localStorage.getItem(KEYS.visitorStats);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredVisitorData>;
        return {
          date: typeof parsed.date === 'string' ? parsed.date : today,
          todayCount: typeof parsed.todayCount === 'number' ? parsed.todayCount : 0,
          totalCount: typeof parsed.totalCount === 'number' ? parsed.totalCount : 0,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { date: today, todayCount: 0, totalCount: 0 };
  };

  const pruneAndEmit = () => {
    const cutoff = Date.now() - 25000;
    for (const [id, ts] of activeTabs.entries()) {
      if (id !== tabId && ts < cutoff) {
        activeTabs.delete(id);
      }
    }
    activeTabs.set(tabId, Date.now());
    onUpdate({
      liveVisitors: Math.max(1, activeTabs.size),
      todayVisitors,
      totalVisitors,
    });
  };

  const initCounts = async () => {
    const alreadyCountedThisSession = sessionStorage.getItem(KEYS.visitRecordedSession) === '1';

    if (isSupabaseConfigured && supabase) {
      try {
        if (!alreadyCountedThisSession) {
          const { data, error } = await supabase.rpc('record_visit');
          if (!error && data) {
            sessionStorage.setItem(KEYS.visitRecordedSession, '1');
            todayVisitors = Number(data.today_visitors ?? 1);
            totalVisitors = Number(data.total_visitors ?? todayVisitors);
            pruneAndEmit();
            return;
          }
        } else {
          const { data } = await supabase
            .from('visitor_daily_counts')
            .select('visit_date, visit_count');
          if (data && Array.isArray(data)) {
            totalVisitors = data.reduce((acc, r) => acc + Number(r.visit_count ?? 0), 0);
            const todayRow = data.find((r) => r.visit_date === today);
            todayVisitors = Number(todayRow?.visit_count ?? 1);
            pruneAndEmit();
            return;
          }
        }
      } catch {
        // Fallback to local count if RPC fails
      }
    }

    const stored = readLocalStats();
    let nextToday = stored.date === today ? stored.todayCount : 0;
    let nextTotal = stored.totalCount;

    if (!alreadyCountedThisSession) {
      nextToday += 1;
      nextTotal += 1;
      sessionStorage.setItem(KEYS.visitRecordedSession, '1');
      try {
        localStorage.setItem(
          KEYS.visitorStats,
          JSON.stringify({ date: today, todayCount: nextToday, totalCount: nextTotal })
        );
      } catch {
        // Ignore storage errors
      }
    } else if (nextToday === 0) {
      nextToday = 1;
      nextTotal = Math.max(1, nextTotal);
    }

    todayVisitors = nextToday;
    totalVisitors = nextTotal;
    pruneAndEmit();
  };

  void initCounts();

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('hia_live_presence');
    channel.onmessage = (event) => {
      const msg = event.data as { type?: string; id?: string };
      if (!msg?.id || msg.id === tabId) return;
      if (msg.type === 'ping') {
        activeTabs.set(msg.id, Date.now());
        pruneAndEmit();
      } else if (msg.type === 'bye') {
        activeTabs.delete(msg.id);
        pruneAndEmit();
      }
    };
    channel.postMessage({ type: 'ping', id: tabId });
  }

  const intervalId = window.setInterval(() => {
    channel?.postMessage({ type: 'ping', id: tabId });
    pruneAndEmit();
  }, 10000);

  return () => {
    window.clearInterval(intervalId);
    if (channel) {
      channel.postMessage({ type: 'bye', id: tabId });
      channel.close();
    }
  };
}
