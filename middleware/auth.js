const jwt = require('jsonwebtoken');
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'No token provided' });
  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, decoded) => {
    if (err) return res.status(401).json({ success: false, message: 'Invalid token', error: err.message });
    req.userId = decoded.userId;
    req.username = decoded.username;
    next();
  });
};
const verifyAdmin = (req, res, next) => {
  const adminSecret = process.env.ADMIN_SECRET;
  const adminToken = req.headers['x-admin-token'];
  if (adminToken === adminSecret) next();
  else return res.status(403).json({ success: false, message: 'Unauthorized: Admin access required' });
};
module.exports = { verifyToken, verifyAdmin };
