import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppPage =
  | 'overview'
  | 'analyze'
  | 'result'
  | 'history'
  | 'learn'
  | 'profile';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onOpenAuth: () => void;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'analyze', label: 'Analyse' },
  { id: 'history', label: 'History' },
  { id: 'learn', label: 'Learn' },
  { id: 'profile', label: 'Profile' },
];

export function Navbar({ currentPage, onNavigate, onOpenAuth }: NavbarProps) {
  const { firebaseUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#232732] bg-[#0A0B0E]/92 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="font-display text-lg font-semibold tracking-tight text-[#F3F4F6] hover:text-[#E5A93C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          CineFrame
        </button>

        {/* Zone 2: Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPage === item.id ||
              (item.id === 'analyze' && currentPage === 'result');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#F3F4F6]'
                    : 'text-[#94A3B8] hover:text-[#F3F4F6]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#E5A93C]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleNav('analyze')}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-[#E5A93C] text-[#0A0B0E] hover:bg-[#EEB955] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analyse Frame
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-[#E5A93C] text-[#0A0B0E] hover:bg-[#EEB955] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#232732] text-[#F3F4F6] hover:bg-[#12141A]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#232732] bg-[#0E1015] px-6 py-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentPage === item.id ||
              (item.id === 'analyze' && currentPage === 'result');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#171A22] text-[#E5A93C]'
                    : 'text-[#CBD5E1] hover:bg-[#14171F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#232732]">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => handleNav('analyze')}
                className="w-full px-4 py-2.5 text-sm font-medium rounded-lg bg-[#E5A93C] text-[#0A0B0E]"
              >
                Analyse Frame
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full px-4 py-2.5 text-sm font-medium rounded-lg bg-[#E5A93C] text-[#0A0B0E]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
