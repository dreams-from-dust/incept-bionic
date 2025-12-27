const jwt = require('jsonwebtoken');

module.exports = function (req, res, next) {
    // 1. Look for the "Authorization" header (this is what your frontend sends)
    const authHeader = req.header('Authorization');

    // 2. Check if the header exists and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    try {
        // 3. Extract the actual token string after the space
        const token = authHeader.split(' ')[1];

        // 4. Verify using your secret key
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 5. Attach the user to the request object
        req.user = decoded.user;
        
        next();
    } catch (err) {
        console.error("Token verification failed:", err.message);
        res.status(401).json({ msg: 'Token is not valid' });
    }
};