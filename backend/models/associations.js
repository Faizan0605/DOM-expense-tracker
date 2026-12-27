const User = require('./User');
const Expense = require('./Expense');

// One user can have many expenses
User.hasMany(Expense);

// Each expense belongs to one user
Expense.belongsTo(User);

module.exports = { User, Expense };