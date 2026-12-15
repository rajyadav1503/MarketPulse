const mongoose = require('mongoose');

const campaignSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    targetIndustry: { type: String, default: '' },
    targetLocation: { type: String, default: '' },
    minIntentScore: { type: Number, min: 0, max: 100, default: 0 },
    targetSize: [{ type: String, enum: ['Small', 'Medium', 'Large'] }],
    startDate: { type: Date },
    endDate: { type: Date },
    status: { type: String, enum: ['Draft', 'Active', 'Completed'], default: 'Draft', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Campaign', campaignSchema);
