export const INDIAN_COLLEGES = [
  { name: 'KL University Hyderabad', domains: ['klh.edu.in'] },
  { name: 'KL University Vijayawada', domains: ['kluniversity.in'] },
  { name: 'IIT Bombay', domains: ['iitb.ac.in'] },
  { name: 'IIT Delhi', domains: ['iitd.ac.in'] },
  { name: 'IIT Madras', domains: ['iitm.ac.in'] },
  { name: 'IIT Kanpur', domains: ['iitk.ac.in'] },
  { name: 'IIT Kharagpur', domains: ['iitkgp.ac.in'] },
  { name: 'NIT Trichy', domains: ['nitt.edu'] },
  { name: 'NIT Warangal', domains: ['nitw.ac.in'] },
  { name: 'BITS Pilani', domains: ['pilani.bits-pilani.ac.in', 'bits-pilani.ac.in'] },
  { name: 'VIT Vellore', domains: ['vit.ac.in'] },
  { name: 'SRM Institute of Science and Technology', domains: ['srmist.edu.in'] },
  { name: 'Amrita Vishwa Vidyapeetham', domains: ['amrita.edu'] },
  { name: 'Jadavpur University', domains: ['jadavpuruniversity.in'] },
  { name: 'Anna University', domains: ['annauniv.edu'] },
  { name: 'Delhi Technological University', domains: ['dtu.ac.in'] },
  { name: 'PSG College of Technology', domains: ['psgtech.ac.in'] },
  { name: 'IIIT Hyderabad', domains: ['iiit.ac.in'] },
  { name: 'IIIT Bangalore', domains: ['iiitb.ac.in'] },
  { name: 'Manipal Institute of Technology', domains: ['manipal.edu'] }
];

export const getCollegeDomains = (collegeName = '') => {
  const college = INDIAN_COLLEGES.find((item) => item.name === collegeName);
  return college?.domains || [];
};
