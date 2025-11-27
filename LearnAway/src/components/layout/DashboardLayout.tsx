import React, { useState, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  UserIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';

interface SidebarLink {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  current?: boolean;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  sidebarLinks: SidebarLink[];
  title: string;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ 
  children, 
  sidebarLinks, 
  title 
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, signOut, user, session } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  // Update current state based on location - memoized to prevent unnecessary re-renders
  const updatedSidebarLinks = useMemo(() => 
    sidebarLinks.map(link => ({
      ...link,
      current: location.pathname === link.href
    })),
    [sidebarLinks, location.pathname]
  );

  // If no session or user, don't render the dashboard
  if (!session || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl transform ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } transition-transform duration-300 ease-in-out lg:hidden`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">LA</span>
            </div>
            <span className="text-xl font-bold text-gray-900">LearnAway</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(false)}
          >
            <XMarkIcon className="h-6 w-6" />
          </Button>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2">
          {updatedSidebarLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                link.current
                  ? 'bg-emerald-100 text-emerald-600 border-r-2 border-emerald-600'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <link.icon className={`mr-3 h-5 w-5 ${
                link.current ? 'text-emerald-600' : 'text-gray-400 group-hover:text-gray-500'
              }`} />
              {link.name}
            </Link>
          ))}
        </nav>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200 shadow-sm">
          {/* Logo */}
          <div className="flex items-center px-6 py-4 border-b border-gray-200">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">LA</span>
              </div>
              <span className="text-xl font-bold text-gray-900">LearnAway</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {updatedSidebarLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className={`group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  link.current
                    ? 'bg-emerald-100 text-emerald-600 border-r-2 border-emerald-600'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <link.icon className={`mr-3 h-5 w-5 ${
                  link.current ? 'text-emerald-600' : 'text-gray-400 group-hover:text-gray-500'
                }`} />
                {link.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top navbar */}
        <div className="sticky top-0 z-40 bg-white shadow-sm border-b border-gray-200">
          <div className="flex items-center justify-between px-4 py-3 lg:px-6">
            {/* Mobile menu button and title */}
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Bars3Icon className="h-6 w-6" />
              </Button>
              <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
            </div>

            {/* Profile dropdown */}
            <div className="relative">
              <Button
                variant="ghost"
                className="flex items-center space-x-3 text-sm"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
              >
                <div className="flex items-center space-x-3">
                  {profile?.avatar_url ? (
                    <img 
                      src={profile.avatar_url} 
                      alt="Profile" 
                      className="w-8 h-8 rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-emerald-600 rounded-full flex items-center justify-center">
                      <UserIcon className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-gray-900">
                      {profile?.full_name || profile?.email || 'Loading...'}
                    </div>
                    <div className="text-xs text-gray-500 capitalize">
                      {profile?.role || '...'}
                    </div>
                  </div>
                  <ChevronDownIcon className="w-4 h-4 text-gray-400" />
                </div>
              </Button>

              {/* Profile dropdown menu */}
              {profileMenuOpen && (
                <Card className="absolute right-0 mt-2 w-56 shadow-lg z-50">
                  <CardContent className="p-0">
                    <div className="py-1">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <div className="text-sm font-medium text-gray-900">
                          {profile?.full_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {profile?.email}
                        </div>
                      </div>
                      
                      <button
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/teacher/profile');
                        }}
                      >
                        <UserIcon className="mr-3 h-4 w-4 text-gray-400" />
                        View Profile
                      </button>
                      
                      <div className="border-t border-gray-100">
                        <button
                          className="flex items-center w-full px-4 py-2 text-sm text-red-700 hover:bg-red-50"
                          onClick={handleSignOut}
                        >
                          <ArrowRightOnRectangleIcon className="mr-3 h-4 w-4 text-red-400" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          {children}
        </main>
      </div>

      {/* Click outside to close profile menu */}
      {profileMenuOpen && (
        <div 
          className="fixed inset-0 z-30" 
          onClick={() => setProfileMenuOpen(false)}
        />
      )}
    </div>
  );
};

export default DashboardLayout;