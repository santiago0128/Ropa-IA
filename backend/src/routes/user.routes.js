const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { upload } = require('../services/cloudinary.service');
const { updateProfile, getStats, saveOnboarding } = require('../controllers/user.controller');

router.use(authenticate);

router.put('/profile', upload.single('avatar'), updateProfile);
router.post('/onboarding', saveOnboarding);
router.get('/stats', getStats);

module.exports = router;
