import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Users, ShoppingBag, PlusCircle, 
  UserSquare2, Package, Wallet, LogOut, Menu, X, Shield
} from 'lucide-react';
import { AuthService } from '../../services/auth';
import { TokenService } from '../../services/tokenService';

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await AuthService.logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/customers', icon: Users, label: 'Customers' },
    { path: '/customers/new', icon: PlusCircle, label: 'New Measurement' },
    { path: '/orders', icon: ShoppingBag, label: 'Orders' },
    { path: '/orders/new', icon: PlusCircle, label: 'New Order' },
    { path: '/users-list', icon: UserSquare2, label: 'Users' },
    { path: '/staff', icon: Users, label: 'Staff' },
    { path: '/inventory', icon: Package, label: 'Inventory' },
    { path: '/finance', icon: Wallet, label: 'Finance' },
  ];

  const user = TokenService.getUserFromToken();
  if (user && user.role === 'super_admin') {
    navItems.push({ path: '/admin/management', icon: Shield, label: 'Admin Management' });
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-black text-white z-40 flex items-center justify-between px-4 border-b border-white/10">
        <h1 className="text-xl font-black uppercase tracking-tighter italic">
          Sasta <span className="text-yellow-500">Darzi</span>
        </h1>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-slate-300 hover:text-white">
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
        fixed top-0 left-0 h-full w-64 bg-black text-white z-50 border-r border-slate-800 transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
      `}>
        <div className="p-6 border-b border-white/10 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tighter italic">
              Sasta <span className="text-yellow-500">Darzi</span>
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
              Admin Panel
            </p>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1 text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>
        
        <div className="flex flex-col h-[calc(100vh-88px)]">
          <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || 
                (item.path !== '/dashboard' && item.path !== '/orders/new' && location.pathname.startsWith(item.path));
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm ${
                    isActive 
                      ? 'bg-yellow-600 text-black shadow-lg shadow-yellow-600/20' 
                      : 'text-slate-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-black' : 'text-slate-400'} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="p-4 border-t border-white/10">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-xl font-bold transition-all text-sm"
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
