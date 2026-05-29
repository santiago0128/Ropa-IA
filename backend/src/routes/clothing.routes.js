const express = require('express');
const router = express.Router();
const { authenticate, checkCredits } = require('../middleware/auth.middleware');
const {
  getClothing,
  getClothingItem,
  createClothingItem,
  updateClothingItem,
  deleteClothingItem,
} = require('../controllers/clothing.controller');
const { upload } = require('../services/cloudinary.service');

router.use(authenticate);

router.get('/', getClothing);
router.get('/:id', getClothingItem);
router.post('/', upload.single('image'), createClothingItem);
router.put('/:id', upload.single('image'), updateClothingItem);
router.delete('/:id', deleteClothingItem);

module.exports = router;
