import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { query } from '../config/database.js';

const router = express.Router();

// Get all users (admin only)
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, avatar_url, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get user by ID
router.get('/:id', protect, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, avatar_url, created_at FROM users WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Get team members (for task assignment)
router.get('/team/active', protect, async (req, res, next) => {
  try {
    const result = await query(
      "SELECT id, name, email, role, avatar_url FROM users WHERE is_active = true AND role IN ('admin', 'employee') ORDER BY name"
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Update user
router.put('/:id', protect, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, role, is_active } = req.body;

    // Check authorization
    if (req.user.role !== 'admin' && req.user.id !== id) {
      return res.status(403).json({ message: 'غير مصرح' });
    }

    const result = await query(
      `UPDATE users SET
        name = COALESCE($1, name),
        email = COALESCE($2, email),
        role = COALESCE($3, role),
        is_active = COALESCE($4, is_active),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, name, email, role, avatar_url, is_active`,
      [name, email, role, is_active, id]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Delete user (admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    await query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ success: true, message: 'تم حذف المستخدم بنجاح' });
  } catch (error) {
    next(error);
  }
});

export default router;
