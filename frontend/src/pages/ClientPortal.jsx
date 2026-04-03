import { useState, useEffect } from 'react';
import { FolderKanban, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import api from '../utils/api';

const ClientPortal = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      // Get client's projects
      const projectsRes = await api.get('/projects');
      setProjects(projectsRes.data.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkflow = async (projectId) => {
    try {
      const response = await api.get(`/projects/${projectId}/workflow`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching workflow:', error);
      return [];
    }
  };

  const handleSelectProject = async (project) => {
    setSelectedProject(project);
    const workflow = await fetchWorkflow(project.id);
    setSelectedProject({ ...project, workflow });
  };

  const statusIcons = {
    pending: Clock,
    active: AlertCircle,
    completed: CheckCircle,
    skipped: CheckCircle,
  };

  const statusColors = {
    pending: 'bg-gray-100 text-gray-600',
    active: 'bg-blue-100 text-blue-600',
    completed: 'bg-green-100 text-green-600',
    skipped: 'bg-gray-100 text-gray-400',
  };

  const statusLabels = {
    pending: 'قيد الانتظار',
    active: 'جاري العمل',
    completed: 'مكتمل',
    skipped: 'تم التجاوز',
  };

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
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">بوابة العميل</h1>
        <p className="text-primary-100">تابع تقدم مشاريعك ومراحل العمل بسهولة</p>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <div
            key={project.id}
            onClick={() => handleSelectProject(project)}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 cursor-pointer hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <FolderKanban className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800">{project.name}</h3>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  project.status === 'active' ? 'bg-green-100 text-green-800' :
                  project.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {project.status === 'active' && 'نشط'}
                  {project.status === 'completed' && 'مكتمل'}
                  {project.status === 'planning' && 'قيد التخطيط'}
                  {project.status === 'on_hold' && 'مؤجل'}
                </span>
              </div>
            </div>

            {project.description && (
              <p className="text-gray-500 text-sm mb-4 line-clamp-2">{project.description}</p>
            )}

            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>بدأ: {project.start_date ? new Date(project.start_date).toLocaleDateString('ar-SA') : 'غير محدد'}</span>
              {project.deadline && (
                <span>ينتهي: {new Date(project.deadline).toLocaleDateString('ar-SA')}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {projects.length === 0 && (
        <div className="text-center py-12">
          <FolderKanban className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">لا توجد مشاريع حالياً</p>
        </div>
      )}

      {/* Project Workflow Detail */}
      {selectedProject?.workflow && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-800">{selectedProject.name}</h2>
                <p className="text-sm text-gray-500 mt-1">مراحل سير العمل</p>
              </div>
              <button
                onClick={() => setSelectedProject(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              {/* Workflow Timeline */}
              <div className="relative">
                {/* Progress Line */}
                <div className="absolute right-8 top-0 bottom-0 w-1 bg-gray-200">
                  <div
                    className="bg-primary-500 transition-all duration-500"
                    style={{
                      height: `${
                        (selectedProject.workflow.filter((s) => s.status === 'completed').length /
                          selectedProject.workflow.length) *
                        100
                      }%`,
                    }}
                  />
                </div>

                {/* Stages */}
                <div className="space-y-8">
                  {selectedProject.workflow
                    .sort((a, b) => a.order_index - b.order_index)
                    .map((stage, index) => {
                      const Icon = statusIcons[stage.status] || Clock;
                      return (
                        <div key={stage.stage_id} className="relative flex items-center gap-6">
                          {/* Stage Indicator */}
                          <div
                            className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center ${
                              stage.status === 'completed'
                                ? 'bg-green-500'
                                : stage.status === 'active'
                                ? 'bg-blue-500'
                                : 'bg-gray-200'
                            }`}
                          >
                            <Icon className="w-8 h-8 text-white" />
                          </div>

                          {/* Stage Info */}
                          <div className="flex-1 bg-gray-50 rounded-xl p-4">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="font-bold text-gray-800">{stage.stage_name}</h3>
                              <span className={`text-xs px-3 py-1 rounded-full ${statusColors[stage.status]}`}>
                                {statusLabels[stage.status]}
                              </span>
                            </div>
                            {stage.description && (
                              <p className="text-sm text-gray-500 mb-2">{stage.description}</p>
                            )}
                            {stage.notes && (
                              <div className="bg-white rounded-lg p-3 mt-2">
                                <p className="text-sm text-gray-700">{stage.notes}</p>
                              </div>
                            )}
                            {stage.started_at && (
                              <p className="text-xs text-gray-500 mt-2">
                                بدأ: {new Date(stage.started_at).toLocaleDateString('ar-SA')}
                              </p>
                            )}
                            {stage.completed_at && (
                              <p className="text-xs text-green-600 mt-2">
                                أكمل: {new Date(stage.completed_at).toLocaleDateString('ar-SA')}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Project Info */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h3 className="font-bold text-gray-800 mb-4">معلومات المشروع</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-500">حالة المشروع</p>
                    <p className="font-bold text-gray-800">
                      {selectedProject.status === 'active' && 'نشط'}
                      {selectedProject.status === 'completed' && 'مكتمل'}
                      {selectedProject.status === 'planning' && 'قيد التخطيط'}
                      {selectedProject.status === 'on_hold' && 'مؤجل'}
                    </p>
                  </div>
                  {selectedProject.budget && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-sm text-gray-500">الميزانية</p>
                      <p className="font-bold text-gray-800">{selectedProject.budget} ر.س</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientPortal;
