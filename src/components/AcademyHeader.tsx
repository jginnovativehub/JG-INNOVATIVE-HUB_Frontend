import { Link, useLocation } from 'react-router-dom';
import { User, LogIn, ArrowRight, LayoutDashboard, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import LogoMark from '@/components/LogoMark';
import { UserMenuDropdown } from './UserMenuDropdown';
import { buildLoginRedirectUrl, rememberScrollBeforeLogin } from '@/utils/authRedirect';

const AcademyHeader = () => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const loginUrl = buildLoginRedirectUrl(location);

  // Render Tutor action button dynamically
  const renderTutorButton = () => {
    if (isAuthenticated && user) {
      if (user.role === 'tutor') {
        return (
          <Link to="/tutor-dashboard">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-full border-primary/50 text-primary hover:bg-primary/10 text-xs sm:text-sm">
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Tutor Dashboard</span>
            </Button>
          </Link>
        );
      }
      if (user.tutorStatus === 'pending') {
        return (
          <Button variant="ghost" size="sm" className="gap-1.5 rounded-full text-xs sm:text-sm text-yellow-500/80 hover:text-yellow-500 bg-yellow-500/5 hover:bg-yellow-500/10 cursor-default" disabled>
            <Clock className="w-3.5 h-3.5 animate-pulse" />
            <span>Pending Application</span>
          </Button>
        );
      }
    }

    return (
      <Link to={isAuthenticated ? "/tutor-registration" : "/login?redirect=/tutor-registration"} className="shrink-0">
        <Button variant="ghost" size="sm" className="gap-1 px-2 sm:px-3 text-xs sm:text-sm text-gray-300 hover:text-white hover:bg-white/10 rounded-full whitespace-nowrap">
          <span className="sm:hidden">Tutor</span>
          <span className="hidden sm:inline">Become a Tutor</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </Button>
      </Link>
    );
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#0d1520]/95 backdrop-blur-sm border-b border-white/10 shadow-sm text-white">
      <div className="container mx-auto px-3 sm:px-4">
        {/* Header grid: responsive layout */}
        <div className="flex items-center justify-between py-3 h-16 sm:h-20 gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 min-w-0">
              <LogoMark variant="navDark" priority />
              <span className="text-sm sm:text-lg font-bold text-white tracking-tight leading-none truncate">
                Innovative <span className="text-primary">Hub</span>
              </span>
            </Link>
            
            {/* Section label for Academy */}
            <span className="hidden sm:inline-block shrink-0 px-2.5 py-0.5 border border-primary/20 bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider rounded">
              Academy
            </span>
          </div>

          {/* Actions on right */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {renderTutorButton()}

            {isAuthenticated ? (
              <UserMenuDropdown />
            ) : (
              <Link to={loginUrl} onClick={() => rememberScrollBeforeLogin(location)} className="shrink-0">
                <Button variant="default" size="sm" className="gap-1.5 rounded-full px-2.5 sm:px-4 text-xs sm:text-sm bg-primary hover:bg-primary/90 text-white font-medium whitespace-nowrap">
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">Sign In</span>
                  <span className="hidden sm:inline">Login / Sign Up</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default AcademyHeader;
