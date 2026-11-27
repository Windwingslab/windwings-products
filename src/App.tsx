import React, { useEffect, useState } from 'react';
import {
  SiteCmsDatabase,
  ArticlePost,
  loadCmsDatabase,
  saveCmsDatabase,
  resetCmsDatabase,
} from './content/siteCmsData';
import { Header } from './components/Header';
import { FooterCTA } from './components/FooterCTA';
import { ArticleModal } from './components/ArticleModal';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { ToolsPage } from './pages/ToolsPage';
import { SoloCompanyPage } from './pages/SoloCompanyPage';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';

function parseHashPath(hash: string): string {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart] = cleaned.split('?');
  return pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
}

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    parseHashPath(window.location.hash)
  );
  const [cms, setCms] = useState<SiteCmsDatabase>(() => loadCmsDatabase());
  const [activeModalPost, setActiveModalPost] = useState<ArticlePost | null>(
    null
  );

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPath(parseHashPath(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Also check if remote cms-data.json on GitHub Pages has newer content when no local edits exist
  useEffect(() => {
    const hasLocalCustom = localStorage.getItem('windwings_fengrenyuan_cms_v3');
    if (hasLocalCustom) return;
    fetch('./cms-data.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((remoteDb: SiteCmsDatabase | null) => {
        if (remoteDb && Array.isArray(remoteDb.posts)) {
          setCms(remoteDb);
        }
      })
      .catch(() => {
        // Fallback to bundled INITIAL_CMS_DB
      });
  }, []);

  const handleUpdateCms = (nextDb: SiteCmsDatabase) => {
    setCms(nextDb);
    saveCmsDatabase(nextDb);
  };

  const handleResetCms = () => {
    const initial = resetCmsDatabase();
    setCms(initial);
  };

  const renderPage = () => {
    if (currentPath.startsWith('/courses')) {
      return <CoursesPage cms={cms} onSelectPost={setActiveModalPost} />;
    }
    if (currentPath.startsWith('/tools')) {
      return <ToolsPage cms={cms} />;
    }
    if (currentPath.startsWith('/solo-company')) {
      return <SoloCompanyPage cms={cms} onSelectPost={setActiveModalPost} />;
    }
    if (currentPath.startsWith('/about')) {
      return <AboutPage reviewMode={false} />;
    }
    if (currentPath.startsWith('/admin')) {
      return (
        <AdminPage
          cms={cms}
          onUpdateCms={handleUpdateCms}
          onResetCms={handleResetCms}
          onPreviewPost={setActiveModalPost}
        />
      );
    }
    return <HomePage cms={cms} onSelectPost={setActiveModalPost} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-ink text-text">
      <Header currentPath={currentPath} />

      <main className="flex-1">{renderPage()}</main>

      <FooterCTA />

      <ArticleModal
        post={activeModalPost}
        onClose={() => setActiveModalPost(null)}
      />
    </div>
  );
};

export default App;
