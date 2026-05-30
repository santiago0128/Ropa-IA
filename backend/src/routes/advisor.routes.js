const express = require('express');
const router = express.Router();
const { authenticate, checkCredits } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter.middleware');
const { chat } = require('../controllers/advisor.controller');

router.use(authenticate);
router.post('/chat', aiLimiter, checkCredits, chat);

module.exports = router;
