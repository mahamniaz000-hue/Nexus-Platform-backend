const jwt = require("jsonwebtoken");

/*
========================
AUTH MIDDLEWARE (VERIFY TOKEN)
========================
*/
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "No token provided",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ attach user info (id + role)
    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }
};

/*
========================
ROLE-BASED AUTHORIZATION
========================
*/
const requireRole = (...roles) => {
  return (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(403).json({
          message: "Access denied",
        });
      }

      if (!roles.includes(req.user.role)) {
        return res.status(403).json({
          message: "Forbidden: insufficient permissions",
        });
      }

      next();
    } catch (err) {
      return res.status(500).json({
        message: "Authorization error",
      });
    }
  };
};

module.exports = authMiddleware;
module.exports.requireRole = requireRole;