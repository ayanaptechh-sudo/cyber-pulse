const router = require('express').Router();
const c = require('../controllers/adminController');
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');

router.use(auth, admin);
router.get('/users', c.listUsers);
router.delete('/user/:id', c.deleteUser);
router.get('/stats', c.stats);
router.get('/scans', c.allScans);
router.delete('/scan/:id', c.deleteScan);

module.exports = router;
