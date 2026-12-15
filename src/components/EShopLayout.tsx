import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import EShopHeader from './EShopHeader';
import Footer from './Footer';

interface EShopLayoutProps {
  children: ReactNode;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  hideSearch?: boolean;
}

const EShopLayout = ({ children, searchQuery, onSearchChange, hideSearch = false }: EShopLayoutProps) => {
  const location = useLocation();
  const isProjectPage = location.pathname.startsWith('/project-kits') || location.pathname.startsWith('/project/') || location.pathname.startsWith('/product-development');

  const paddingClass = isProjectPage ? 'pt-0' : 'pt-4 sm:pt-6';

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-background overflow-x-clip">
      <EShopHeader searchQuery={searchQuery} onSearchChange={onSearchChange} hideSearch={hideSearch} />
      <main className={`flex-1 flex flex-col w-full max-w-full overflow-x-clip ${paddingClass}`}>
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default EShopLayout;
