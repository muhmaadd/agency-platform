import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get all projects
router.get('/', protect, async (req, res, next) => {
  try {
    let projectsQuery;
    const params = [];

    if (req.user.role === 'client') {
      // Client sees only their projects
      projectsQuery = `
        SELECT p.*, c.name as client_name
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        WHERE c.email = $1
        ORDER BY p.created_at DESC`;
      params.push(req.user.email);
    } else if (req.user.role === 'employee') {
      // Employee sees assigned projects
      projectsQuery = `
        SELECT p.*, c.name as client_name
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        LEFT JOIN project_members pm ON p.id = pm.project_id
        WHERE pm.user_id = $1 OR p.created_by = $1
        ORDER BY p.created_at DESC`;
      params.push(req.user.id);
    } else {
      // Admin sees all projects
      projectsQuery = `
        SELECT p.*, c.name as client_name
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.id
        ORDER BY p.created_at DESC`;
    }

    const result = await query(projectsQuery, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get project by ID
router.get('/:id', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT p.*, c.name as client_name, c.email as client_email, c.phone as client_phone,
        u.name as created_by_name
       FROM projects p
       LEFT JOIN clients c ON p.client_id = c.id
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'المشروع غير موجود' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Create project
router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, description, client_id, status, budget, start_date, deadline } = req.body;

    const result = await query(
      `INSERT INTO projects (name, description, client_id, status, budget, start_date, deadline, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name, description, client_id, status || 'planning', budget, start_date, deadline, req.user.id]
    );

    // Log activity
    await query(
      `INSERT INTO activity_log (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'create', 'project', $2, $3)`,
      [req.user.id, result.rows[0].id, JSON.stringify({ name })]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Update project
router.put('/:id', protect, async (req, res, next) => {
  try {
    const { name, description, client_id, status, budget, start_date, deadline } = req.body;

    const result = await query(
      `UPDATE projects SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        client_id = COALESCE($3, client_id),
        status = COALESCE($4, status),
        budget = COALESCE($5, budget),
        start_date = COALESCE($6, start_date),
        deadline = COALESCE($7, deadline),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [name, description, client_id, status, budget, start_date, deadline, req.params.id]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Delete project
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'تم حذف المشروع بنجاح' });
  } catch (error) {
    next(error);
  }
});

// Get project members
router.get('/:id/members', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT pm.*, u.name, u.email, u.avatar_url
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = $1`,
      [req.params.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Add project member
router.post('/:id/members', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { user_id, role } = req.body;
    const result = await query(
      `INSERT INTO project_members (project_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (project_id, user_id) DO UPDATE SET role = $3
       RETURNING *`,
      [req.params.id, user_id, role || 'member']
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Get project workflow
router.get('/:id/workflow', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT pw.*, ws.name as stage_name, ws.description, ws.order_index, ws.color
       FROM project_workflow pw
       JOIN workflow_stages ws ON pw.stage_id = ws.id
       WHERE pw.project_id = $1
       ORDER BY ws.order_index`,
      [req.params.id]
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Update workflow stage
router.put('/:id/workflow/:stageId', protect, async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const result = await query(
      `UPDATE project_workflow SET
        status = COALESCE($1, status),
        notes = COALESCE($2, notes),
        started_at = CASE WHEN $1 = 'active' THEN CURRENT_TIMESTAMP ELSE started_at END,
        completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END
       WHERE project_id = $3 AND stage_id = $4
       RETURNING *`,
      [status, notes, req.params.id, req.params.stageId]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
