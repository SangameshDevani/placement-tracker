const mongoose = require('mongoose');
const { STATUSES } = require('../utils/constants');

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'Wishlist' },
    location: { type: String, trim: true, maxlength: 100 },
    ctc: { type: Number, min: 0, max: 1000 }, // in LPA
    jobLink: { type: String, trim: true, maxlength: 500 },
    deadline: { type: Date },
    appliedDate: { type: Date },
    notes: { type: String, trim: true, maxlength: 2000 },
    statusHistory: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, deadline: 1 });

module.exports = mongoose.model('Application', applicationSchema);
