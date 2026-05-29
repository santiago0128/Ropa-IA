const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const {
  getPlans,
  createCheckoutSession,
  cancelSubscription,
  getSubscription,
  handleWebhook,
  buyCredits,
} = require('../controllers/subscription.controller');

router.get('/plans', getPlans);
router.post('/webhook', handleWebhook); // raw body, sin authenticate
router.use(authenticate);
router.get('/', getSubscription);
router.post('/checkout', createCheckoutSession);
router.post('/cancel', cancelSubscription);
router.post('/buy-credits', buyCredits);

module.exports = router;
