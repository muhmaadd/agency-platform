import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get all tasks
router.get('/', protect, async (req, res, next) => {
  try {
    const { project_id, status, assigned_to } = req.query;
    let whereClause = [];
    let params = [];
    let paramIndex = 1;

    // Filter by project
    if (project_id) {
      whereClause.push(`t.project_id = $${paramIndex}`);
      params.push(project_id);
      paramIndex++;
    }

    // Filter by status
    if (status) {
      whereClause.push(`t.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    // Filter by assigned user (for employees)
    if (req.user.role === 'employee') {
      whereClause.push(`t.assigned_to = $${paramIndex}`);
      params.push(req.user.id);
      paramIndex++;
    }

    const where = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

    const result = await query(
      `SELECT t.*, p.name as project_name, u.name as assigned_to_name,
              creator.name as created_by_name
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u ON t.assigned_to = u.id
       LEFT JOIN users creator ON t.created_by = creator.id
       ${where}
       ORDER BY
         CASE t.priority
           WHEN 'urgent' THEN 1
           WHEN 'high' THEN 2
           WHEN 'medium' THEN 3
           WHEN 'low' THEN 4
         END,
         t.due_date ASC NULLS LAST,
         t.created_at DESC`,
      params
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get task by ID
router.get('/:id', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT t.*, p.name as project_name, u.name as assigned_to_name,
              creator.name as created_by_name
       FROM tasks t
       LEFT JOIN projects p ON t.project_id = p.id
       LEFT JOIN users u ON t.assigned_to = u.id
       LEFT JOIN users creator ON t.created_by = creator.id
       WHERE t.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'المهمة غير موجودة' });
    }

    // Get comments
    const comments = await query(
      `SELECT c.*, u.name as user_name, u.avatar_url
       FROM task_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.task_id = $1
       ORDER BY c.created_at ASC`,
      [req.params.id]
    );

    // Get time entries
    const timeEntries = await query(
      `SELECT te.*, u.name as user_name
       FROM time_entries te
       JOIN users u ON te.user_id = u.id
       WHERE te.task_id = $1
       ORDER BY te.date DESC`,
      [req.params.id]
    );

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        comments: comments.rows,
        time_entries: timeEntries.rows,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Create task
router.post('/', protect, async (req, res, next) => {
  try {
    const {
      title,
      description,
      project_id,
      assigned_to,
      status,
      priority,
      due_date,
      estimated_hours,
    } = req.body;

    const result = await query(
      `INSERT INTO tasks (title, description, project_id, assigned_to, created_by, status, priority, due_date, estimated_hours)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        title,
        description,
        project_id,
        assigned_to,
        req.user.id,
        status || 'todo',
        priority || 'medium',
        due_date,
        estimated_hours,
      ]
    );

    // Create notification for assigned user
    if (assigned_to) {
      await query(
        `INSERT INTO notifications (user_id, title, message, type, link)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          assigned_to,
          'تم تكليفك بمهمة جديدة',
          `المهمة: ${title}`,
          'task_assigned',
          `/tasks/${result.rows[0].id}`,
        ]
      );
    }

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Update task
router.put('/:id', protect, async (req, res, next) => {
  try {
    const {
      title,
      description,
      assigned_to,
      status,
      priority,
      due_date,
      estimated_hours,
      actual_hours,
    } = req.body;

    const oldTask = await query('SELECT status FROM tasks WHERE id = $1', [req.params.id]);

    const result = await query(
      `UPDATE tasks SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        assigned_to = COALESCE($3, assigned_to),
        status = COALESCE($4, status),
        priority = COALESCE($5, priority),
        due_date = COALESCE($6, due_date),
        estimated_hours = COALESCE($7, estimated_hours),
        actual_hours = COALESCE($8, actual_hours),
        completed_at = CASE WHEN $4 = 'done' THEN CURRENT_TIMESTAMP ELSE completed_at END,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [
        title,
        description,
        assigned_to,
        status,
        priority,
        due_date,
        estimated_hours,
        actual_hours,
        req.params.id,
      ]
    );

    // Notify if status changed to done
    if (oldTask.rows[0]?.status !== 'done' && status === 'done') {
      const project = await query('SELECT created_by FROM projects WHERE id = (SELECT project_id FROM tasks WHERE id = $1)', [req.params.id]);
      if (project.rows[0]?.created_by) {
        await query(
          `INSERT INTO notifications (user_id, title, message, type)
           VALUES ($1, $2, $3, $4)`,
          [project.rows[0].created_by, 'اكتملت مهمة', `تم إكمال المهمة`, 'success']
        );
      }
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Delete task
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'تم حذف المهمة بنجاح' });
  } catch (error) {
    next(error);
  }
});

// Add comment to task
router.post('/:id/comments', protect, async (req, res, next) => {
  try {
    const { content } = req.body;
    const result = await query(
      `INSERT INTO task_comments (task_id, user_id, content)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [req.params.id, req.user.id, content]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Move task to new status
router.patch('/:id/status', protect, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['todo', 'in_progress', 'review', 'done'].includes(status)) {
      return res.status(400).json({ message: 'حالة غير صالحة' });
    }

    const result = await query(
      `UPDATE tasks SET
        status = $1,
        completed_at = CASE WHEN $1 = 'done' THEN CURRENT_TIMESTAMP ELSE NULL END,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, req.params.id]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
