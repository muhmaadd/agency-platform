import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Clock,
  BarChart3,
  LogOut,
  Building2,
} from 'lucide-react';
import useAuthStore from '../store/authStore';

const Sidebar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const menuItems = [
    { path: '/dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
    { path: '/projects', label: 'المشاريع', icon: FolderKanban },
    { path: '/tasks', label: 'المهام', icon: CheckSquare },
    { path: '/time', label: 'تتبع الوقت', icon: Clock },
  ];

  if (user?.role === 'admin') {
    menuItems.push(
      { path: '/clients', label: 'العملاء', icon: Users },
      { path: '/reports', label: 'التقارير', icon: BarChart3 }
    );
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-64 bg-dark-900 text-white flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-dark-800">
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-primary-500" />
          <div>
            <h1 className="font-bold text-lg">منصة الوكالة</h1>
            <p className="text-xs text-gray-400">نظام إدارة المشاريع</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-400 hover:bg-dark-800 hover:text-white'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-dark-800">
        <div className="flex items-center gap-3 mb-4 px-2">
          <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center">
            <span className="font-bold text-white">
              {user?.name?.charAt(0) || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{user?.name}</p>
            <p className="text-xs text-gray-400">
              {user?.role === 'admin' && 'مدير'}
              {user?.role === 'employee' && 'موظف'}
              {user?.role === 'client' && 'عميل'}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-dark-800 hover:bg-red-600 rounded-lg transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
