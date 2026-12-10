import express from 'express';
import { search } from '../controllers/searchController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
// protect is optional for search — guests can search, login saves history
router.get('/', (req, res, next) => {
  // Try to attach user if token present, but don't block if not
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    import('../middleware/auth.js').then(({ protect: p }) => p(req, res, next)).catch(() => next());
  } else {
    next();
  }
}, search);

export default router;
