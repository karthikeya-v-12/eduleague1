const institutionName = process.env.REACT_APP_INSTITUTION_NAME || 'Your Institution';
const platformName = process.env.REACT_APP_PLATFORM_NAME || 'EduLeague';
const profileId = process.env.REACT_APP_BRAND_PROFILE || 'generic';

const isKLProfile = profileId.toLowerCase() === 'kl';

export const branding = {
  profileId,
  platformName,
  institutionName,
  placementsLabel: process.env.REACT_APP_PLACEMENTS_LABEL || 'Campus Placements',
  studentEmailExample:
    process.env.REACT_APP_STUDENT_EMAIL_EXAMPLE || 'student@institution.edu',
  showDemoQuickLogin:
    process.env.REACT_APP_ENABLE_DEMO_QUICK_LOGIN === 'true',
  isKLProfile
};

