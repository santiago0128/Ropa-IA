const express = require('express');
const router = express.Router();
const { authenticate, checkCredits } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter.middleware');
const {
  getOutfits,
  getOutfit,
  generateOutfit,
  saveOutfit,
  updateOutfit,
  deleteOutfit,
  getCalendar,
  addToCalendar,
  removeFromCalendar,
} = require('../controllers/outfit.controller');

router.use(authenticate);

router.get('/', getOutfits);
router.get('/calendar', getCalendar);
router.get('/:id', getOutfit);
router.post('/generate', aiLimiter, checkCredits, generateOutfit);
router.post('/', saveOutfit);
router.post('/calendar', addToCalendar);
router.put('/:id', updateOutfit);
router.delete('/calendar/:id', removeFromCalendar);
router.delete('/:id', deleteOutfit);

module.exports = router;
