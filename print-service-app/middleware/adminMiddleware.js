const protectAdmin = (req, res, next) => {
  if (req.user && req.user.is_admin) {
    next(); // User is an admin, proceed to the next function
  } else {
    res.status(403).json({ message: 'Not authorized as an admin' });
  }
};

module.exports = { protectAdmin };
