import { useState, useEffect } from 'react';
import { Plus, MoreVertical, Calendar, User, MessageSquare, Clock } from 'lucide-react';
import api from '../utils/api';

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    project_id: '',
    assigned_to: '',
    priority: 'medium',
    due_date: '',
    estimated_hours: '',
  });

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      setTasks(response.data.data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      fetchTasks();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', newTask);
      setShowModal(false);
      fetchTasks();
      setNewTask({
        title: '',
        description: '',
        project_id: '',
        assigned_to: '',
        priority: 'medium',
        due_date: '',
        estimated_hours: '',
      });
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const priorityColors = {
    urgent: 'bg-red-500',
    high: 'bg-orange-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500',
  };

  const priorityLabels = {
    urgent: 'عاجل',
    high: 'عالي',
    medium: 'متوسط',
    low: 'منخفض',
  };

  const statusColors = {
    todo: 'bg-gray-100 border-gray-300',
    in_progress: 'bg-blue-50 border-blue-300',
    review: 'bg-yellow-50 border-yellow-300',
    done: 'bg-green-50 border-green-300',
  };

  const statusLabels = {
    todo: 'للقيام',
    in_progress: 'قيد التنفيذ',
    review: 'مراجعة',
    done: 'مكتمل',
  };

  const columns = ['todo', 'in_progress', 'review', 'done'];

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
          <h1 className="text-2xl font-bold text-gray-800">المهام</h1>
          <p className="text-gray-500 mt-1">لوحة Kanban لإدارة المهام</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>مهمة جديدة</span>
        </button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {columns.map((columnId) => {
          const columnTasks = tasks.filter((t) => t.status === columnId);
          return (
            <div key={columnId} className={`${statusColors[columnId]} rounded-xl p-4 min-h-96`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800">{statusLabels[columnId]}</h3>
                <span className="bg-white px-2 py-1 rounded text-sm font-medium text-gray-600">
                  {columnTasks.length}
                </span>
              </div>

              <div className="space-y-3">
                {columnTasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => setSelectedTask(task)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className={`w-3 h-3 rounded-full ${priorityColors[task.priority]}`} />
                      <button className="text-gray-400 hover:text-gray-600">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>

                    <h4 className="font-semibold text-gray-800 mb-2">{task.title}</h4>

                    {task.project_name && (
                      <p className="text-xs text-gray-500 mb-3">{task.project_name}</p>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        {task.assigned_to_name && (
                          <div className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            <span>{task.assigned_to_name}</span>
                          </div>
                        )}
                      </div>
                      {task.due_date && (
                        <div className="flex items-center gap-1 text-xs text-gray-500">
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(task.due_date).toLocaleDateString('ar-SA')}</span>
                        </div>
                      )}
                    </div>

                    {/* Quick status change */}
                    <div className="mt-3 flex gap-1">
                      {columnId !== 'todo' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(task.id, columns[columns.indexOf(columnId) - 1]);
                          }}
                          className="flex-1 text-xs py-1 bg-gray-100 hover:bg-gray-200 rounded"
                        >
                          ← سابق
                        </button>
                      )}
                      {columnId !== 'done' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStatusChange(task.id, columns[columns.indexOf(columnId) + 1]);
                          }}
                          className="flex-1 text-xs py-1 bg-primary-50 hover:bg-primary-100 text-primary-600 rounded"
                        >
                          تالي →
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Task Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800">مهمة جديدة</h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">العنوان</label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
                <textarea
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="input"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">الأولوية</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="input"
                  >
                    <option value="low">منخفضة</option>
                    <option value="medium">متوسطة</option>
                    <option value="high">عالية</option>
                    <option value="urgent">عاجلة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الاستحقاق</label>
                  <input
                    type="date"
                    value={newTask.due_date}
                    onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">المدة التقديرية (ساعات)</label>
                  <input
                    type="number"
                    value={newTask.estimated_hours}
                    onChange={(e) => setNewTask({ ...newTask, estimated_hours: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="submit" className="flex-1 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-lg">
                  إنشاء المهمة
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-3 rounded-lg"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">تفاصيل المهمة</h2>
              <button onClick={() => setSelectedTask(null)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="flex items-start gap-3 mb-4">
                <span className={`w-4 h-4 rounded-full mt-1 ${priorityColors[selectedTask.priority]}`} />
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{selectedTask.title}</h3>
                  <p className="text-gray-500 mt-1">{selectedTask.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-500">الحالة</p>
                  <p className="font-medium">{statusLabels[selectedTask.status]}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-500">الأولوية</p>
                  <p className="font-medium">{priorityLabels[selectedTask.priority]}</p>
                </div>
                {selectedTask.due_date && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">تاريخ الاستحقاق</p>
                    <p className="font-medium">{new Date(selectedTask.due_date).toLocaleDateString('ar-SA')}</p>
                  </div>
                )}
                {selectedTask.assigned_to_name && (
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-sm text-gray-500">المسند إلى</p>
                    <p className="font-medium">{selectedTask.assigned_to_name}</p>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => {
                    handleStatusChange(selectedTask.id, 'done');
                    setSelectedTask({ ...selectedTask, status: 'done' });
                  }}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium py-2 rounded-lg"
                >
                  أكمل المهمة
                </button>
                <button
                  onClick={() => setSelectedTask(null)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 rounded-lg"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
