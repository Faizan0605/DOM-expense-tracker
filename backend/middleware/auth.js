const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: 'Token not provided'
            });
        }

        const token = authHeader.split(' ')[1];

        const decodedUser = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decodedUser;

        next();

    } catch (err) {
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        });
    }
};

module.exports = authenticate;