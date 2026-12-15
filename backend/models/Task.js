const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null },
    dueDate: { type: Date, required: true, index: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium', index: true },
    status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

taskSchema.virtual('isOverdue').get(function () {
  return this.status !== 'Completed' && this.dueDate && this.dueDate.getTime() < Date.now();
});

taskSchema.virtual('displayStatus').get(function () {
  if (this.status !== 'Completed' && this.dueDate && this.dueDate.getTime() < Date.now()) return 'Overdue';
  return this.status;
});

module.exports = mongoose.model('Task', taskSchema);
