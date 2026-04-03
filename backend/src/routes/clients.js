import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get all clients (admin only)
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*,
        COUNT(DISTINCT p.id) as projects_count,
        COUNT(DISTINCT CASE WHEN p.status = 'active' THEN p.id END) as active_projects
       FROM clients c
       LEFT JOIN projects p ON c.id = p.client_id
       GROUP BY c.id
       ORDER BY c.created_at DESC`
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get client by ID
router.get('/:id', protect, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT c.*,
        COUNT(DISTINCT p.id) as projects_count
       FROM clients c
       LEFT JOIN projects p ON c.id = p.client_id
       WHERE c.id = $1
       GROUP BY c.id`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'العميل غير موجود' });
    }

    // Get client's projects
    const projects = await query(
      `SELECT id, name, status, start_date, deadline, budget
       FROM projects WHERE client_id = $1
       ORDER BY created_at DESC`,
      [req.params.id]
    );

    res.json({
      success: true,
      data: {
        ...result.rows[0],
        projects: projects.rows,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Create client
router.post('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, email, phone, company_name, notes } = req.body;

    const result = await query(
      `INSERT INTO clients (name, email, phone, company_name, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, email, phone, company_name, notes]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Update client
router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { name, email, phone, company_name, notes } = req.body;

    const result = await query(
      `UPDATE clients SET
        name = COALESCE($1, name),
        email = COALESCE($2, email),
        phone = COALESCE($3, phone),
        company_name = COALESCE($4, company_name),
        notes = COALESCE($5, notes),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $6
       RETURNING *`,
      [name, email, phone, company_name, notes, req.params.id]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Delete client
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await query('DELETE FROM clients WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'تم حذف العميل بنجاح' });
  } catch (error) {
    next(error);
  }
});

// Get client portal data (for client login view)
router.get('/:id/portal', protect, async (req, res, next) => {
  try {
    // Verify client access
    const clientCheck = await query(
      'SELECT id FROM clients WHERE email = $1 AND id = $2',
      [req.user.email, req.params.id]
    );

    if (clientCheck.rows.length === 0 && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح' });
    }

    // Get projects with workflow stages
    const projects = await query(
      `SELECT p.*,
        json_agg(json_build_object(
          'stage_id', pw.stage_id,
          'stage_name', ws.name,
          'status', pw.status,
          'order_index', ws.order_index,
          'color', ws.color,
          'started_at', pw.started_at,
          'completed_at', pw.completed_at,
          'notes', pw.notes
        )) as workflow
       FROM projects p
       LEFT JOIN project_workflow pw ON p.id = pw.project_id
       LEFT JOIN workflow_stages ws ON pw.stage_id = ws.id
       WHERE p.client_id = $1
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.params.id]
    );

    res.json({
      success: true,
      data: projects.rows,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
