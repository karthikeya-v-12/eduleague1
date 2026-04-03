import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Download, CheckCircle, Plus, Trash2 } from 'lucide-react';
import { branding } from '../../config/branding';

const ResumeBuilder = () => {
  const { currentUser, darkMode } = useAuth();
  const [selectedTemplate, setSelectedTemplate] = useState(1);
  const [formError, setFormError] = useState('');
  const [generatedResume, setGeneratedResume] = useState(null);
  const [resumeScore, setResumeScore] = useState(null);
  const [formData, setFormData] = useState({
    fullName: currentUser?.name || '',
    email: currentUser?.email || '',
    phone: '',
    college: branding.institutionName || '',
    degree: 'B.Tech',
    branch: currentUser?.branch || '',
    year: currentUser?.year || '',
    targetRole: 'Software Engineer',
    summary: '',
    skills: Array.isArray(currentUser?.skills) ? currentUser.skills.join(', ') : '',
    projects: [
      { title: '', tech: '', impact: '' }
    ],
    experience: [
      { role: '', company: '', duration: '', highlights: '' }
    ],
    achievements: ''
  });

  const templates = [
    { id: 1, name: 'Modern Tech', color: 'blue' },
    { id: 2, name: 'Minimalist', color: 'gray' },
    { id: 3, name: 'Creative', color: 'purple' },
    { id: 4, name: 'Professional', color: 'green' },
    { id: 5, name: 'Bold', color: 'red' }
  ];

  const validateRequiredFields = () => {
    const required = [
      ['fullName', 'Full Name'],
      ['email', 'Email'],
      ['phone', 'Phone Number'],
      ['college', 'College'],
      ['degree', 'Degree'],
      ['branch', 'Branch'],
      ['targetRole', 'Target Role'],
      ['skills', 'Skills']
    ];

    for (const [key, label] of required) {
      if (!String(formData[key] || '').trim()) {
        return `${label} is required`;
      }
    }

    if (!formData.projects.some((p) => p.title.trim() && p.tech.trim())) {
      return 'Add at least one project with title and tech stack';
    }

    return '';
  };

  const calculateResumeScore = (resume) => {
    let score = 0;
    if (resume.summary) score += 15;
    if (resume.skills.length >= 5) score += 20;
    if (resume.projects.length >= 1) score += 20;
    if (resume.experience.length >= 1) score += 15;
    if (resume.achievements.length >= 1) score += 10;
    if (resume.profiles.length >= 1) score += 10;
    if (resume.projects.some((p) => p.impact)) score += 10;
    return Math.min(100, score);
  };

  const updateField = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const updateListField = (section, index, key, value) => {
    setFormData((prev) => {
      const updated = [...prev[section]];
      updated[index] = { ...updated[index], [key]: value };
      return { ...prev, [section]: updated };
    });
  };

  const addRow = (section, row) => {
    setFormData((prev) => ({
      ...prev,
      [section]: [...prev[section], row]
    }));
  };

  const removeRow = (section, index) => {
    setFormData((prev) => {
      if (prev[section].length === 1) return prev;
      return {
        ...prev,
        [section]: prev[section].filter((_, i) => i !== index)
      };
    });
  };

  const buildResume = () => {
    const error = validateRequiredFields();
    setFormError(error);

    if (error) {
      setGeneratedResume(null);
      setResumeScore(null);
      return;
    }

    const skills = formData.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const profiles = [
      { name: 'LeetCode', username: currentUser?.codingProfiles?.leetcode?.username },
      { name: 'CodeChef', username: currentUser?.codingProfiles?.codechef?.username },
      { name: 'Codeforces', username: currentUser?.codingProfiles?.codeforces?.username },
      { name: 'GitHub', username: currentUser?.codingProfiles?.github?.username }
    ].filter((p) => p.username);

    const resume = {
      name: formData.fullName,
      email: formData.email,
      phone: formData.phone,
      education: `${formData.degree}, ${formData.branch} ${formData.year ? `(${formData.year} Year)` : ''} - ${formData.college}`,
      targetRole: formData.targetRole,
      summary: formData.summary.trim(),
      skills,
      projects: formData.projects.filter((p) => p.title.trim() && p.tech.trim()),
      experience: formData.experience.filter((e) => e.role.trim() && e.company.trim()),
      achievements: formData.achievements
        .split('\n')
        .map((a) => a.trim())
        .filter(Boolean),
      profiles
    };

    setGeneratedResume(resume);
    setResumeScore(calculateResumeScore(resume));
  };

  const handleDownload = () => {
    if (!generatedResume) return;
    window.print();
  };

  return (
    <div className="space-y-6 fade-in resume-builder-page">
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 resume-no-print`}>
        <h1 className="text-3xl font-bold mb-2">Resume Builder</h1>
        <p className={`${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
          Enter your details and build a job-ready resume
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Builder Form */}
        <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 resume-no-print`}>
          <h2 className="text-xl font-bold mb-4">Resume Inputs</h2>

          <div className="space-y-3 mb-6">
            <input className="w-full p-3 rounded border" placeholder="Full Name *" value={formData.fullName} onChange={(e) => updateField('fullName', e.target.value)} />
            <input className="w-full p-3 rounded border" placeholder="Email *" value={formData.email} onChange={(e) => updateField('email', e.target.value)} />
            <input className="w-full p-3 rounded border" placeholder="Phone *" value={formData.phone} onChange={(e) => updateField('phone', e.target.value)} />
            <input className="w-full p-3 rounded border" placeholder="College *" value={formData.college} onChange={(e) => updateField('college', e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full p-3 rounded border" placeholder="Degree *" value={formData.degree} onChange={(e) => updateField('degree', e.target.value)} />
              <input className="w-full p-3 rounded border" placeholder="Branch *" value={formData.branch} onChange={(e) => updateField('branch', e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input className="w-full p-3 rounded border" placeholder="Year" value={formData.year} onChange={(e) => updateField('year', e.target.value)} />
              <input className="w-full p-3 rounded border" placeholder="Target Role *" value={formData.targetRole} onChange={(e) => updateField('targetRole', e.target.value)} />
            </div>
            <textarea className="w-full p-3 rounded border" rows="3" placeholder="Professional Summary" value={formData.summary} onChange={(e) => updateField('summary', e.target.value)} />
            <textarea className="w-full p-3 rounded border" rows="3" placeholder="Skills (comma separated) *" value={formData.skills} onChange={(e) => updateField('skills', e.target.value)} />
          </div>

          <h3 className="font-bold mb-2">Projects</h3>
          <div className="space-y-3 mb-4">
            {formData.projects.map((project, i) => (
              <div key={i} className={`p-3 rounded-lg border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <input className="w-full p-2 rounded border mb-2" placeholder="Project Title *" value={project.title} onChange={(e) => updateListField('projects', i, 'title', e.target.value)} />
                <input className="w-full p-2 rounded border mb-2" placeholder="Tech Stack *" value={project.tech} onChange={(e) => updateListField('projects', i, 'tech', e.target.value)} />
                <input className="w-full p-2 rounded border" placeholder="Impact / Result" value={project.impact} onChange={(e) => updateListField('projects', i, 'impact', e.target.value)} />
                <button className="mt-2 text-red-500 text-sm flex items-center" onClick={() => removeRow('projects', i)}>
                  <Trash2 size={14} className="mr-1" /> Remove
                </button>
              </div>
            ))}
            <button className="text-sm flex items-center" onClick={() => addRow('projects', { title: '', tech: '', impact: '' })}>
              <Plus size={14} className="mr-1" /> Add Project
            </button>
          </div>

          <h3 className="font-bold mb-2">Experience (Optional)</h3>
          <div className="space-y-3 mb-4">
            {formData.experience.map((exp, i) => (
              <div key={i} className={`p-3 rounded-lg border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <input className="w-full p-2 rounded border mb-2" placeholder="Role" value={exp.role} onChange={(e) => updateListField('experience', i, 'role', e.target.value)} />
                <input className="w-full p-2 rounded border mb-2" placeholder="Company" value={exp.company} onChange={(e) => updateListField('experience', i, 'company', e.target.value)} />
                <input className="w-full p-2 rounded border mb-2" placeholder="Duration" value={exp.duration} onChange={(e) => updateListField('experience', i, 'duration', e.target.value)} />
                <textarea className="w-full p-2 rounded border" rows="2" placeholder="Highlights" value={exp.highlights} onChange={(e) => updateListField('experience', i, 'highlights', e.target.value)} />
                <button className="mt-2 text-red-500 text-sm flex items-center" onClick={() => removeRow('experience', i)}>
                  <Trash2 size={14} className="mr-1" /> Remove
                </button>
              </div>
            ))}
            <button className="text-sm flex items-center" onClick={() => addRow('experience', { role: '', company: '', duration: '', highlights: '' })}>
              <Plus size={14} className="mr-1" /> Add Experience
            </button>
          </div>

          <textarea className="w-full p-3 rounded border mb-4" rows="3" placeholder="Achievements (one per line)" value={formData.achievements} onChange={(e) => updateField('achievements', e.target.value)} />

          <h3 className="font-bold mb-2">Choose Template</h3>
          <div className="space-y-3">
            {templates.map(template => (
              <button
                key={template.id}
                onClick={() => setSelectedTemplate(template.id)}
                className={`w-full p-4 rounded-lg border-2 text-left transition ${
                  selectedTemplate === template.id
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900 dark:bg-opacity-20'
                    : darkMode ? 'border-gray-700' : 'border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{template.name}</span>
                  {selectedTemplate === template.id && <CheckCircle className="text-purple-500" size={20} />}
                </div>
              </button>
            ))}
          </div>

          <button onClick={buildResume} className="w-full btn-primary mt-6">Build Resume</button>

          {formError && (
            <div className="mt-4 p-3 rounded-lg bg-red-100 text-red-700 text-sm">
              {formError}
            </div>
          )}

          {resumeScore !== null && (
            <div className={`mt-4 p-4 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="font-semibold">Resume Quality Score</span>
                <span className="text-2xl font-bold text-green-600">{resumeScore}/100</span>
              </div>
              <div className="progress-bar">
                <div className="h-full bg-green-500 rounded-full" style={{ width: `${resumeScore}%` }}></div>
              </div>
              <p className="text-sm text-gray-500 mt-2">Generated from your actual input fields for job applications</p>
            </div>
          )}
        </div>

        {/* Resume Preview */}
        <div className="lg:col-span-2 resume-print-root">
          <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-8 resume-print-shell`}>
            <div className="flex items-center justify-between mb-6 resume-no-print">
              <h2 className="text-xl font-bold">Resume Preview</h2>
              <button className="btn-primary flex items-center space-x-2" onClick={handleDownload} disabled={!generatedResume}>
                <Download size={20} />
                <span>Print / Save as PDF</span>
              </button>
            </div>

            {/* Resume Content */}
            <div className={`border-2 ${darkMode ? 'border-gray-700' : 'border-gray-200'} rounded-lg p-8 bg-white text-gray-900 resume-print-content`}>
              {!generatedResume ? (
                <p className="text-gray-600">Fill the form and click "Build Resume" to generate a job-ready resume preview.</p>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <h1 className="text-3xl font-bold mb-2">{generatedResume.name}</h1>
                    <p className="text-gray-600">{generatedResume.email} | {generatedResume.phone}</p>
                    <p className="text-gray-600">Applying for: {generatedResume.targetRole}</p>
                    <p className="text-gray-600">{generatedResume.education}</p>
                  </div>

                  {generatedResume.summary && (
                    <div className="mb-6">
                      <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">SUMMARY</h2>
                      <p className="text-sm leading-6">{generatedResume.summary}</p>
                    </div>
                  )}

                  <div className="mb-6">
                    <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">SKILLS</h2>
                    <div className="flex flex-wrap gap-2">
                      {generatedResume.skills.map((skill, i) => (
                        <span key={i} className="px-3 py-1 bg-gray-200 rounded-full text-sm">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mb-6">
                    <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">PROJECTS</h2>
                    {generatedResume.projects.map((project, i) => (
                      <div key={i} className="mb-3">
                        <h3 className="font-bold">{project.title}</h3>
                        <p className="text-sm text-gray-600">{project.tech}</p>
                        {project.impact && <p className="text-sm">Impact: {project.impact}</p>}
                      </div>
                    ))}
                  </div>

                  {generatedResume.experience.length > 0 && (
                    <div className="mb-6">
                      <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">EXPERIENCE</h2>
                      {generatedResume.experience.map((exp, i) => (
                        <div key={i} className="mb-3">
                          <h3 className="font-bold">{exp.role} - {exp.company}</h3>
                          <p className="text-sm text-gray-600">{exp.duration}</p>
                          {exp.highlights && <p className="text-sm">{exp.highlights}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {generatedResume.achievements.length > 0 && (
                    <div className="mb-6">
                      <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">ACHIEVEMENTS</h2>
                      <ul className="list-disc ml-5 text-sm">
                        {generatedResume.achievements.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {generatedResume.profiles.length > 0 && (
                    <div>
                      <h2 className="text-xl font-bold mb-3 border-b-2 border-purple-500 pb-1">CODING PROFILES</h2>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {generatedResume.profiles.map((profile, i) => (
                          <p key={i}>{profile.name}: {profile.username}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResumeBuilder;
