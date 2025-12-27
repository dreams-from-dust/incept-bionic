const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    // 1. Get the Authorization header sent from the frontend
    const authHeader = req.header('Authorization');

    // 2. If no header or wrong format, block access (401)
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    try {
        // 3. Remove "Bearer " to get just the token string
        const token = authHeader.split(' ')[1];
        
        // 4. Verify the token using your Secret Key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 5. Add the user ID to the request object
        req.user = decoded.user;
        
        // 6. Move to the next function (the Route)
        next();
    } catch (err) {
        console.error("Auth Middleware Error:", err.message);
        res.status(401).json({ msg: 'Token is not valid' });
    }
};