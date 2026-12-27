require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sequelize = require('./util/database');
const expenseRoutes = require('./routes/expenseRoutes');
const authRoutes = require('./routes/authRoutes');
require('./models/associations')

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.get('/', (req, res) => {
    res.send("wlcm")
})
app.use('/expenses', expenseRoutes);
app.use('/user', authRoutes);

// Sync database and start server
sequelize.sync({ force: false })
    .then(() => {
        console.log('Database synced successfully.');
        app.listen(3000, () => {
            console.log('Server is running on port 3000');
        });
    })
    .catch(err => {
        console.error('Failed to sync database:', err);
    });