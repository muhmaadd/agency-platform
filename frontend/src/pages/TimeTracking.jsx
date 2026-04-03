import { useState, useEffect } from 'react';
import { Clock, Play, Square, Plus, Trash2, Calendar, User } from 'lucide-react';
import api from '../utils/api';

const TimeTracking = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [activeTask, setActiveTask] = useState(null);

  const [newEntry, setNewEntry] = useState({
    task_id: '',
    project_id: '',
    description: '',
    duration_minutes: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchEntries();
  }, []);

  useEffect(() => {
    let interval;
    if (timerRunning) {
      interval = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const fetchEntries = async () => {
    try {
      const response = await api.get('/time');
      setEntries(response.data.data);
    } catch (error) {
      console.error('Error fetching time entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTimer = async (taskId) => {
    if (timerRunning) {
      // Stop current timer
      setTimerRunning(false);
      if (activeTask) {
        // Save the time entry
        try {
          await api.post('/time', {
            task_id: activeTask,
            duration_minutes: Math.floor(elapsedTime / 60),
            description: 'تم تتبع الوقت تلقائياً',
            date: new Date().toISOString().split('T')[0],
          });
          fetchEntries();
        } catch (error) {
          console.error('Error saving time entry:', error);
        }
      }
      setActiveTask(null);
      setElapsedTime(0);
    } else {
      // Start new timer
      setTimerRunning(true);
      setActiveTask(taskId);
      setElapsedTime(0);
    }
  };

  const handleManualEntry = async (e) => {
    e.preventDefault();
    try {
      await api.post('/time', newEntry);
      fetchEntries();
      setNewEntry({
        task_id: '',
        project_id: '',
        description: '',
        duration_minutes: '',
        date: new Date().toISOString().split('T')[0],
      });
    } catch (error) {
      console.error('Error creating time entry:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
    try {
      await api.delete(`/time/${id}`);
      fetchEntries();
    } catch (error) {
      console.error('Error deleting entry:', error);
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}س ${mins}د`;
  };

  // Calculate totals
  const totalMinutes = entries.reduce((sum, e) => sum + parseInt(e.duration_minutes || 0), 0);
  const todayMinutes = entries
    .filter((e) => e.date === new Date().toISOString().split('T')[0])
    .reduce((sum, e) => sum + parseInt(e.duration_minutes || 0), 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">تتبع الوقت</h1>
          <p className="text-gray-500 mt-1">سجل وقت العمل على المهام</p>
        </div>
      </div>

      {/* Timer & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Timer */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800">المؤقت النشط</h3>
            <Clock className={`w-6 h-6 ${timerRunning ? 'text-green-500 animate-pulse' : 'text-gray-400'}`} />
          </div>
          <div className="text-center py-6">
            <p className="text-4xl font-mono font-bold text-gray-800">{formatTime(elapsedTime)}</p>
            {activeTask && (
              <p className="text-sm text-gray-500 mt-2">قيد التتبع...</p>
            )}
          </div>
          <button
            onClick={() => handleStartTimer(null)}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-colors ${
              timerRunning
                ? 'bg-red-500 hover:bg-red-600 text-white'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {timerRunning ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {timerRunning ? 'إيقاف' : 'بدء المؤقت'}
          </button>
        </div>

        {/* Today's Total */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800">اليوم</h3>
            <Calendar className="w-6 h-6 text-blue-500" />
          </div>
          <div className="text-center py-6">
            <p className="text-4xl font-bold text-gray-800">{formatDuration(todayMinutes)}</p>
            <p className="text-sm text-gray-500 mt-2">من الوقت المسجل</p>
          </div>
        </div>

        {/* Total */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800">الإجمالي</h3>
            <Clock className="w-6 h-6 text-purple-500" />
          </div>
          <div className="text-center py-6">
            <p className="text-4xl font-bold text-gray-800">{formatDuration(totalMinutes)}</p>
            <p className="text-sm text-gray-500 mt-2">من كل السجلات</p>
          </div>
        </div>
      </div>

      {/* Manual Entry Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="font-bold text-gray-800 mb-4">إدخال يدوي</h3>
        <form onSubmit={handleManualEntry} className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
            <input
              type="text"
              value={newEntry.description}
              onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
              className="input"
              placeholder="وصف النشاط"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">المدة (دقائق)</label>
            <input
              type="number"
              value={newEntry.duration_minutes}
              onChange={(e) => setNewEntry({ ...newEntry, duration_minutes: e.target.value })}
              className="input"
              placeholder="60"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">التاريخ</label>
            <input
              type="date"
              value={newEntry.date}
              onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
              className="input"
              required
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5 inline-block ml-1" />
              إضافة
            </button>
          </div>
        </form>
      </div>

      {/* Time Entries Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">التاريخ</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">الوصف</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">المهمة</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">المستخدم</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">المدة</th>
                <th className="text-right px-6 py-4 text-sm font-semibold text-gray-700">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(entry.date).toLocaleDateString('ar-SA')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-800">
                    {entry.description || '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {entry.task_title || '-'}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-600" />
                      </div>
                      <span className="text-sm text-gray-800">{entry.user_name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-gray-800">{formatDuration(entry.duration_minutes)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {entries.length === 0 && (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">لا توجد سجلات وقت بعد</p>
            <p className="text-sm text-gray-400 mt-2">ابدأ بتتبع وقتك باستخدام المؤقت أو الإدخال اليدوي</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TimeTracking;
