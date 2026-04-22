import express from 'express';
import { listNotifications, markNotificationRead } from '../store.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const notifications = await listNotifications(req.user.id);
    return res.json({ notifications });
  } catch (error) {
    next(error);
  }
});

router.patch('/:notificationId/read', requireAuth, async (req, res, next) => {
  try {
    const notification = await markNotificationRead(req.params.notificationId, req.user.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    return res.json({ notification });
  } catch (error) {
    next(error);
  }
});

export default router;

