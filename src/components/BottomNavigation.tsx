import { NavLink, useLocation } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, ClipboardList, Home, Package, User, Users, Utensils } from 'lucide-react';
import { useApp } from '../context/AppContext';

const MOBILE_STUDENT_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/menu', label: 'Menu', icon: Utensils },
  { to: '/group-order', label: 'Group', icon: Users },
  { to: '/subscriptions', label: 'Plans', icon: CalendarCheck },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/profile', label: 'Profile', icon: User },
];

const MOBILE_DELIVERY_ITEMS = [
  { to: '/delivery', label: 'Queue', icon: Package, tab: 'queue' },
  { to: '/delivery?tab=completed', label: 'Completed', icon: CheckCircle2, tab: 'completed' },
  { to: '/delivery?tab=profile', label: 'Profile', icon: User, tab: 'profile' },
];

export function BottomNavigation() {
  const { userRole } = useApp();
  const location = useLocation();

  if (userRole === 'delivery') {
    const currentTab = new URLSearchParams(location.search).get('tab') || 'queue';
    return (
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-md dark:border-gray-800 dark:bg-[#1a1a1d]/95 lg:hidden">
        <div className="grid grid-cols-3 py-1.5">
          {MOBILE_DELIVERY_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === '/delivery' && currentTab === item.tab;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition ${
                  isActive ? 'text-swiggy-orange' : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur-md dark:border-gray-800 dark:bg-[#1a1a1d]/95 lg:hidden">
      <div className="grid grid-cols-6 py-1.5">
        {MOBILE_STUDENT_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold transition ${
                  isActive ? 'text-swiggy-orange' : 'text-gray-500 dark:text-gray-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
