const mongoose = require('mongoose');

const placedStudentSchema = new mongoose.Schema({
  name: String,
  rollNo: String,
  role: String,
  package: String
}, { _id: false });

const placementSchema = new mongoose.Schema({
  studentName: String,
  company: {
    type: String,
    required: true,
    trim: true
  },
  package: {
    type: Number,
    required: true
  },
  role: String,
  branch: String,
  year: Number,
  studentsPlaced: {
    type: Number,
    default: 1
  },
  placedStudents: [placedStudentSchema],
  visitDate: Date,
  placedDate: Date,
  eligibilityCriteria: String,
  interviewExperience: String,
  selectionProcess: [String],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, { timestamps: true });

module.exports = mongoose.model('Placement', placementSchema);
