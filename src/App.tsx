import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppPage, Navbar } from './components/Navbar';
import { OverviewPage } from './components/OverviewPage';
import { AnalyzePage } from './components/AnalyzePage';
import { AnalysisResultView } from './components/AnalysisResultView';
import { HistoryPage } from './components/HistoryPage';
import { LearnPage } from './components/LearnPage';
import { ProfilePage } from './components/ProfilePage';
import { AuthModal } from './components/AuthModal';
import {
  deleteAnalysisApi,
  downloadLocalReport,
  fetchAnalysisByIdApi,
  fetchHistoryApi,
} from './lib/api';
import { deleteLocalAnalysis, listLocalAnalyses, readLocalAnalysis, saveLocalAnalysis } from './lib/localArchive';
import type { CuratedFrame } from './data/curatedFrames';
import type {
  AnalysisRecord,
  HistorySummaryItem,
} from './types/cinematography';

function CinematographyShell() {
  const { firebaseUser, profile, getIdToken, refreshProfile } = useAuth();
  const accountId = profile && firebaseUser?.uid === profile.uid ? profile.uid : null;
  const [page, setPage] = useState<AppPage>('overview');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [activeResult, setActiveResult] = useState<AnalysisRecord | null>(null);
  const [pendingSample, setPendingSample] = useState<CuratedFrame | null>(null);

  const [historyItems, setHistoryItems] = useState<HistorySummaryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const historyRequest = useRef(0);
  const [openingResultError, setOpeningResultError] = useState<string | null>(
    null
  );

  const loadHistory = useCallback(async () => {
    const request = ++historyRequest.current;
    setHistoryLoading(true);
    setHistoryError(null);
    setHistoryItems((items) => items.filter((item) => item.id < 0));

    const [local, account] = await Promise.allSettled([
      listLocalAnalyses(),
      accountId ? getIdToken().then((token) => token ? fetchHistoryApi(token) : []) : [],
    ]);
    if (request !== historyRequest.current) return;

    const items = [
      ...(local.status === 'fulfilled' ? local.value : []),
      ...(account.status === 'fulfilled' ? account.value : []),
    ];
    setHistoryItems(items.sort((first, second) => second.createdAt.localeCompare(first.createdAt)));
    setHistoryLoading(false);
    if (local.status === 'rejected') setHistoryError('This browser could not open its saved reports.');
    if (account.status === 'rejected') setHistoryError('Account history is currently unavailable.');
  }, [accountId, getIdToken]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const clearPendingSample = useCallback(() => setPendingSample(null), []);

  const readSavedResult = async (id: number) => {
    if (id < 0) return readLocalAnalysis(id);
    const token = await getIdToken();
    if (!token) throw new Error('Sign in to open this account report.');
    return fetchAnalysisByIdApi(id, token);
  };

  const handleNavigate = (next: AppPage) => {
    setOpeningResultError(null);
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeSample = (frame: CuratedFrame) => {
    setPendingSample(frame);
    setPage('analyze');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalysisComplete = async (result: AnalysisRecord) => {
    let record = result;
    if (!result.saved) {
      try {
        record = await saveLocalAnalysis(result);
      } catch (error) {
        console.warn('Could not save analysis in this browser.', error);
      }
    }
    setActiveResult(record);
    setPage('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (record.saved) void loadHistory();
    if (record.id && record.id > 0) void refreshProfile();
  };

  const handleOpenSavedResult = async (id: number) => {
    setOpeningResultError(null);
    try {
      const record = await readSavedResult(id);
      setActiveResult(record);
      setPage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setOpeningResultError(
        err?.message || 'Could not load that analysis report.'
      );
    }
  };

  const handleDeleteSavedResult = async (id: number) => {
    if (id < 0) {
      await deleteLocalAnalysis(id);
    } else {
      const token = await getIdToken();
      if (!token) throw new Error('Sign in to delete this account report.');
      await deleteAnalysisApi(id, token);
      void refreshProfile();
    }
    setHistoryItems((prev) => prev.filter((item) => item.id !== id));
    if (activeResult?.id === id) {
      setActiveResult(null);
    }
    void loadHistory();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0E] text-[#F3F4F6]">
      <Navbar
        currentPage={page}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6">
        {openingResultError && (
          <div className="mt-6 rounded-xl border border-[#7F1D1D] bg-[#241114] px-5 py-3 text-sm text-[#FECACA] flex items-center justify-between">
            <span>{openingResultError}</span>
            <button
              type="button"
              onClick={() => setOpeningResultError(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {page === 'overview' && (
          <OverviewPage
            recentHistory={historyItems}
            onNavigate={handleNavigate}
            onAnalyzeSample={handleAnalyzeSample}
            onOpenSavedResult={handleOpenSavedResult}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}

        {(page === 'analyze' || (page === 'result' && !activeResult)) && (
          <AnalyzePage
            pendingSample={pendingSample}
            onClearPendingSample={clearPendingSample}
            onAnalysisComplete={handleAnalysisComplete}
          />
        )}

        {page === 'result' && activeResult && (
          <AnalysisResultView
            record={activeResult}
            onNewAnalysis={() => handleNavigate('analyze')}
            onBackToHistory={() => handleNavigate('history')}
          />
        )}

        {page === 'history' && (
          <HistoryPage
            items={historyItems}
            loading={historyLoading}
            error={historyError}
            onRetry={loadHistory}
            onOpenResult={handleOpenSavedResult}
            onDeleteResult={handleDeleteSavedResult}
            onDownloadResult={async (id) => downloadLocalReport(await readSavedResult(id), 'html')}
            onNavigateAnalyze={() => handleNavigate('analyze')}
          />
        )}

        {page === 'learn' && (
          <LearnPage onAnalyzeSample={handleAnalyzeSample} />
        )}

        {page === 'profile' && (
          <ProfilePage onOpenAuth={() => setAuthModalOpen(true)} />
        )}
      </main>

      <footer className="border-t border-[#232732] mt-16">
        <div className="max-w-[1280px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>
            CineFrame · Visual Cinematography Analysis — Understand the Art Behind Every Frame.
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('analyze')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Analyse Frame
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('learn')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Film Guide
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('history')}
              className="hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Archive
            </button>
          </div>
        </div>
      </footer>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CinematographyShell />
    </AuthProvider>
  );
}
