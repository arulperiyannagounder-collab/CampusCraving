import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Compass,
  Home,
  Leaf,
  LogOut,
  Package,
  Repeat,
  ShoppingCart,
  User,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const STUDENT_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/menu', label: 'Food Menu', icon: Utensils },
  { to: '/group-order', label: 'Group Order', icon: Users, highlight: true },
  { to: '/subscriptions', label: 'Breakfast Plan', icon: CalendarCheck },
  { to: '/cart', label: 'Cart', icon: ShoppingCart },
  { to: '/orders', label: 'My Orders', icon: ClipboardList },
  { to: '/profile', label: 'Profile', icon: User },
];

const CAMPUS_EXCLUSIVE_ITEMS = [
  { to: '/parent-wallet', label: 'ParentWallet', icon: Wallet },
  { to: '/mess-rescue', label: 'MessRescue', icon: Leaf },
  { to: '/mess-pass', label: 'MessPass Flex', icon: Repeat },
  { to: '/freshers-guide', label: 'FreshersGuide', icon: Compass },
];

const DELIVERY_NAV_ITEMS = [
  { to: '/delivery', label: 'Delivery Queue', icon: Package, tab: 'queue' },
  { to: '/delivery?tab=completed', label: 'Completed Orders', icon: CheckCircle2, tab: 'completed' },
  { to: '/delivery?tab=profile', label: 'Partner Profile', icon: User, tab: 'profile' },
];

export function Sidebar() {
  const { userRole, individualCartCount, groupCartCount, logout } = useApp();
  const totalCart = individualCartCount + groupCartCount;
  const location = useLocation();
  const navigate = useNavigate();

  if (userRole === 'delivery') {
    const currentTab = new URLSearchParams(location.search).get('tab') || 'queue';
    return (
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-20 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-[#161618]">
          <nav className="space-y-1">
            {DELIVERY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === '/delivery' && currentTab === item.tab;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-swiggy-orange text-white shadow-sm'
                      : 'text-gray-700 hover:bg-swiggy-orangeLight hover:text-swiggy-orange dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-swiggy-orange'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4.5 w-4.5" />
              <span>Logout</span>
            </button>
          </nav>
        </div>
      </aside>
    );
  }

  return (
    <aside className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-20 rounded-2xl border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-[#161618]">
        <nav className="space-y-1">
          {STUDENT_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-swiggy-orange text-white shadow-sm'
                      : 'text-gray-700 hover:bg-swiggy-orangeLight hover:text-swiggy-orange dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-swiggy-orange'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center gap-3">
                      <Icon className="h-4.5 w-4.5" />
                      <span>{item.label}</span>
                    </div>
                    {item.to === '/cart' && totalCart > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? 'bg-white text-swiggy-orange'
                            : 'bg-swiggy-orangeLight text-swiggy-orange'
                        }`}
                      >
                        {totalCart}
                      </span>
                    )}
                    {item.highlight && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-orange-100 text-swiggy-orange dark:bg-swiggy-orange/15'
                        }`}
                      >
                        Squad
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          <div className="pt-3 pb-1 px-3.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Campus Exclusives
            </p>
          </div>

          {CAMPUS_EXCLUSIVE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-swiggy-orange text-white shadow-sm'
                      : 'text-gray-700 hover:bg-swiggy-orangeLight hover:text-swiggy-orange dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-swiggy-orange'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
