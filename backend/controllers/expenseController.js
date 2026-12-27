
const { Op } = require('sequelize'); // NEW
const Expense = require('../models/Expense');
const User = require('../models/User');

exports.addExpense = async (req, res) => {
    try {

        const { expenseAmount, description, category } = req.body;
        const userId = req.user.id;

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // NEW: Check whether user's premium subscription is active
        const isPremiumActive =
            user.isPremium &&
            user.premiumUntil &&
            new Date(user.premiumUntil) > new Date();

        // NEW: Reset premium status if subscription has expired
        if (user.isPremium && !isPremiumActive) {
            await user.update({
                isPremium: false
            });
        }

        // NEW: Apply 10-expense monthly limit to free users
        if (!isPremiumActive) {

            // Get current month's starting date
            const currentDate = new Date();

            const startOfMonth = new Date(
                currentDate.getFullYear(),
                currentDate.getMonth(),
                1
            );

            // Get next month's starting date
            const startOfNextMonth = new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                1
            );

            // Count expenses created by this user in current month
            const expenseCount = await Expense.count({
                where: {
                    userId: userId,
                    createdAt: {
                        [Op.gte]: startOfMonth,
                        [Op.lt]: startOfNextMonth
                    }
                }
            });

            // Block expense creation after 10 expenses
            if (expenseCount >= 10) {
                return res.status(403).json({
                    success: false,
                    message: 'Free plan limit reached. Upgrade to Premium for unlimited expenses.'
                });
            }
        }

        // Existing: Create expense for logged-in user
        const newExpense = await user.createExpense({
            expenseAmount,
            description,
            category
        });

        res.status(201).json({
            success: true,
            expense: newExpense
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
};


exports.getExpenses = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const expenses = await user.getExpenses();

        res.status(200).json({
            success: true,
            expenses
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
};


exports.updateExpense = async (req, res) => {
    try {
        const expenseId = req.params.id;
        const userId = req.user.id;

        const { expenseAmount, description, category } = req.body;

        const [updatedRows] = await Expense.update(
            { expenseAmount, description, category },
            {
                where: {
                    id: expenseId,
                    userId: userId
                }
            }
        );

        if (updatedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Expense updated successfully'
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
};


exports.deleteExpense = async (req, res) => {
    try {
        const expenseId = req.params.id;
        const userId = req.user.id;

        const deletedRows = await Expense.destroy({
            where: {
                id: expenseId,
                userId: userId
            }
        });

        if (deletedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Expense not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Expense deleted successfully'
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            error: err.message
        });
    }
};
