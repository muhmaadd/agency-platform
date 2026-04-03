import express from 'express';
import { protect } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get dashboard stats
router.get('/stats', protect, async (req, res, next) => {
  try {
    let stats = {};

    if (req.user.role === 'admin') {
      // Admin sees everything
      const projects = await query(
        `SELECT status, COUNT(*) as count
         FROM projects GROUP BY status`
      );
      const tasks = await query(
        `SELECT status, COUNT(*) as count
         FROM tasks GROUP BY status`
      );
      const clients = await query('SELECT COUNT(*) as count FROM clients');
      const employees = await query(
        "SELECT COUNT(*) as count FROM users WHERE role IN ('admin', 'employee') AND is_active = true"
      );
      const revenue = await query(
        "SELECT COALESCE(SUM(budget), 0) as total FROM projects WHERE status = 'completed'"
      );
      const pendingRevenue = await query(
        "SELECT COALESCE(SUM(budget), 0) as total FROM projects WHERE status IN ('active', 'planning')"
      );

      stats = {
        projects: projects.rows.reduce((acc, row) => ({ ...acc, [row.status]: row.count }), {}),
        tasks: tasks.rows.reduce((acc, row) => ({ ...acc, [row.status]: row.count }), {}),
        clients: parseInt(clients.rows[0].count),
        employees: parseInt(employees.rows[0].count),
        revenue: parseFloat(revenue.rows[0].total),
        pending_revenue: parseFloat(pendingRevenue.rows[0].total),
      };
    } else if (req.user.role === 'employee') {
      // Employee sees their tasks
      const myTasks = await query(
        `SELECT status, COUNT(*) as count FROM tasks WHERE assigned_to = $1 GROUP BY status`,
        [req.user.id]
      );
      const myProjects = await query(
        `SELECT COUNT(DISTINCT project_id) as count FROM project_members WHERE user_id = $1`,
        [req.user.id]
      );
      const timeThisWeek = await query(
        `SELECT COALESCE(SUM(duration_minutes), 0) as minutes
         FROM time_entries
         WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '7 days'`,
        [req.user.id]
      );

      stats = {
        my_tasks: myTasks.rows.reduce((acc, row) => ({ ...acc, [row.status]: row.count }), {}),
        my_projects: parseInt(myProjects.rows[0].count),
        time_this_week_hours: (parseInt(timeThisWeek.rows[0].minutes) || 0) / 60,
      };
    } else {
      // Client sees their projects
      const clientProjects = await query(
        `SELECT status, COUNT(*) as count
         FROM projects p
         JOIN clients c ON p.client_id = c.id
         WHERE c.email = $1
         GROUP BY status`,
        [req.user.email]
      );

      stats = {
        projects: clientProjects.rows.reduce((acc, row) => ({ ...acc, [row.status]: row.count }), {}),
      };
    }

    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
});

// Get recent activity
router.get('/activity', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT al.*, u.name as user_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT 50`,
      []
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get notifications
router.get('/notifications', protect, async (req, res, next) => {
  try {
    const { unread_only } = req.query;
    let whereClause = `user_id = $1`;
    const params = [req.user.id];

    if (unread_only === 'true') {
      whereClause += ` AND is_read = false`;
    }

    const result = await query(
      `SELECT * FROM notifications
       WHERE ${whereClause}
       ORDER BY created_at DESC
       LIMIT 50`,
      params
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Mark notification as read
router.patch('/notifications/:id/read', protect, async (req, res, next) => {
  try {
    await query(
      `UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    res.json({ success: true, message: 'تم标记 كـ مقروء' });
  } catch (error) {
    next(error);
  }
});

// Mark all notifications as read
router.patch('/notifications/read-all', protect, async (req, res, next) => {
  try {
    await query(
      `UPDATE notifications SET is_read = true WHERE user_id = $1`,
      [req.user.id]
    );
    res.json({ success: true, message: 'تم标记 الكل كـ مقروء' });
  } catch (error) {
    next(error);
  }
});

// Get tasks by status (for Kanban board)
router.get('/kanban/tasks', protect, async (req, res, next) => {
  try {
    const { project_id } = req.query;
    let whereClause = '';
    const params = [];

    if (project_id) {
      whereClause = 'WHERE t.project_id = $1';
      params.push(project_id);
    }

    const result = await query(
      `SELECT t.*, u.name as assigned_to_name, p.name as project_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       LEFT JOIN projects p ON t.project_id = p.id
       ${whereClause}
       ORDER BY
         CASE t.priority
           WHEN 'urgent' THEN 1
           WHEN 'high' THEN 2
           WHEN 'medium' THEN 3
           WHEN 'low' THEN 4
         END,
         t.due_date ASC NULLS LAST`,
      params
    );

    // Group by status
    const kanban = {
      todo: [],
      in_progress: [],
      review: [],
      done: [],
    };

    result.rows.forEach((task) => {
      if (kanban[task.status]) {
        kanban[task.status].push(task);
      }
    });

    res.json({ success: true, data: kanban });
  } catch (error) {
    next(error);
  }
});

// Time tracking report
router.get('/reports/time', protect, async (req, res, next) => {
  try {
    const { start_date, end_date, group_by } = req.query;
    const params = [];
    let dateFilter = '';

    if (start_date && end_date) {
      dateFilter = 'WHERE te.date >= $1 AND te.date <= $2';
      params.push(start_date, end_date);
    }

    let groupQuery;
    if (group_by === 'user') {
      groupQuery = `
        SELECT u.id, u.name,
               COALESCE(SUM(te.duration_minutes), 0) as total_minutes,
               COUNT(DISTINCT te.date) as days_worked,
               COUNT(DISTINCT te.task_id) as tasks_count
        FROM users u
        LEFT JOIN time_entries te ON u.id = te.user_id ${dateFilter}
        WHERE u.role IN ('admin', 'employee') AND u.is_active = true
        GROUP BY u.id, u.name
        ORDER BY total_minutes DESC`;
    } else if (group_by === 'project') {
      groupQuery = `
        SELECT p.id, p.name,
               COALESCE(SUM(te.duration_minutes), 0) as total_minutes,
               COUNT(DISTINCT te.user_id) as contributors_count
        FROM projects p
        LEFT JOIN time_entries te ON p.id = te.project_id ${dateFilter}
        GROUP BY p.id, p.name
        ORDER BY total_minutes DESC`;
    } else {
      // Daily summary
      groupQuery = `
        SELECT te.date,
               COALESCE(SUM(te.duration_minutes), 0) as total_minutes,
               COUNT(DISTINCT te.user_id) as active_users,
               COUNT(DISTINCT te.task_id) as tasks_touched
        FROM time_entries te ${dateFilter}
        GROUP BY te.date
        ORDER BY te.date DESC`;
    }

    const result = await query(groupQuery, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

export default router;
