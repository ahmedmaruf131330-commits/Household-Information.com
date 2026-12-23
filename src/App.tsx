import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell.tsx';
import { HomePage } from './components/HomePage.tsx';
import { ScannerPage } from './components/ScannerPage.tsx';
import { HistoryPage } from './components/HistoryPage.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { DeveloperPage } from './components/DeveloperPage.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { ToastBanner, type ToastMessage } from './components/ToastBanner.tsx';
import {
  applyThemeMode,
  clearTemporarySessionData,
  deleteScanRecord,
  fetchScanRecords,
  getCurrentUser,
  loadPrivacySettings,
  loadThemeMode,
  savePrivacySettings,
  saveScanRecord,
  saveThemeMode,
  signOutUser,
  subscribeVisitorMetrics,
} from './lib/storage.ts';
import { isSupabaseConfigured, supabase } from './lib/supabase.ts';
import type {
  AppPage,
  DocumentType,
  ExtractedDocData,
  PrivacySettings,
  ScanRecord,
  ThemeMode,
  UserProfile,
  VisitorMetrics,
} from './types.ts';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());
  const [privacy, setPrivacy] = useState<PrivacySettings>(() => loadPrivacySettings());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [records, setRecords] = useState<ScanRecord[]>([]);
  const [recordsLoading, setRecordsLoading] = useState(false);

  const [visitors, setVisitors] = useState<VisitorMetrics>({
    liveVisitors: 1,
    todayVisitors: 1,
    totalVisitors: 1,
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  // Apply theme & listen to system color scheme changes
  useEffect(() => {
    applyThemeMode(themeMode);
    saveThemeMode(themeMode);

    if (themeMode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyThemeMode('system');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [themeMode]);

  // Live visitor tracking
  useEffect(() => {
    const unsubscribe = subscribeVisitorMetrics((metrics) => {
      setVisitors(metrics);
    });
    return unsubscribe;
  }, []);

  // Load current user & subscribe to Supabase auth changes when configured
  useEffect(() => {
    let active = true;
    void getCurrentUser().then((profile) => {
      if (active) setUser(profile);
    });

    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) {
          setUser(null);
          return;
        }
        const metaName =
          typeof session.user.user_metadata?.full_name === 'string'
            ? session.user.user_metadata.full_name
            : '';
        setUser({
          id: session.user.id,
          email: session.user.email ?? '',
          fullName: metaName || (session.user.email?.split('@')[0] ?? 'ব্যবহারকারী'),
          mode: 'supabase',
        });
      });
      return () => {
        active = false;
        data.subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  // Fetch user's private scan records whenever authenticated user changes
  useEffect(() => {
    if (!user) {
      setRecords([]);
      setRecordsLoading(false);
      return;
    }

    let active = true;
    setRecordsLoading(true);
    fetchScanRecords(user.id)
      .then((list) => {
        if (active) setRecords(list);
      })
      .catch(() => {
        if (active) showToast('error', 'সংরক্ষিত তথ্য লোড করা যায়নি।');
      })
      .finally(() => {
        if (active) setRecordsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, showToast]);

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdatePrivacy = (next: PrivacySettings) => {
    setPrivacy(next);
    savePrivacySettings(next);
  };

  const handleOpenAuth = (reason?: string) => {
    setAuthReason(reason);
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (profile: UserProfile) => {
    setUser(profile);
    showToast('success', `স্বাগতম, ${profile.fullName}!`);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    setRecords([]);
    if (currentPage === 'history') {
      setCurrentPage('home');
    }
  };

  const handleSaveRecord = async (
    docType: DocumentType,
    extracted: ExtractedDocData,
    options?: { rawText?: string }
  ) => {
    if (!user) {
      throw new Error('তথ্য সংরক্ষণের জন্য প্রথমে লগইন করুন।');
    }
    const saved = await saveScanRecord(user.id, docType, extracted, options);
    setRecords((prev) => [saved, ...prev]);
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!user) {
      throw new Error('অনুগ্রহ করে প্রথমে লগইন করুন।');
    }
    await deleteScanRecord(user.id, recordId);
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
  };

  const handleClearTempData = () => {
    clearTemporarySessionData();
  };

  return (
    <AppShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      user={user}
      onOpenAuth={() => handleOpenAuth()}
    >
      {currentPage === 'home' && (
        <HomePage
          onNavigate={handleNavigate}
          visitors={visitors}
          savedCount={records.length}
          isLoggedIn={Boolean(user)}
        />
      )}

      {(currentPage === 'nid' || currentPage === 'birth') && (
        <ScannerPage
          mode={currentPage}
          user={user}
          privacy={privacy}
          onUpdatePrivacy={handleUpdatePrivacy}
          onBack={() => handleNavigate('home')}
          onRequireAuth={(reason) => handleOpenAuth(reason)}
          onSave={handleSaveRecord}
          onToast={showToast}
        />
      )}

      {currentPage === 'history' && (
        <HistoryPage
          user={user}
          records={records}
          isLoading={recordsLoading}
          onOpenAuth={() => handleOpenAuth()}
          onDelete={handleDeleteRecord}
          onNavigateScanner={(docType) => handleNavigate(docType)}
          onToast={showToast}
        />
      )}

      {currentPage === 'settings' && (
        <SettingsPage
          themeMode={themeMode}
          onChangeTheme={setThemeMode}
          privacy={privacy}
          onUpdatePrivacy={handleUpdatePrivacy}
          user={user}
          onOpenAuth={() => handleOpenAuth()}
          onSignOut={handleSignOut}
          onClearTempData={handleClearTempData}
          onToast={showToast}
        />
      )}

      {currentPage === 'developer' && <DeveloperPage />}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthReason(undefined);
        }}
        onAuthenticated={handleAuthenticated}
        reasonMessage={authReason}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </AppShell>
  );
}
