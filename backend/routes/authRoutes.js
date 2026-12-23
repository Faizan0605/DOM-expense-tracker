const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

router.post("/sign-up", authController.signup);
// router.post("/sign-in", authController.signin);

module.exports = router;
