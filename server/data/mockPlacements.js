module.exports = [
  {
    _id: 'mock-place-001',
    company: 'Google',
    package: 45,
    branch: 'CSE',
    year: 2024,
    studentsPlaced: 8,
    visitDate: '2024-12-15',
    eligibilityCriteria: 'CGPA >= 8.0, No backlogs',
    selectionProcess: ['Online Test', 'Technical Interview 1', 'Technical Interview 2', 'HR Round'],
    interviewExperience: 'Three rounds focused on DSA and system design with collaborative interview style.',
    placedStudents: [
      { name: 'Rahul Sharma', rollNo: '2021CSE001', role: 'SDE-1', package: '45 LPA' },
      { name: 'Priya Patel', rollNo: '2021CSE045', role: 'SDE-1', package: '45 LPA' }
    ]
  },
  {
    _id: 'mock-place-002',
    company: 'Amazon',
    package: 42,
    branch: 'CSE',
    year: 2024,
    studentsPlaced: 12,
    visitDate: '2024-12-10',
    eligibilityCriteria: 'CGPA >= 7.5',
    selectionProcess: ['Online Assessment', 'Technical Interview', 'Bar Raiser', 'HR'],
    interviewExperience: 'Strong focus on leadership principles and practical coding problem solving.',
    placedStudents: [
      { name: 'Sahith Kumar', rollNo: '2021CSE023', role: 'SDE-1', package: '42 LPA' },
      { name: 'Ananya Iyer', rollNo: '2021CSE056', role: 'SDE-1', package: '42 LPA' }
    ]
  },
  {
    _id: 'mock-place-003',
    company: 'Microsoft',
    package: 44,
    branch: 'CSE',
    year: 2024,
    studentsPlaced: 10,
    visitDate: '2024-12-20',
    eligibilityCriteria: 'CGPA >= 8.0',
    selectionProcess: ['Coding Test', 'Technical Round 1', 'Technical Round 2', 'AA Round'],
    interviewExperience: 'Coding + system thinking with emphasis on communication and approach clarity.',
    placedStudents: [
      { name: 'Vasi Krishna', rollNo: '2021CSE012', role: 'SDE', package: '44 LPA' },
      { name: 'Sneha Reddy', rollNo: '2021CSE034', role: 'SDE', package: '44 LPA' }
    ]
  },
  {
    _id: 'mock-place-004',
    company: 'TCS',
    package: 7,
    branch: 'All',
    year: 2024,
    studentsPlaced: 150,
    visitDate: '2024-11-25',
    eligibilityCriteria: 'CGPA >= 6.0',
    selectionProcess: ['Aptitude Test', 'Technical Interview', 'HR Interview'],
    interviewExperience: 'Aptitude + fundamentals-based process; high volume hiring.',
    placedStudents: [
      { name: 'Rajesh Kumar', rollNo: '2021CSE145', role: 'Assistant System Engineer', package: '7 LPA' },
      { name: 'Pooja Sharma', rollNo: '2021IT078', role: 'Assistant System Engineer', package: '7 LPA' }
    ]
  },
  {
    _id: 'mock-place-005',
    company: 'Infosys',
    package: 6.5,
    branch: 'All',
    year: 2024,
    studentsPlaced: 180,
    visitDate: '2024-11-20',
    eligibilityCriteria: 'CGPA >= 6.0',
    selectionProcess: ['Online Test', 'Technical + HR Interview'],
    interviewExperience: 'Beginner-friendly process with coding, aptitude, and communication assessment.',
    placedStudents: [
      { name: 'Sanjay Gupta', rollNo: '2021CSE167', role: 'System Engineer', package: '6.5 LPA' },
      { name: 'Neha Agarwal', rollNo: '2021IT156', role: 'System Engineer', package: '6.5 LPA' }
    ]
  }
];
