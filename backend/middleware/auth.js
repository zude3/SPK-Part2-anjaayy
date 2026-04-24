// Middleware: hanya admin yang bisa akses
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Akses ditolak. Login sebagai admin.' });
};

// Middleware: cek session login
const requireLogin = (req, res, next) => {
  if (req.session && req.session.user) {
    return next();
  }
  return res.status(401).json({ success: false, message: 'Silakan login terlebih dahulu.' });
};

module.exports = { requireAdmin, requireLogin };
