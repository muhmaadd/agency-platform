import { useState, useEffect } from 'react';
import { BarChart3, Users, FolderKanban, TrendingUp, Download } from 'lucide-react';
import api from '../utils/api';

const Reports = () => {
  const [timeReport, setTimeReport] = useState([]);
  const [projectReport, setProjectReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });
  const [groupBy, setGroupBy] = useState('user');

  useEffect(() => {
    fetchReports();
  }, [groupBy, dateRange]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        start_date: dateRange.start_date,
        end_date: dateRange.end_date,
        group_by: groupBy,
      });

      const response = await api.get(`/dashboard/reports/time?${params}`);
      if (groupBy === 'user') {
        setTimeReport(response.data.data);
      } else {
        setProjectReport(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}س ${mins}د`;
  };

  const getMaxMinutes = () => {
    const data = groupBy === 'user' ? timeReport : projectReport;
    return Math.max(...data.map((d) => parseInt(d.total_minutes || 0)), 1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const data = groupBy === 'user' ? timeReport : projectReport;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">التقارير والتحليلات</h1>
          <p className="text-gray-500 mt-1">رؤى حول أداء الفريق والمشاريع</p>
        </div>
        <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2 rounded-lg transition-colors">
          <Download className="w-5 h-5" />
          <span>تصدير</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">من تاريخ</label>
            <input
              type="date"
              value={dateRange.start_date}
              onChange={(e) => setDateRange({ ...dateRange, start_date: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">إلى تاريخ</label>
            <input
              type="date"
              value={dateRange.end_date}
              onChange={(e) => setDateRange({ ...dateRange, end_date: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">تجميع حسب</label>
            <select
              value={groupBy}
              onChange={(e) => setGroupBy(e.target.value)}
              className="input"
            >
              <option value="user">المستخدمين</option>
              <option value="project">المشاريع</option>
            </select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">إجمالي الساعات</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {formatDuration(data.reduce((sum, d) => sum + parseInt(d.total_minutes || 0), 0))}
              </p>
            </div>
            <div className="bg-blue-100 p-4 rounded-xl">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">متوسط الساعات</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">
                {data.length > 0
                  ? formatDuration(
                      Math.floor(
                        data.reduce((sum, d) => sum + parseInt(d.total_minutes || 0), 0) / data.length
                      )
                    )
                  : '0'}
              </p>
            </div>
            <div className="bg-green-100 p-4 rounded-xl">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">{groupBy === 'user' ? 'عدد الموظفين' : 'عدد المشاريع'}</p>
              <p className="text-3xl font-bold text-gray-800 mt-2">{data.length}</p>
            </div>
            <div className="bg-purple-100 p-4 rounded-xl">
              {groupBy === 'user' ? (
                <Users className="w-6 h-6 text-purple-600" />
              ) : (
                <FolderKanban className="w-6 h-6 text-purple-600" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-bold text-gray-800 mb-6">
          {groupBy === 'user' ? 'ساعات العمل حسب الموظف' : 'ساعات العمل حسب المشروع'}
        </h3>
        <div className="space-y-4">
          {data.map((item) => {
            const percentage = (parseInt(item.total_minutes || 0) / getMaxMinutes()) * 100;
            return (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800">{item.name}</span>
                  <span className="text-gray-600">{formatDuration(item.total_minutes)}</span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary-500 to-primary-600 rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                {groupBy === 'user' && (
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{item.days_worked || 0} يوم عمل</span>
                    <span>{item.tasks_count || 0} مهمة</span>
                  </div>
                )}
                {groupBy === 'project' && (
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>{item.contributors_count || 0} مساهم</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {data.length === 0 && (
          <div className="text-center py-12">
            <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">لا توجد بيانات للفترة المحددة</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
