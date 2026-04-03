import { useState, useEffect } from 'react';
import {
  FolderKanban,
  CheckSquare,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  Activity,
} from 'lucide-react';
import api from '../utils/api';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, activityRes] = await Promise.all([
          api.get('/dashboard/stats'),
          api.get('/dashboard/activity'),
        ]);
        setStats(statsRes.data.data);
        setActivity(activityRes.data.data.slice(0, 10));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'المشاريع النشطة',
      value: stats?.projects?.active || 0,
      icon: FolderKanban,
      color: 'bg-blue-500',
      trend: '+12%',
    },
    {
      title: 'المهام قيد التنفيذ',
      value: stats?.tasks?.in_progress || 0,
      icon: CheckSquare,
      color: 'bg-green-500',
      trend: '+5%',
    },
    {
      title: 'عدد الفريق',
      value: stats?.employees || 0,
      icon: Users,
      color: 'bg-purple-500',
      trend: '',
    },
    {
      title: 'الإيرادات',
      value: `${stats?.revenue || 0} ر.س`,
      icon: DollarSign,
      color: 'bg-yellow-500',
      trend: '+18%',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">لوحة التحكم</h1>
          <p className="text-gray-500 mt-1">نظرة عامة على أداء الوكالة</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>{new Date().toLocaleDateString('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-800 mt-2">{stat.value}</p>
                {stat.trend && (
                  <div className="flex items-center gap-1 mt-2 text-green-600 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span>{stat.trend}</span>
                  </div>
                )}
              </div>
              <div className={`${stat.color} p-4 rounded-xl`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity Log */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800">سجل النشاطات</h2>
            <Activity className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {activity.map((item, index) => (
              <div key={index} className="flex items-start gap-4 pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  item.action === 'create' ? 'bg-green-500' :
                  item.action === 'update' ? 'bg-blue-500' :
                  'bg-gray-400'
                }`} />
                <div className="flex-1">
                  <p className="text-gray-800">
                    <span className="font-medium">{item.user_name || 'مستخدم'}</span>
                    {' '}قام بـ{' '}
                    <span className="font-medium">
                      {item.action === 'create' && 'إنشاء'}
                      {item.action === 'update' && 'تحديث'}
                      {item.action === 'delete' && 'حذف'}
                    </span>
                    {' '}
                    {item.entity_type === 'project' && 'مشروع'}
                    {item.entity_type === 'task' && 'مهمة'}
                    {item.entity_type === 'client' && 'عميل'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(item.created_at).toLocaleString('ar-SA')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-800 mb-4">إجراءات سريعة</h2>
          <div className="space-y-3">
            <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-right">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FolderKanban className="w-5 h-5 text-blue-600" />
              </div>
              <span className="font-medium">مشروع جديد</span>
            </button>
            <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-right">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckSquare className="w-5 h-5 text-green-600" />
              </div>
              <span className="font-medium">مهمة جديدة</span>
            </button>
            <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-right">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <span className="font-medium">إضافة عضو للفريق</span>
            </button>
            <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-right">
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <span className="font-medium">تسجيل وقت</span>
            </button>
          </div>
        </div>
      </div>

      {/* Project Status Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-bold text-gray-800 mb-4">حالة المشاريع</h2>
        <div className="grid grid-cols-5 gap-4">
          {Object.entries(stats?.projects || {}).map(([status, count]) => (
            <div key={status} className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-800">{count}</p>
              <p className="text-sm text-gray-500 mt-1">
                {status === 'planning' && 'قيد التخطيط'}
                {status === 'active' && 'نشطة'}
                {status === 'on_hold' && 'مؤجلة'}
                {status === 'completed' && 'مكتملة'}
                {status === 'cancelled' && 'ملغاة'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
