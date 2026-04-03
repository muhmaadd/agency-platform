import express from 'express';
import { protect } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get time entries
router.get('/', protect, async (req, res, next) => {
  try {
    const { user_id, project_id, task_id, start_date, end_date } = req.query;
    let whereClause = [];
    let params = [];
    let paramIndex = 1;

    // Employees can only see their own entries
    if (req.user.role === 'employee') {
      whereClause.push(`te.user_id = $${paramIndex}`);
      params.push(req.user.id);
      paramIndex++;
    }

    if (user_id && req.user.role === 'admin') {
      whereClause.push(`te.user_id = $${paramIndex}`);
      params.push(user_id);
      paramIndex++;
    }

    if (project_id) {
      whereClause.push(`te.project_id = $${paramIndex}`);
      params.push(project_id);
      paramIndex++;
    }

    if (task_id) {
      whereClause.push(`te.task_id = $${paramIndex}`);
      params.push(task_id);
      paramIndex++;
    }

    if (start_date) {
      whereClause.push(`te.date >= $${paramIndex}`);
      params.push(start_date);
      paramIndex++;
    }

    if (end_date) {
      whereClause.push(`te.date <= $${paramIndex}`);
      params.push(end_date);
      paramIndex++;
    }

    const where = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

    const result = await query(
      `SELECT te.*, u.name as user_name, t.title as task_title, p.name as project_name
       FROM time_entries te
       JOIN users u ON te.user_id = u.id
       LEFT JOIN tasks t ON te.task_id = t.id
       LEFT JOIN projects p ON te.project_id = p.id
       ${where}
       ORDER BY te.date DESC, te.created_at DESC`,
      params
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Log time entry
router.post('/', protect, async (req, res, next) => {
  try {
    const { task_id, project_id, description, duration_minutes, date } = req.body;

    if (!duration_minutes || duration_minutes <= 0) {
      return res.status(400).json({ message: 'المدة يجب أن تكون أكبر من صفر' });
    }

    const result = await query(
      `INSERT INTO time_entries (user_id, task_id, project_id, description, duration_minutes, date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, task_id, project_id, description, duration_minutes, date || new Date().toISOString().split('T')[0]]
    );

    // Update actual hours on task if task_id provided
    if (task_id) {
      await query(
        `UPDATE tasks SET actual_hours = (
           SELECT COALESCE(SUM(duration_minutes), 0) / 60.0
           FROM time_entries WHERE task_id = $1
         ) WHERE id = $1`,
        [task_id]
      );
    }

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Update time entry
router.put('/:id', protect, async (req, res, next) => {
  try {
    const { description, duration_minutes, date } = req.body;

    // Check ownership (admin or entry owner)
    const entry = await query('SELECT user_id, task_id FROM time_entries WHERE id = $1', [req.params.id]);
    if (entry.rows.length === 0) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }
    if (entry.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }

    const result = await query(
      `UPDATE time_entries SET
        description = COALESCE($1, description),
        duration_minutes = COALESCE($2, duration_minutes),
        date = COALESCE($3, date)
       WHERE id = $4
       RETURNING *`,
      [description, duration_minutes, date, req.params.id]
    );

    // Update task actual hours
    if (entry.rows[0].task_id) {
      await query(
        `UPDATE tasks SET actual_hours = (
           SELECT COALESCE(SUM(duration_minutes), 0) / 60.0
           FROM time_entries WHERE task_id = $1
         ) WHERE id = $1`,
        [entry.rows[0].task_id]
      );
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Delete time entry
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const entry = await query('SELECT user_id, task_id FROM time_entries WHERE id = $1', [req.params.id]);
    if (entry.rows.length === 0) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }
    if (entry.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }

    await query('DELETE FROM time_entries WHERE id = $1', [req.params.id]);

    // Update task actual hours
    if (entry.rows[0].task_id) {
      await query(
        `UPDATE tasks SET actual_hours = (
           SELECT COALESCE(SUM(duration_minutes), 0) / 60.0
           FROM time_entries WHERE task_id = $1
         ) WHERE id = $1`,
        [entry.rows[0].task_id]
      );
    }

    res.json({ success: true, message: 'تم حذف السجل بنجاح' });
  } catch (error) {
    next(error);
  }
});

// Get user time summary
router.get('/summary/user', protect, async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;
    const params = [];
    let dateFilter = '';

    if (start_date && end_date) {
      dateFilter = 'WHERE date >= $1 AND date <= $2';
      params.push(start_date, end_date);
    }

    const result = await query(
      `SELECT
        SUM(duration_minutes) as total_minutes,
        COUNT(DISTINCT date) as days_worked,
        COUNT(*) as entries_count
       FROM time_entries
       WHERE user_id = $${params.length + 1}
       ${dateFilter}`,
      [...params, req.user.id]
    );

    res.json({
      success: true,
      data: {
        total_minutes: parseInt(result.rows[0].total_minutes) || 0,
        total_hours: (parseInt(result.rows[0].total_minutes) || 0) / 60,
        days_worked: parseInt(result.rows[0].days_worked) || 0,
        entries_count: parseInt(result.rows[0].entries_count) || 0,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
