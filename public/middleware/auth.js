const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log("Secret Check:", process.env.JWT_SECRET ? "EXISTS" : "MISSING");
        // This MUST match the payload structure in routes/auth.js
        req.user = decoded.user; 
        next();
    } catch (err) {
        console.error("JWT Error:", err.message);
        res.status(401).json({ msg: 'Token is not valid' });
    }
};

console.log("Secret Check:", process.env.JWT_SECRET ? "EXISTS" : "MISSING");