const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Organization = require('../models/Organization');
const AppError = require('../utils/AppError');
const asyncHandler = require('../middleware/asyncHandler');
const sendEmail = require('../utils/sendEmail');

// ─── Helper: Send token response ─────────────────────────────────────────────
const sendTokenResponse = async (user, statusCode, res) => {
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  // Store refresh token
  user.refreshTokens.push({ token: refreshToken });
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  res.status(statusCode).json({
    success: true,
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      organizationId: user.organizationId,
      isEmailVerified: user.isEmailVerified,
      preferences: user.preferences,
    },
  });
};

// ─── @POST /api/v1/auth/register ─────────────────────────────────────────────
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, organizationName } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists', 409));
  }

  // Create organization
  const organization = await Organization.create({
    name: organizationName || `${name}'s Workspace`,
    ownerId: 'placeholder', // will update after user creation
  });

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role: 'admin', // first user of org is admin
    organizationId: organization._id,
  });

  // Update org owner
  organization.ownerId = user._id;
  await organization.save();

  // Send verification email
  try {
    const verifyToken = user.generateEmailVerifyToken();
    await user.save({ validateBeforeSave: false });
    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Welcome to TaskFlow — Verify your email',
      template: 'welcome',
      data: { name: user.name, verifyUrl },
    });
  } catch (err) {
    // Non-blocking — don't fail registration if email fails
    console.error('Failed to send verification email:', err.message);
  }

  await sendTokenResponse(user, 201, res);
});

// ─── @POST /api/v1/auth/login ─────────────────────────────────────────────────
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated. Contact support.', 403));
  }

  await sendTokenResponse(user, 200, res);
});

// ─── @POST /api/v1/auth/refresh ───────────────────────────────────────────────
exports.refreshToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return next(new AppError('Refresh token is required', 400));
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch {
    return next(new AppError('Invalid or expired refresh token', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) return next(new AppError('User not found', 401));

  const tokenExists = user.refreshTokens.some((t) => t.token === refreshToken);
  if (!tokenExists) return next(new AppError('Refresh token is invalid or revoked', 401));

  // Rotate refresh token
  user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);

  await sendTokenResponse(user, 200, res);
});

// ─── @POST /api/v1/auth/logout ────────────────────────────────────────────────
exports.logout = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;
  const user = await User.findById(req.user.id);
  if (user && refreshToken) {
    user.refreshTokens = user.refreshTokens.filter((t) => t.token !== refreshToken);
    await user.save({ validateBeforeSave: false });
  }
  res.json({ success: true, message: 'Logged out successfully' });
});

// ─── @POST /api/v1/auth/forgot-password ──────────────────────────────────────
exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });

  // Don't reveal if user exists
  if (!user) {
    return res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  }

  const resetToken = user.generatePasswordResetToken();
  await user.save({ validateBeforeSave: false });

  try {
    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    await sendEmail({
      to: user.email,
      subject: 'TaskFlow — Password Reset Request',
      template: 'resetPassword',
      data: { name: user.name, resetUrl, expireMinutes: 10 },
    });
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpire = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError('Email could not be sent. Please try again.', 500));
  }
});

// ─── @PUT /api/v1/auth/reset-password/:token ─────────────────────────────────
exports.resetPassword = asyncHandler(async (req, res, next) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpire: { $gt: Date.now() },
  });

  if (!user) {
    return next(new AppError('Reset token is invalid or has expired', 400));
  }

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpire = undefined;
  user.refreshTokens = []; // invalidate all sessions
  await user.save();

  res.json({ success: true, message: 'Password reset successful. Please log in.' });
});

// ─── @GET /api/v1/auth/me ────────────────────────────────────────────────────
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('organizationId', 'name slug logo plan');
  res.json({ success: true, data: user });
});
