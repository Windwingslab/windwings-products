import React, { useEffect, useState } from 'react';
import rawProductsDb from '../products.json';
import {
  ProductsDatabase,
  HERO_CTA_OPTIONS,
} from './content/copyData';
import { Header } from './components/Header';
import { ReviewToolbar } from './components/ReviewToolbar';
import { FooterCTA } from './components/FooterCTA';
import { HomePage } from './pages/HomePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { AboutPage } from './pages/AboutPage';

const productsDb = rawProductsDb as ProductsDatabase;

function parseHashRoute(hash: string): { path: string; section?: string } {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');
  const params = new URLSearchParams(queryPart || '');
  return {
    path: pathPart.startsWith('/') ? pathPart : `/${pathPart}`,
    section: params.get('section') || undefined,
  };
}

export const App: React.FC = () => {
  const [route, setRoute] = useState(() => parseHashRoute(window.location.hash));
  const [reviewMode, setReviewMode] = useState<boolean>(true);
  const [headlineKey, setHeadlineKey] = useState<'A' | 'B'>('B');
  const [ctaKey, setCtaKey] =
    useState<keyof typeof HERO_CTA_OPTIONS>('featured_product');
  const [showUnlisted, setShowUnlisted] = useState<boolean>(false);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute(window.location.hash);
      setRoute(next);
      if (next.section === 'products') {
        setTimeout(() => {
          document
            .getElementById('products-section')
            ?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const allProducts = productsDb.products;
  const listedProducts = allProducts.filter((p) => p.listed);
  const activeCta = HERO_CTA_OPTIONS[ctaKey];

  const isProductDetail = route.path.startsWith('/products/');
  const productSlug = isProductDetail
    ? route.path.replace('/products/', '').trim()
    : '';
  const isAbout = route.path === '/about';

  return (
    <div className="min-h-screen flex flex-col bg-ink text-text">
      <Header
        currentPath={route.path}
        reviewMode={reviewMode}
        onToggleReviewMode={() => setReviewMode((prev) => !prev)}
        primaryCtaLabel={activeCta.label}
        primaryCtaHash={activeCta.targetHash}
      />

      <ReviewToolbar
        reviewMode={reviewMode}
        headlineKey={headlineKey}
        onChangeHeadlineKey={setHeadlineKey}
        ctaKey={ctaKey}
        onChangeCtaKey={setCtaKey}
        showUnlisted={showUnlisted}
        onToggleShowUnlisted={() => setShowUnlisted((prev) => !prev)}
        totalProductsCount={allProducts.length}
        listedProductsCount={listedProducts.length}
      />

      <main className="flex-1">
        {isProductDetail ? (
          <ProductDetailPage
            slug={productSlug}
            products={allProducts}
            reviewMode={reviewMode}
          />
        ) : isAbout ? (
          <AboutPage reviewMode={reviewMode} />
        ) : (
          <HomePage
            products={allProducts}
            headlineKey={headlineKey}
            primaryCtaLabel={activeCta.label}
            primaryCtaHash={activeCta.targetHash}
            reviewMode={reviewMode}
            showUnlisted={showUnlisted}
            onToggleShowUnlisted={() => setShowUnlisted((prev) => !prev)}
          />
        )}
      </main>

      <FooterCTA
        primaryCtaLabel={activeCta.label}
        primaryCtaHash={activeCta.targetHash}
        reviewMode={reviewMode}
      />
    </div>
  );
};

export default App;
