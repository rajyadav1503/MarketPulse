const mongoose = require('mongoose');

const EVENT_TYPES = [
  'homepage_visit',
  'product_page_visit',
  'pricing_page_visit',
  'brochure_download',
  'contact_form_submission',
  'repeat_visit',
];

const activitySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    visitorId: { type: String, required: true, index: true },
    sessionId: { type: String, required: true, index: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true, index: true },
    page: { type: String, required: true },
    score: { type: Number, default: 0 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    occurredAt: { type: Date, default: Date.now, index: true },
    dedupeKey: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

activitySchema.index({ company: 1, occurredAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
module.exports.EVENT_TYPES = EVENT_TYPES;
