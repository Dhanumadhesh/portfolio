// ─────────────────────────────────────────────────────────────
//  PORTFOLIO CONTENT — edit everything here.
//  LinkedIn / GitHub were NOT provided: paste your real URLs below.
// ─────────────────────────────────────────────────────────────
export const LINKEDIN_URL = 'PASTE_YOUR_LINKEDIN_URL_HERE';
export const GITHUB_URL = 'PASTE_YOUR_GITHUB_URL_HERE';

export const PORTFOLIO = {
  about: {
    name: 'Dhanushree M',
    role: 'Computer Science Engineering Student',
    specialization: 'Artificial Intelligence and Machine Learning',
    summary:
      'I am a Computer Science Engineering student specializing in Artificial Intelligence and Machine Learning. I am interested in software development, artificial intelligence, problem-solving, and building practical technology solutions.',
    education: [
      {
        level: 'B.E. CSE (Artificial Intelligence & Machine Learning)',
        school: 'Sri Eshwar College of Engineering',
        years: '2025–2029',
        score: 'CGPA: 8.69',
      },
      {
        level: 'HSC',
        school: 'Sri Vinayaga Matric Higher Secondary School',
        years: '2024–2025',
        score: '93.5%',
      },
      {
        level: 'SSLC',
        school: 'Sri Vinayaga Matric Higher Secondary School',
        years: '2022–2023',
        score: '94.6%',
      },
    ],
  },

  projects: [
    {
      title: 'IoT Based Unauthorized Electric Fence Detection And Alert System',
      year: '2026',
      description:
        'An IoT-based system designed to monitor dangerous continuous electrical patterns in electric fences and alert relevant authorities.',
      technologies: ['ESP32', 'Wi-Fi', 'Spring Boot REST APIs', 'MySQL', 'React'],
      features: [
        'Electric fence monitoring',
        'Signal pattern analysis',
        'Abnormal condition detection',
        'Alert generation',
        'Dashboard monitoring',
      ],
    },
    {
      title: 'Forest Fire Early Warning & Ranger Dispatch Platform',
      year: '2026',
      description:
        'A forest monitoring and emergency response platform designed to detect possible forest fire conditions and support ranger dispatch and management operations.',
      technologies: ['Spring Boot', 'React', 'MySQL'],
      features: [
        'Temperature and smoke monitoring',
        'Fire alerts',
        'Ranger dispatch',
        'Procurement management',
        'Payments and grants',
        'Budget tracking',
        'Operational management',
      ],
    },
    {
      title: 'Student Mental Health Prediction Based on their Stress Analysis',
      year: '2026',
      description:
        'A machine learning project that analyzes student stress factors and predicts mental health-related stress levels.',
      technologies: ['Python', 'Machine Learning', 'Data Analysis'],
      features: [
        'Stress factor analysis',
        'Data preprocessing',
        'Feature analysis',
        'Model training',
        'Identifying factors influencing student stress',
      ],
    },
  ],

  skills: [
    { group: 'Programming Languages', items: [
      { name: 'C', tag: 'C' }, { name: 'C++', tag: 'C++' }, { name: 'Python', tag: 'Py' }, { name: 'Java', tag: 'Java' },
    ] },
    { group: 'Core Computer Science', items: [
      { name: 'Data Structures and Algorithms', tag: 'DSA' },
      { name: 'Object-Oriented Programming', tag: 'OOP' },
      { name: 'Database Management Systems', tag: 'DBMS' },
    ] },
    { group: 'Tools', items: [
      { name: 'Git', tag: 'Git' }, { name: 'GitHub', tag: 'Hub' }, { name: 'Version Control', tag: 'VC' },
    ] },
  ],

  achievements: [
    { platform: 'LeetCode', value: 150, suffix: '', unit: 'problems solved' },
    { platform: 'SkillRack', value: 900, suffix: '+', unit: 'points' },
    { platform: 'CodeChef', value: 100, suffix: '', unit: 'problems solved' },
  ],

  certifications: [
    { title: 'Mastering Data Structures and Algorithm using C and C++', issuer: 'Udemy', year: '2026' },
    { title: 'DataStructures using C', issuer: 'SkillRack', year: '2026' },
    { title: 'Project in C programming - Employee Management System', issuer: 'Infosys', year: '2025' },
    { title: 'Joy of Computing using python', issuer: 'NPTEL', year: '2026' },
    { title: 'Certifications for the Completion of C Training', issuer: 'Edu pyramids', year: '2025' },
  ],

  contact: {
    name: 'Dhanushree M',
    email: 'dhanushree.m2025aiml@sece.ac.in',
    linkedin: LINKEDIN_URL,
    github: GITHUB_URL,
  },
};
