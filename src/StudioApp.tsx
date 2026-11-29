import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  INITIAL_CMS_DB,
  loadDraft,
  saveDraft,
  clearDraft,
  isPreviewMode,
  setPreviewMode,
  normalizeDb,
} from './content/siteCmsData';
import { apiFetchPublicCms, probeBackend } from './services/api';
import { AdminPage } from './pages/AdminPage';
import { ArticleModal } from './components/ArticleModal';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const StudioApp: React.FC = () => {
  const [published, setPublished] = useState<SiteCmsDatabase>(INITIAL_CMS_DB);
  const [draft, setDraft] = useState<SiteCmsDatabase | null>(() => loadDraft());
  const [preview, setPreview] = useState(() => isPreviewMode());
  const [modalPost, setModalPost] = useState<ArticlePost | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone)
    );
  });

  useEffect(() => {
    let active = true;
    (async () => {
      const health = await probeBackend();
      if (!active || !health.online) return;
      try {
        const remote = await apiFetchPublicCms();
        if (active) setPublished(normalizeDb(remote));
      } catch {
        /* fallback */
      }
    })();

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      active = false;
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const working = draft ?? published;

  const updateDraft = (db: SiteCmsDatabase) => {
    setDraft(db);
    saveDraft(db);
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#18181b]">
      <AdminPage
        standalone
        installPrompt={installPrompt}
        isInstalled={isInstalled}
        onInstallAccepted={() => setInstallPrompt(null)}
        draft={working}
        published={published}
        onUpdateDraft={updateDraft}
        onPublished={(db) => {
          setPublished(db);
          updateDraft(db);
        }}
        onDiscardDraft={() => {
          clearDraft();
          setDraft(null);
        }}
        previewMode={preview}
        onTogglePreview={() => {
          setPreviewMode(!preview);
          setPreview(!preview);
        }}
        onPreviewPost={(post) => setModalPost(post)}
      />

      <ArticleModal
        post={modalPost}
        onClose={() => setModalPost(null)}
        session={null}
        isAdminPreview
      />
    </div>
  );
};

export default StudioApp;
