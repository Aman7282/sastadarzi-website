import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, ShoppingBag, PlusCircle, 
  Ruler, ImageIcon, User, LogOut, Menu, X 
} from 'lucide-react';
import { TokenService } from '../../services/tokenService';

export const UserLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    TokenService.clearTokens();
    navigate('/user/login');
  };

  const navItems = [
    { path: '/user/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/user/measurements', icon: Ruler, label: 'Measurements' },
    { path: '/user/orders/new', icon: PlusCircle, label: 'New Order' },
    { path: '/user/orders', icon: ShoppingBag, label: 'Orders' },
    { path: '/user/designs', icon: ImageIcon, label: 'Designs' },
    { path: '/user/profile', icon: User, label: 'Profile' },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white z-40 flex items-center justify-between px-4 border-b border-slate-200">
        <h1 className="text-xl font-black uppercase tracking-tighter italic text-black">
          Sasta <span className="text-yellow-600">Darzi</span>
        </h1>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-500 hover:text-black">
          <Menu size={24} />
        </button>
      </div>

      {/* Overlay for mobile */}
      {isSidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 bg-white z-50 border-r border-slate-200 transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}>
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic text-black">
              Sasta <span className="text-yellow-600">Darzi</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              Customer Portal
            </p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1 text-slate-400 hover:text-black">
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col h-[calc(100vh-88px)]">
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || 
                (item.path !== '/user/dashboard' && item.path !== '/user/orders/new' && location.pathname.startsWith(item.path));
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
                    isActive 
                      ? 'bg-yellow-50 text-yellow-700 shadow-sm border border-yellow-200' 
                      : 'text-slate-500 hover:bg-slate-50 hover:text-black'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-yellow-600' : 'text-slate-400'} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t border-slate-100">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-xl font-bold transition-all text-sm"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 w-full pt-16 md:pt-0 md:pl-64">
        {children}
      </main>
    </div>
  );
};
