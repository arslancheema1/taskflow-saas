const mongoose = require('mongoose');

const OrganizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    logo: {
      type: String,
      default: null,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: String,
      enum: ['free', 'starter', 'pro', 'enterprise'],
      default: 'free',
    },
    planLimits: {
      maxMembers: { type: Number, default: 5 },
      maxProjects: { type: Number, default: 3 },
      maxStorageMB: { type: Number, default: 500 },
    },
    settings: {
      allowMemberInvites: { type: Boolean, default: false },
      defaultProjectVisibility: { type: String, enum: ['public', 'private'], default: 'private' },
      twoFactorRequired: { type: Boolean, default: false },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    trialEndsAt: {
      type: Date,
      default: () => new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

OrganizationSchema.index({ ownerId: 1 });

// Auto-generate slug from name
OrganizationSchema.pre('save', function (next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  next();
});

module.exports = mongoose.model('Organization', OrganizationSchema);
