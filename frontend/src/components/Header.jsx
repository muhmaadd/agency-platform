import { Bell, Search } from 'lucide-react';
import { useState } from 'react';
import useAuthStore from '../store/authStore';

const Header = () => {
  const { user } = useAuthStore();
  const [showNotifications, setShowNotifications] = useState(false);

  // TODO: Fetch real notifications
  const notifications = [
    { id: 1, title: 'تم تكليفك بمهمة جديدة', time: 'منذ 5 دقائق', unread: true },
    { id: 2, title: 'تم إكمال المشروع X', time: 'منذ ساعة', unread: true },
    { id: 3, title: 'تمت إضافة تعليق على مهمتك', time: 'منذ ساعتين', unread: false },
  ];

  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Search */}
        <div className="flex items-center gap-4 flex-1">
          <div className="relative w-96">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="بحث..."
              className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            />
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-4">
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Bell className="w-6 h-6 text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute top-1 left-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute left-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="font-semibold">الإشعارات</h3>
                  <button className="text-sm text-primary-600 hover:underline">
                    تحديد الكل كمقروء
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`px-4 py-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                        notification.unread ? 'bg-blue-50' : ''
                      }`}
                    >
                      <p className="font-medium text-sm">{notification.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User info */}
          <div className="flex items-center gap-3 pr-4 border-r border-gray-200">
            <div className="text-left">
              <p className="font-medium text-sm">{user?.name}</p>
              <p className="text-xs text-gray-500">
                {user?.role === 'admin' && 'مدير النظام'}
                {user?.role === 'employee' && 'فريق العمل'}
                {user?.role === 'client' && 'عميل'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center">
              <span className="font-bold text-white">
                {user?.name?.charAt(0) || 'U'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
