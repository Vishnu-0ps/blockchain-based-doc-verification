// Allowed college/university email domains for issuer registration
export const allowedCollegeEmails = [
  // Test user
  'gopuvishal7575@gmail.com',
  
  // Indian Institutes of Technology (IITs)
  '@iitb.ac.in', // IIT Bombay
  '@iitd.ac.in', // IIT Delhi
  '@iitm.ac.in', // IIT Madras
  '@iitk.ac.in', // IIT Kanpur
  '@iitkgp.ac.in', // IIT Kharagpur
  
  // National Institutes of Technology (NITs)
  '@nitc.ac.in', // NIT Calicut
  '@nitt.edu', // NIT Trichy
  '@nitrr.ac.in', // NIT Raipur
  '@nith.ac.in', // NIT Hamirpur
  
  // Other Premier Institutions
  '@iisc.ac.in', // IISc Bangalore
  '@bits-pilani.ac.in', // BITS Pilani
  '@anna.edu', // Anna University
  '@vit.ac.in', // VIT Vellore
  '@manipal.edu', // Manipal University
  
  // International Universities (for testing)
  '@mit.edu', // MIT
  '@stanford.edu', // Stanford
  '@berkeley.edu', // UC Berkeley
  '@ox.ac.uk', // Oxford
  '@cam.ac.uk', // Cambridge
  
  // Add more college domains as needed
];

/**
 * Check if an email is from an allowed college domain
 */
export function isAllowedCollegeEmail(email: string): boolean {
  const lowerEmail = email.toLowerCase().trim();
  
  // Check if it's the exact test user email
  if (lowerEmail === 'gopuvishal7575@gmail.com') {
    return true;
  }
  
  // Check if email ends with any allowed domain
  return allowedCollegeEmails.some(domain => {
    if (domain.startsWith('@')) {
      return lowerEmail.endsWith(domain);
    }
    return lowerEmail === domain;
  });
}

/**
 * Extract organization name from email domain
 */
export function extractOrganizationFromEmail(email: string): string {
  const domain = email.split('@')[1]?.toLowerCase();
  
  // Map common domains to organization names
  const domainMap: { [key: string]: string } = {
    'iitb.ac.in': 'IIT Bombay',
    'iitd.ac.in': 'IIT Delhi',
    'iitm.ac.in': 'IIT Madras',
    'iitk.ac.in': 'IIT Kanpur',
    'iitkgp.ac.in': 'IIT Kharagpur',
    'nitc.ac.in': 'NIT Calicut',
    'nitt.edu': 'NIT Trichy',
    'iisc.ac.in': 'IISc Bangalore',
    'bits-pilani.ac.in': 'BITS Pilani',
    'mit.edu': 'MIT',
    'stanford.edu': 'Stanford University',
    'berkeley.edu': 'UC Berkeley',
    'gmail.com': 'Test Institution',
  };
  
  return domainMap[domain] || domain?.split('.')[0]?.toUpperCase() || 'Unknown Institution';
}
