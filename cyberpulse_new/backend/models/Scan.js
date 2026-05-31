const mongoose = require('mongoose');

const ScanSchema = new mongoose.Schema(
  {
    userId:           { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    filename:         { type: String, required: true },
    fileType:         { type: String },
    fileSize:         { type: Number },
    threatLevel:      { type: String, enum: ['Safe', 'Medium Risk', 'Dangerous', 'Critical Threat'], default: 'Safe' },
    threatScore:      { type: Number, default: 0 },
    detectedThreats:  { type: [String], default: [] },
    recommendation:   { type: String, default: '' },
    scanDate:         { type: Date, default: Date.now }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Scan', ScanSchema);
