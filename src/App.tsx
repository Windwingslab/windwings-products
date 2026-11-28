import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  INITIAL_CMS_DB,
  fetchPublishedDb,
  loadDraft,
  saveDraft,
  clearDraft,
  isPreviewMode,
  setPreviewMode,
} from './content/siteCmsData';
import { getSession, track, MemberUser } from './services/store';
import { getHashPath } from './services/route';
import { Header } from './components/Header';
import { FooterCTA } from './components/FooterCTA';
import { ArticleModal } from './components/ArticleModal';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { ToolsPage } from './pages/ToolsPage';
import { SoloCompanyPage } from './pages/SoloCompanyPage';
import { PricingPage } from './pages/PricingPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/LoginPage';
import { MemberPage } from './pages/MemberPage';
import { AdminPage } from './pages/AdminPage';

export const App: React.FC = () => {
  const [path, setPath] = useState(() => getHashPath());
  const [routeKey, setRouteKey] = useState(0);
  const [published, setPublished] = useState<SiteCmsDatabase>(INITIAL_CMS_DB);
  const [draft, setDraft] = useState<SiteCmsDatabase | null>(() => loadDraft());
  const [preview, setPreview] = useState(() => isPreviewMode());
  const [session, setSession] = useState<MemberUser | null>(() => getSession());
  const [modalPost, setModalPost] = useState<ArticlePost | null>(null);

  useEffect(() => {
    fetchPublishedDb().then((db) => db && setPublished(db));
    const onHash = () => {
      setPath(getHashPath());
      setRouteKey((k) => k + 1);
      window.scrollTo({ top: 0 });
    };
    const onSession = () => setSession(getSession());
    window.addEventListener('hashchange', onHash);
    window.addEventListener('fry-session', onSession);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('fry-session', onSession);
    };
  }, []);

  useEffect(() => {
    if (!path.startsWith('/admin')) track('page_view', path);
  }, [path, routeKey]);

  const isAdmin = path.startsWith('/admin');
  const working = draft ?? published;
  const cms = preview && draft ? draft : published;

  const updateDraft = (db: SiteCmsDatabase) => {
    setDraft(db);
    saveDraft(db);
  };

  const renderPage = () => {
    if (isAdmin) {
      return (
        <AdminPage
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
          onPreviewPost={setModalPost}
        />
      );
    }
    if (path.startsWith('/courses')) return <CoursesPage cms={cms} onSelectPost={setModalPost} />;
    if (path.startsWith('/tools')) return <ToolsPage cms={cms} />;
    if (path.startsWith('/solo-company')) return <SoloCompanyPage cms={cms} onSelectPost={setModalPost} />;
    if (path.startsWith('/pricing')) return <PricingPage key={routeKey} cms={cms} session={session} />;
    if (path.startsWith('/about')) return <AboutPage site={cms.site} />;
    if (path.startsWith('/login')) return <LoginPage key={routeKey} brandName={cms.site.brand.name} />;
    if (path.startsWith('/me')) return <MemberPage cms={cms} session={session} />;
    return <HomePage cms={cms} onSelectPost={setModalPost} />;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header currentPath={path} brandName={cms.site.brand.name} brandTagline={cms.site.brand.tagline} session={session} />
      <main className="flex-1">{renderPage()}</main>
      {!isAdmin && <FooterCTA site={cms.site} />}
      <ArticleModal post={modalPost} onClose={() => setModalPost(null)} session={session} />
      {preview && draft && !isAdmin && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#18181b] text-white text-[13px] font-bold shadow-xl">
          <span className="w-2 h-2 rounded-full bg-[#FF8A00]" />
          正在预览未发布的草稿（仅本机可见）
          <button
            type="button"
            onClick={() => {
              setPreviewMode(false);
              setPreview(false);
            }}
            className="px-3 py-1 rounded-full bg-white text-[#18181b] text-[12px]"
          >
            退出预览
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
