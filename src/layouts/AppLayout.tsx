import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  Crown,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { VerificationBadge } from '../components/ui/VerificationBadge';
import { DevModeBanner } from '../components/DevModeBanner';
import { dataService } from '../services/dataService';
import { hasActiveProSubscription } from '../utils/subscription';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [unreadTotal, setUnreadTotal] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const refreshUnread = async () => {
      const counts = await dataService.getUnreadCounts(user.id);
      if (active) {
        setUnreadTotal(Object.values(counts).reduce((a, b) => a + b, 0));
      }
    };

    refreshUnread();
    const unsub = dataService.subscribeMatches(user.id, () => {
      refreshUnread();
    });

    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/discover', label: 'Discover', icon: Compass },
    { to: '/matches', label: 'Matches', icon: Heart },
    { to: '/chats', label: 'Chats', icon: MessageCircle, badge: unreadTotal },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FFF4DE] text-[#1F1718] flex flex-col">
      <DevModeBanner />

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-[#EBD0C8] bg-[#FFFBF2] px-4 py-6 sticky top-0 h-screen">
          <div className="px-2">
            <BrandLogo to="/dashboard" showTagline />
          </div>

          <nav className="mt-8 flex-1 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#FFCED8] text-[#1F1718] font-bold shadow-sm border border-[#F0B4C2]'
                        : 'text-[#6E5A5C] hover:bg-[#FFDDDD]/55 hover:text-[#1F1718]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3">
                        <Icon className="h-4.5 w-4.5" />
                        {item.label}
                      </span>
                      {item.badge ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            isActive
                              ? 'bg-[#1F1718] text-[#FFF4DE]'
                              : 'bg-[#B8325D] text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </>
                  )}
                </NavLink>
              );
            })}

            <div className="my-4 border-t border-[#EBD0C8]" />

            <NavLink
              to="/safety"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#FFE8C4] text-[#1F1718] font-semibold border border-[#E9C38D]'
                    : 'text-[#6E5A5C] hover:bg-[#FFE8C4]/55 hover:text-[#1F1718]'
                }`
              }
            >
              <ShieldCheck className="h-4.5 w-4.5 text-[#B8325D]" />
              Trust & Safety
            </NavLink>

            <NavLink
              to="/pricing"
              className={({ isActive }) =>
                `flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#FFCED8] text-[#1F1718] font-bold border border-[#EFA8B8]'
                    : 'text-[#6E5A5C] hover:bg-[#FFDDDD]/55 hover:text-[#1F1718]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Crown className="h-4.5 w-4.5 text-[#B8325D]" />
                {hasActiveProSubscription(user) ? 'Pro Plan' : 'Upgrade (₹200)'}
              </span>
              {!hasActiveProSubscription(user) && (
                <span className="rounded-full bg-[#1F1718] px-2 py-0.5 text-[10px] font-bold text-[#FFF4DE]">
                  PRO
                </span>
              )}
            </NavLink>

            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#1F1718] text-[#FFCED8] font-semibold'
                      : 'text-[#B8325D] hover:bg-[#FFCED8]/40'
                  }`
                }
              >
                <Shield className="h-4.5 w-4.5" />
                Admin Console
              </NavLink>
            )}
          </nav>

          {/* Current User Card */}
          {user && (
            <div className="mt-auto rounded-2xl border border-[#EBD0C8] bg-[#FFF4DE] p-3.5">
              <div className="flex items-center gap-3">
                <img
                  src={user.profileImage}
                  alt={user.name}
                  className="h-10 w-10 rounded-full object-cover border border-[#EBD0C8]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#1F1718]">{user.name}</p>
                  <div className="mt-0.5">
                    <VerificationBadge status={user.verificationStatus} compact />
                    <span className="ml-1.5 text-[11px] text-[#6E5A5C] capitalize">
                      {user.verificationStatus}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] py-2 text-xs font-medium text-[#6E5A5C] hover:text-[#1F1718] hover:bg-[#FFDDDD]/60 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </aside>

        {/* Mobile Top Bar */}
        <div className="flex flex-1 flex-col min-w-0">
          <header className="sticky top-0 z-30 flex md:hidden items-center justify-between border-b border-[#EBD0C8] bg-[#FFF4DE]/90 px-4 py-3 backdrop-blur-xl">
            <BrandLogo to="/dashboard" size="sm" />
            <div className="flex items-center gap-2">
              <NavLink
                to="/pricing"
                className="rounded-xl border border-[#EFA8B8] bg-[#FFCED8] px-2.5 py-1.5 text-[11px] font-bold text-[#1F1718]"
              >
                {hasActiveProSubscription(user) ? 'PRO' : '₹200 Pro'}
              </NavLink>
              <NavLink
                to="/safety"
                className="rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] p-2 text-[#6E5A5C] hover:text-[#B8325D]"
                aria-label="Trust and Safety"
              >
                <ShieldCheck className="h-4.5 w-4.5" />
              </NavLink>
              {user?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  className="rounded-xl border border-[#EFA8B8] bg-[#FFCED8] px-2.5 py-1.5 text-xs font-semibold text-[#1F1718]"
                >
                  Admin
                </NavLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                className="rounded-xl border border-[#EBD0C8] bg-[#FFFBF2] p-2 text-[#6E5A5C] hover:text-[#1F1718]"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          </header>

          <main className="flex-1 pb-24 md:pb-10 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 flex md:hidden items-center justify-around border-t border-[#EBD0C8] bg-[#FFFBF2]/95 px-2 py-2 backdrop-blur-xl"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[11px] font-medium transition ${
                  isActive ? 'text-[#1F1718] font-bold' : 'text-[#6E5A5C]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div
                    className={`rounded-xl p-1.5 transition ${
                      isActive ? 'bg-[#FFCED8]' : ''
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="absolute top-1 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B8325D] px-1 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
