
const User = require('./User');
const Expense = require('./Expense');

// NEW: Import Payment model
const Payment = require('./Payment');

// One user can have many expenses
User.hasMany(Expense);

// Each expense belongs to one user
Expense.belongsTo(User);

// NEW: One user can have many payments
User.hasMany(Payment, {
    foreignKey: 'userId'
});

// NEW: Each payment belongs to one user
Payment.belongsTo(User, {
    foreignKey: 'userId'
});

module.exports = { User, Expense, Payment };
