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
        const newExpense = await user.createExpense({
            expenseAmount,
            description,
            category,
        });
        res.status(201).json({ success: true, expense: newExpense });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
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
        res.status(200).json({ success: true, expenses });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
};

exports.updateExpense = async (req, res) => {
    try {
        const expenseId = req.params.id;
        const userId = req.user.id;
        
        const { expenseAmount, description, category } = req.body;


        const [updatedRows] = await Expense.update({ expenseAmount, description, category },{
            where: {
                id: expenseId,
                userId: userId
            }
        });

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
        res.status(500).json({ success: false, error: err.message });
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
        res.status(500).json({ success: false, error: err.message });
    }
};
