import jwt from 'jsonwebtoken';

export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      next();
    } catch (error) {
      console.error('Auth error:', error);
      res.status(401).json({ message: 'Token غير صالح أو منتهي الصلاحية' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'غير مصرح - الرجاء تسجيل الدخول' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `غير مصرح - الدور المطلوب: ${roles.join(' أو ')}`
      });
    }
    next();
  };
};
