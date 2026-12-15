import React, { useEffect, useState } from 'react';
import { Check, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FILMMAKER_ROLES } from '../data/curatedFrames';
import { updateProfileApi } from '../lib/api';

interface ProfilePageProps {
  onOpenAuth: () => void;
}

export function ProfilePage({ onOpenAuth }: ProfilePageProps) {
  const { firebaseUser, profile, loading, profileError, getIdToken, refreshProfile, setProfile, signOut } = useAuth();
  const [name, setName] = useState('');
  const [role, setRole] = useState('Film Student');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setRole(profile.role);
      setBio(profile.bio);
    } else if (firebaseUser) {
      setName(firebaseUser.displayName ?? '');
    }
  }, [profile, firebaseUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Session expired. Please sign in again.');
      const updated = await updateProfileApi(token, { name, role, bio });
      setProfile(updated);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err: any) {
      setError(err?.message || 'Could not save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="py-16 max-w-lg mx-auto text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-[#12141A] border border-[#232732] flex items-center justify-center">
          <UserIcon className="w-6 h-6 text-[#E5A93C]" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#F3F4F6]">
            Filmmaker Account
          </h1>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Sign in with Google to use a configured account archive and edit your filmmaker profile. Browser reports are available in History.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="px-6 py-3 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] transition-colors cursor-pointer"
        >
          Continue with Google
        </button>
      </div>
    );
  }

  return (
    <div className="py-10 max-w-[920px] mx-auto space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#232732] pb-6">
        <div className="flex items-center gap-4">
          {profile?.photoUrl || firebaseUser.photoURL ? (
            <img
              src={profile?.photoUrl || firebaseUser.photoURL || ''}
              alt={profile?.name || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-[#2B303E]"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#171A22] border border-[#2B303E] flex items-center justify-center text-lg font-semibold text-[#E5A93C]">
              {(profile?.name || firebaseUser.email || 'F').charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-semibold text-[#F3F4F6]">
              {profile?.name || firebaseUser.displayName || 'Filmmaker'}
            </h1>
            <p className="text-xs font-mono text-[#94A3B8] mt-0.5">
              {profile?.email || firebaseUser.email} · {profile?.role || 'Film Student'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void signOut().catch(() => setError('Could not sign out. Please try again.'))}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#2B303E] text-sm font-medium text-[#CBD5E1] hover:border-[#7F1D1D] hover:text-[#FCA5A5] transition-colors whitespace-nowrap cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {profileError && (
        <div role="alert" className="rounded-lg border border-[#7F1D1D] bg-[#241114] px-4 py-3 text-sm text-[#FCA5A5]">
          {profileError}{' '}
          <button type="button" onClick={() => void refreshProfile()} className="underline cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {/* Studio Metrics Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
          <p className="text-xs text-[#94A3B8]">Total Analyses</p>
          <p className="text-2xl font-mono font-semibold text-[#F3F4F6] tabular-nums mt-1.5">
            {profile?.stats.totalAnalyses ?? 0}
          </p>
        </div>
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
          <p className="text-xs text-[#94A3B8]">Top Camera Shot</p>
          <p className="text-sm font-semibold text-[#F3F4F6] mt-2 truncate">
            {profile?.stats.favoriteShot ?? '—'}
          </p>
        </div>
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
          <p className="text-xs text-[#94A3B8]">Top Colour Style</p>
          <p className="text-sm font-semibold text-[#F3F4F6] mt-2 truncate">
            {profile?.stats.favoriteColourStyle ?? '—'}
          </p>
        </div>
        <div className="rounded-xl bg-[#12141A] border border-[#232732] p-5">
          <p className="text-xs text-[#94A3B8]">Top Lighting</p>
          <p className="text-sm font-semibold text-[#F3F4F6] mt-2 truncate">
            {profile?.stats.favoriteLighting ?? '—'}
          </p>
        </div>
      </div>

      {/* Editable Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#12141A] border border-[#232732] p-6 sm:p-8 space-y-6"
      >
        <div>
          <h2 className="text-lg font-semibold text-[#F3F4F6]">
            Profile Preferences
          </h2>
          <p className="text-sm text-[#94A3B8] mt-0.5">
            Update how your name and filmmaking focus appear in your workspace.
          </p>
        </div>

        {error && (
          <p className="text-sm text-[#FCA5A5] bg-[#241114] border border-[#7F1D1D] rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <label className="block space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1]">
              Display Name
            </span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D11] border border-[#232732] text-sm text-[#F3F4F6] focus:border-[#E5A93C]"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1]">
              Filmmaking Discipline
            </span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D11] border border-[#232732] text-sm text-[#F3F4F6] focus:border-[#E5A93C]"
            >
              {FILMMAKER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-xs font-medium text-[#CBD5E1]">
            Cinematography Focus / Bio
          </span>
          <textarea
            rows={3}
            maxLength={320}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="e.g., Studying low-key chiaroscuro lighting and anamorphic framing for my thesis short film."
            className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0D11] border border-[#232732] text-sm text-[#F3F4F6] placeholder:text-[#64748B] focus:border-[#E5A93C]"
          />
        </label>

        <div className="flex items-center justify-between gap-4 pt-2">
          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            {profile?.createdAt
              ? `Member since ${new Date(profile.createdAt).toLocaleDateString()}`
              : ''}
          </span>
          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E5A93C]">
                <Check className="w-4 h-4" />
                Saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving || loading || !profile}
              className="px-5 py-2.5 rounded-lg bg-[#E5A93C] text-[#0A0B0E] text-sm font-semibold hover:bg-[#EEB955] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
