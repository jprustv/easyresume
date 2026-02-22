"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { FileText, Plus, Pencil, Trash2, Loader2, LogIn, ArrowLeft } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import AuthModal from '../components/AuthModal';
import type { ResumeEntry } from '../lib/resumeManager';

export default function DashboardClient() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const { showError } = useNotification();

  const [resumes, setResumes] = useState<ResumeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchResumes = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/resumes');
      if (!res.ok) throw new Error('Failed to load resumes');
      const data = await res.json();
      setResumes(data.resumes ?? []);
    } catch (err: any) {
      showError(err.message ?? 'Failed to load resumes');
    } finally {
      setLoading(false);
    }
  }, [user, showError]);

  useEffect(() => {
    if (!authLoading && user) fetchResumes();
    if (!authLoading && !user) setLoading(false);
  }, [authLoading, user, fetchResumes]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? 'Failed to create resume');
      }
      await fetchResumes();
    } catch (err: any) {
      showError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (resumeId: string) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) throw new Error('Rename failed');
      setEditingId(null);
      await fetchResumes();
    } catch (err: any) {
      showError(err.message);
    }
  };

  const handleDelete = async (resumeId: string) => {
    setDeletingId(resumeId);
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchResumes();
    } catch (err: any) {
      showError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric',
      });
    } catch { return dateStr; }
  };

  // ── Not authenticated ──────────────────────────────────────────

  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b sticky top-0 z-40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <div className="bg-primary text-white p-1.5 rounded"><FileText size={24} /></div>
              <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
            </a>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center py-32 px-4 text-center">
          <LogIn size={48} className="text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('dashboard.signInRequired')}</h2>
          <p className="text-gray-500 mb-6 max-w-md">{t('dashboard.signInDescription')}</p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
          >
            {t('auth.signIn')}
          </button>
        </div>
        <AuthModal open={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    );
  }

  // ── Loading ────────────────────────────────────────────────────

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  // ── Authenticated dashboard ────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded"><FileText size={24} /></div>
            <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
          </a>
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
            >
              <ArrowLeft size={14} />
              {t('dashboard.backToEditor')}
            </a>
            <span className="text-sm text-gray-400 hidden sm:inline">{user?.email}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t('dashboard.title')}</h2>
            <p className="text-gray-500 text-sm mt-1">{t('dashboard.subtitle')}</p>
          </div>
          <button
            onClick={handleCreate}
            disabled={creating}
            className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-60 flex items-center gap-2 text-sm"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            {t('dashboard.newResume')}
          </button>
        </div>

        {resumes.length === 0 ? (
          <div className="text-center py-20">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-700 mb-2">{t('dashboard.empty')}</h3>
            <p className="text-gray-500 text-sm mb-6">{t('dashboard.emptyHint')}</p>
            <button
              onClick={handleCreate}
              disabled={creating}
              className="bg-primary text-white px-5 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors inline-flex items-center gap-2"
            >
              <Plus size={16} />
              {t('dashboard.createFirst')}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition-shadow group"
              >
                {/* Name / edit */}
                {editingId === r.id ? (
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleRename(r.id); }}
                    className="flex items-center gap-2 mb-3"
                  >
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 border rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary outline-none"
                      autoFocus
                      maxLength={100}
                    />
                    <button type="submit" className="text-primary text-sm font-medium">{t('dashboard.save')}</button>
                    <button type="button" onClick={() => setEditingId(null)} className="text-gray-400 text-sm">{t('dashboard.cancel')}</button>
                  </form>
                ) : (
                  <h3 className="font-semibold text-gray-800 mb-1 truncate">{r.name}</h3>
                )}

                <p className="text-xs text-gray-400 mb-4">
                  {t('dashboard.lastUpdated')} {formatDate(r.updated_at || r.created_at)}
                </p>

                {/* Actions */}
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a
                    href={`/?resumeId=${r.id}`}
                    className="text-primary text-sm font-medium hover:underline"
                  >
                    {t('dashboard.open')}
                  </a>
                  <button
                    onClick={() => { setEditingId(r.id); setEditName(r.name); }}
                    className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                    title={t('dashboard.rename')}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    disabled={deletingId === r.id}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 disabled:opacity-50"
                    title={t('dashboard.delete')}
                  >
                    {deletingId === r.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
