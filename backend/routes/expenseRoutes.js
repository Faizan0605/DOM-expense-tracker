const express = require('express');
const expenseController = require('../controllers/expenseController');
const authenticate = require('../middleware/auth');

const router = express.Router();

router.post('/add', authenticate, expenseController.addExpense);
router.get('/', authenticate, expenseController.getExpenses);
router.put('/:id', authenticate, expenseController.updateExpense);
router.delete('/:id', authenticate, expenseController.deleteExpense);

module.exports = router;
