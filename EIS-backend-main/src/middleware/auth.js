const jwt = require('jsonwebtoken');

const secret = process.env.JWT_SECRET || 'dev';

module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = authHeader.replace('Bearer ', '');
  try {
    const payload = jwt.verify(token, secret);
    req.user = { 
      userId: payload.userId, 
      phone: payload.phone, 
      role: payload.role || 'user' 
    };
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};
