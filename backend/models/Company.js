const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    website: { type: String, trim: true, default: '' },
    industry: { type: String, required: true, trim: true, index: true },
    location: { type: String, trim: true, default: '', index: true },
    employeeCount: { type: Number, min: 0, default: 0 },
    annualRevenue: { type: Number, min: 0, default: 0 },
    size: { type: String, enum: ['Small', 'Medium', 'Large'], default: 'Small', index: true },
    status: { type: String, enum: ['Prospect', 'Customer', 'Inactive'], default: 'Prospect', index: true },
    intentScore: { type: Number, default: 0, min: 0, max: 100, index: true },
    intentBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    intentUpdatedAt: { type: Date },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    description: { type: String, default: '' },
    archived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

companySchema.virtual('intentClass').get(function () {
  if (this.intentScore >= 70) return 'High Intent';
  if (this.intentScore >= 40) return 'Medium Intent';
  return 'Low Intent';
});

companySchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Company', companySchema);
