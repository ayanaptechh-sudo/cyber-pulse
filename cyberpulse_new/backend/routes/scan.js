const router = require('express').Router();
const c = require('../controllers/scanController');
const auth = require('../middleware/auth');

router.post('/upload', auth, c.upload.single('file'), c.scanUpload);
router.get('/history', auth, c.history);
router.get('/:id', auth, c.getOne);

module.exports = router;
