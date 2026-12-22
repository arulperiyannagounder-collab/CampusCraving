import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Bike, Flame, Leaf, MapPin, Moon, Sun, User, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useDualStreaks } from '../hooks/useDualStreaks';

interface NavbarProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onOpenSplitApproval?: () => void;
}

export function Navbar({
  searchQuery: _searchQuery = '',
  onSearchChange: _onSearchChange,
  onOpenSplitApproval,
}: NavbarProps) {
  const {
    currentUser,
    userRole,
    deliveryPartner,
    notifications,
    unreadCount,
    pendingSplitForCurrentUser,
    pendingMemberInviteForCurrentUser,
    markNotificationRead,
    markAllNotificationsRead,
    acceptGroupInviteNotification,
  } = useApp();
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showStreaks, setShowStreaks] = useState(false);
  const streakRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { zeroWaste, orderStreak } = useDualStreaks();

  const activeStreakBadge = Math.max(zeroWaste.currentStreak, orderStreak.currentStreak);

  useEffect(() => {
    if (!showStreaks) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (streakRef.current && !streakRef.current.contains(e.target as Node)) {
        setShowStreaks(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowStreaks(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showStreaks]);
  const totalUnread =
    unreadCount +
    (pendingSplitForCurrentUser ? 1 : 0) +
    (pendingMemberInviteForCurrentUser ? 1 : 0);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm transition-colors dark:border-gray-800 dark:bg-[#161618]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 md:px-10 whitespace-nowrap">
        {/* Left: Swiggy Orange Logo + Campus Location */}
        <div className="flex items-center gap-5 min-w-0">
          <Link
            to={userRole === 'delivery' ? '/delivery' : '/'}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orange text-white">
              {userRole === 'delivery' ? <Bike className="h-5 w-5" /> : <UtensilsCrossed className="h-5 w-5" />}
            </div>
            <span className="text-lg font-extrabold tracking-tight text-gray-900 dark:text-gray-100 whitespace-nowrap">
              Swiggy <span className="text-swiggy-orange">{userRole === 'delivery' ? 'Partner' : 'Campus'}</span>
            </span>
          </Link>

          <div className="hidden items-center gap-1.5 text-sm text-gray-600 dark:text-gray-400 md:flex whitespace-nowrap">
            <MapPin className="h-4 w-4 text-swiggy-orange shrink-0" />
            <span className="max-w-[200px] truncate font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
              {userRole === 'delivery'
                ? deliveryPartner?.college || 'Campus'
                : currentUser?.college || 'Campus'}
            </span>
            {(userRole === 'delivery'
              ? deliveryPartner?.zone
              : currentUser?.hostelBlock || currentUser?.roomNumber) && (
              <>
                <span className="text-gray-400 dark:text-gray-600">•</span>
                <span className="text-gray-500 dark:text-gray-400 whitespace-nowrap">
                  {userRole === 'delivery'
                    ? deliveryPartner?.zone
                    : [currentUser?.hostelBlock, currentUser?.roomNumber]
                        .filter(Boolean)
                        .join(' • ')}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right: Minimal Icon Buttons (Notifications, Streak, Theme Toggle, Profile) */}
        <nav className="flex items-center gap-2 sm:gap-3 shrink-0 whitespace-nowrap">
          {/* 1. Notification Icon */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifs((prev) => !prev);
                setShowStreaks(false);
              }}
              aria-label="Notifications"
              title="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-swiggy-orange hover:text-swiggy-orange transition dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:border-swiggy-orange"
            >
              <Bell className="h-4.5 w-4.5" />
              {totalUnread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-swiggy-orange px-1 text-[10px] font-bold text-white">
                  {totalUnread}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 whitespace-normal rounded-2xl border border-gray-200 bg-white p-4 shadow-xl z-50 dark:border-gray-800 dark:bg-[#1a1a1d]">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
                  <span className="text-sm font-bold text-gray-900 dark:text-gray-100">Notifications</span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-semibold text-swiggy-orange hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                  {pendingMemberInviteForCurrentUser && (
                    <div className="rounded-xl border border-orange-200 bg-swiggy-orangeLight/70 p-2.5 text-xs dark:border-swiggy-orange/40 dark:bg-swiggy-orange/15">
                      <div className="font-bold text-gray-900 dark:text-gray-100">
                        Group Order Confirmation
                      </div>
                      <p className="mt-0.5 text-gray-700 dark:text-gray-300">
                        {pendingMemberInviteForCurrentUser.coordinatorName} (
                        {pendingMemberInviteForCurrentUser.coordinatorStudentId}) added you to a
                        Group Order! Confirm your dishes &amp; share?
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifs(false);
                          onOpenSplitApproval?.();
                        }}
                        className="mt-2 w-full rounded-lg bg-swiggy-orange py-1.5 text-[11px] font-bold text-white hover:bg-swiggy-orangeHover"
                      >
                        Confirm My Order
                      </button>
                    </div>
                  )}
                  {pendingSplitForCurrentUser && (
                    <div className="rounded-xl border border-orange-200 bg-swiggy-orangeLight/70 p-2.5 text-xs dark:border-swiggy-orange/40 dark:bg-swiggy-orange/15">
                      <div className="font-bold text-gray-900 dark:text-gray-100">
                        Group Order Split Request
                      </div>
                      <p className="mt-0.5 text-gray-700 dark:text-gray-300">
                        {pendingSplitForCurrentUser.coordinatorName} (
                        {pendingSplitForCurrentUser.coordinatorStudentId}) added you to a Group Order!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setShowNotifs(false);
                          onOpenSplitApproval?.();
                        }}
                        className="mt-2 w-full rounded-lg bg-swiggy-orange py-1.5 text-[11px] font-bold text-white hover:bg-swiggy-orangeHover"
                      >
                        Review &amp; Respond
                      </button>
                    </div>
                  )}
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (!n.read) markNotificationRead(n.id);
                      }}
                      className={`cursor-pointer rounded-xl p-2.5 text-xs transition ${
                        n.read
                          ? 'bg-gray-50 dark:bg-white/5'
                          : 'bg-swiggy-orangeLight/60 dark:bg-swiggy-orange/15'
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-gray-900 dark:text-gray-100">
                        <span>{n.title}</span>
                        <span className="text-[10px] font-normal text-gray-500 dark:text-gray-400">{n.time}</span>
                      </div>
                      <p className="mt-1 text-gray-600 dark:text-gray-400">{n.message}</p>
                      {n.type === 'group_invite' && (
                        <div
                          className="mt-2 flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {n.metadata?.status === 'confirmed' ? (
                            <span className="inline-flex flex-1 items-center justify-center rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 dark:bg-green-900/30 dark:text-green-300">
                              Accepted • Confirmed
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await acceptGroupInviteNotification(n);
                                setShowNotifs(false);
                                navigate('/group-order');
                              }}
                              className="flex-1 rounded-lg bg-swiggy-orange px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-swiggy-orangeHover"
                            >
                              Accept
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!n.read) markNotificationRead(n.id);
                              setShowNotifs(false);
                              navigate('/group-order');
                            }}
                            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200 dark:hover:bg-white/10"
                          >
                            View Group Order
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Dual Streak Pill + Popover (Student) */}
          {userRole !== 'delivery' && (
            <div ref={streakRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowStreaks((prev) => !prev);
                  setShowNotifs(false);
                }}
                aria-label="Campus Streaks"
                title="Campus Streaks"
                aria-expanded={showStreaks}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-extrabold transition ${
                  showStreaks
                    ? 'border-[#FC8019] bg-orange-50 text-[#FC8019] dark:bg-orange-500/15'
                    : 'border-gray-200 bg-white text-gray-800 hover:border-[#FC8019] hover:text-[#FC8019] dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-100 dark:hover:border-[#FC8019]'
                }`}
              >
                <Flame className="h-4 w-4 text-[#FC8019]" />
                <span>{activeStreakBadge}</span>
              </button>

              {showStreaks && (
                <div className="absolute right-0 mt-2 w-80 sm:w-[340px] max-w-[calc(100vw-2rem)] whitespace-normal rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-xl z-50 dark:border-gray-800 dark:bg-[#1a1a1d]">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2.5 dark:border-gray-800">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Campus Streaks
                    </span>
                    <span className="text-[11px] font-semibold text-gray-400">
                      Daily Activity
                    </span>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {/* Zero-Waste Streak */}
                    <div className="rounded-xl border border-emerald-200/80 bg-[#ECFDF5]/70 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#059669] dark:text-emerald-400">
                          <Leaf className="h-3.5 w-3.5 shrink-0" />
                          <span>Zero-Waste Streak</span>
                        </div>
                        <p className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                          {zeroWaste.currentStreak}{' '}
                          <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                            {zeroWaste.currentStreak === 1 ? 'day' : 'days'}
                          </span>
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        Max {zeroWaste.maxStreak} • {zeroWaste.totalCount} meals swapped
                      </p>
                      <div className="mt-2 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 dark:bg-emerald-950/50">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#059669] dark:text-emerald-300">
                            5-day streak unlocks ₹25 Bonus Swiggy Money
                          </span>
                          <span className="shrink-0 font-extrabold text-[#059669] dark:text-emerald-400">
                            {Math.min(zeroWaste.currentStreak, 5)} / 5 days
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200/70 dark:bg-emerald-900/60">
                          <div
                            className="h-full rounded-full bg-[#059669] transition-all duration-300"
                            style={{
                              width: `${Math.round((Math.min(zeroWaste.currentStreak, 5) / 5) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Daily Campus Streak */}
                    <div className="rounded-xl border border-orange-200/80 bg-[#FFF7ED]/70 p-3 dark:border-orange-900/40 dark:bg-orange-500/10">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#FC8019]">
                          <Flame className="h-3.5 w-3.5 shrink-0" />
                          <span>Daily Campus Streak</span>
                        </div>
                        <p className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                          {orderStreak.currentStreak}{' '}
                          <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                            {orderStreak.currentStreak === 1 ? 'day' : 'days'}
                          </span>
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-gray-500 dark:text-gray-400">
                        Order any daily meal or snack (even ₹25 chai) to keep your streak alive.
                      </p>
                      <div className="mt-2 rounded-lg bg-[#FFF7ED] px-2.5 py-1.5 dark:bg-orange-500/15">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-[#C25A0A] dark:text-orange-300">
                            5-day streak unlocks 1× Free Delivery
                          </span>
                          <span className="shrink-0 font-extrabold text-[#FC8019]">
                            {Math.min(orderStreak.currentStreak, 5)} / 5 days
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-orange-200/70 dark:bg-orange-950/60">
                          <div
                            className="h-full rounded-full bg-[#FC8019] transition-all duration-300"
                            style={{
                              width: `${Math.round((Math.min(orderStreak.currentStreak, 5) / 5) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-gray-100 pt-2.5 text-right dark:border-gray-800">
                    <Link
                      to="/mess-pass"
                      onClick={() => setShowStreaks(false)}
                      className="text-xs font-bold text-[#FC8019] hover:underline"
                    >
                      View Full Calendar →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. Theme Toggle Icon */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 hover:border-swiggy-orange hover:text-swiggy-orange transition dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:border-swiggy-orange"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          {/* 3. User Profile Icon */}
          <NavLink
            to={userRole === 'delivery' ? '/delivery?tab=profile' : '/profile'}
            aria-label="Profile"
            title={currentUser?.name || deliveryPartner?.name || 'Profile'}
            className={({ isActive }) =>
              `flex h-9 w-9 items-center justify-center rounded-full border transition ${
                isActive
                  ? 'border-swiggy-orange bg-swiggy-orange text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-swiggy-orange hover:text-swiggy-orange dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:border-swiggy-orange'
              }`
            }
          >
            <User className="h-4.5 w-4.5" />
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
