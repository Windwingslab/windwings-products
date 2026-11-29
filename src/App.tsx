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
  normalizeDb,
} from './content/siteCmsData';
import { getSession, track, MemberUser } from './services/store';
import { apiFetchMe, apiFetchPublicCms, isBackendOnline, LearningProgressItem, probeBackend } from './services/api';
import { getHashPath, navigate } from './services/route';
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
import { LegalPage } from './pages/LegalPage';
import { PostDetailPage } from './pages/PostDetailPage';

export const App: React.FC = () => {
  const [path, setPath] = useState(() => getHashPath());
  const [routeKey, setRouteKey] = useState(0);
  const [published, setPublished] = useState<SiteCmsDatabase>(INITIAL_CMS_DB);
  const [draft, setDraft] = useState<SiteCmsDatabase | null>(() => loadDraft());
  const [preview, setPreview] = useState(() => isPreviewMode());
  const [session, setSession] = useState<MemberUser | null>(() => getSession());
  const [progressMap, setProgressMap] = useState<Record<string, LearningProgressItem>>({});
  const [modalPost, setModalPost] = useState<ArticlePost | null>(null);
  const [modalAdminPreview, setModalAdminPreview] = useState(false);

  const refreshAuth = async () => {
    if (isBackendOnline()) {
      try {
        const me = await apiFetchMe();
        if (me.evicted) {
          setSession(null);
          setProgressMap({});
          if (!getHashPath().startsWith('/login') && !getHashPath().startsWith('/admin')) {
            navigate('/login?evicted=1');
          }
          return;
        }
        setSession((me.user as unknown as MemberUser) || null);
        const map: Record<string, LearningProgressItem> = {};
        (me.progress || []).forEach((item) => {
          map[item.postId] = item;
        });
        setProgressMap(map);
      } catch {
        setSession(null);
      }
    } else {
      setSession(getSession());
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const health = await probeBackend();
      if (!active) return;
      if (health.online) {
        try {
          const remoteCms = await apiFetchPublicCms();
          if (active) setPublished(normalizeDb(remoteCms));
        } catch {
          /* keep default */
        }
        await refreshAuth();
      } else {
        const staticDb = await fetchPublishedDb();
        if (active && staticDb) setPublished(staticDb);
      }
    })();

    const onHash = () => {
      setPath(getHashPath());
      setRouteKey((k) => k + 1);
      setModalPost(null);
      window.scrollTo({ top: 0 });
      void refreshAuth();
    };
    const onSession = () => {
      void refreshAuth();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible' && isBackendOnline() && !getHashPath().startsWith('/admin')) {
        void apiFetchPublicCms()
          .then((remoteCms) => active && setPublished(normalizeDb(remoteCms)))
          .catch(() => {});
      }
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('fry-session', onSession);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('fry-session', onSession);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  /** 访客端点击文章/课程进入独立可分享详情页 #/post/:id */
  const openPublicPost = (post: ArticlePost) => {
    navigate(`/post/${encodeURIComponent(post.id)}`);
  };

  const openAdminPreviewPost = (post: ArticlePost) => {
    setModalAdminPreview(true);
    setModalPost(post);
  };

  const handleProgressUpdate = (item: LearningProgressItem) => {
    setProgressMap((prev) => ({ ...prev, [item.postId]: item }));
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
          onPreviewPost={openAdminPreviewPost}
        />
      );
    }
    const postMatch = path.match(/^\/post\/([^/]+)$/);
    if (postMatch) {
      return (
        <PostDetailPage
          key={postMatch[1]}
          postId={decodeURIComponent(postMatch[1])}
          cms={cms}
          session={session}
          progressMap={progressMap}
          onProgressUpdate={handleProgressUpdate}
        />
      );
    }
    if (path.startsWith('/courses')) return <CoursesPage cms={cms} onSelectPost={openPublicPost} progressMap={progressMap} />;
    if (path.startsWith('/tools')) return <ToolsPage cms={cms} />;
    if (path.startsWith('/solo-company')) return <SoloCompanyPage cms={cms} onSelectPost={openPublicPost} />;
    if (path.startsWith('/pricing')) return <PricingPage key={routeKey} cms={cms} session={session} onAuthRefresh={refreshAuth} />;
    if (path.startsWith('/about')) return <AboutPage site={cms.site} />;
    if (path.startsWith('/login')) return <LoginPage key={routeKey} brandName={cms.site.brand.name} wechat={cms.site.footer.wechat} onAuthRefresh={refreshAuth} />;
    if (path.startsWith('/me')) return <MemberPage cms={cms} session={session} onAuthRefresh={refreshAuth} />;
    if (path.startsWith('/terms')) return <LegalPage cms={cms} docKey="terms" />;
    if (path.startsWith('/privacy')) return <LegalPage cms={cms} docKey="privacy" />;
    if (path.startsWith('/refund')) return <LegalPage cms={cms} docKey="refund" />;
    return <HomePage cms={cms} onSelectPost={openPublicPost} />;
  };

  return (
    <div className="min-h-screen flex flex-col">
      {!isAdmin && <Header currentPath={path} brandName={cms.site.brand.name} brandTagline={cms.site.brand.tagline} session={session} />}
      <main className="flex-1">{renderPage()}</main>
      {!isAdmin && <FooterCTA site={cms.site} />}
      <ArticleModal
        post={modalPost}
        onClose={() => setModalPost(null)}
        session={session}
        isAdminPreview={modalAdminPreview}
      />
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
