const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = function auth(requiredRole) {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      if (!token) return res.status(401).json({ message: 'Authentication required' });
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select('-passwordHash');
      if (!user) return res.status(401).json({ message: 'User no longer exists' });
      if (requiredRole && user.role !== requiredRole) return res.status(403).json({ message: 'Insufficient permissions' });
      req.user = user;
      next();
    } catch {
      res.status(401).json({ message: 'Invalid or expired session' });
    }
  };
};
