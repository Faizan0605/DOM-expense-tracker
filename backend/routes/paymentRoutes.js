
const express = require('express');
const paymentController = require('../controllers/paymentController');
const authenticate = require('../middleware/auth');

const router = express.Router();

// Create Cashfree payment order
router.post('/create-order', authenticate, paymentController.createOrder);

// Verify Cashfree payment
router.post('/verify', authenticate, paymentController.verifyPayment);

module.exports = router;
