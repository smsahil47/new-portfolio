// Dates, roles and points are from the résumé (Dec 2026).
export interface Role {
  period: string;
  start: string;
  company: string;
  title: string;
  place: string;
  points: string[];
  current?: boolean;
}

export const roles: Role[] = [
  {
    period: "Jun 2026 — Present",
    start: "2026",
    company: "One Directory",
    title: "Full Stack Developer",
    place: "Udupi, Karnataka",
    current: true,
    points: [
      "Develop and maintain responsive websites for clients in the hospitality and tourism industry.",
      "Write reusable components and apply SEO optimisation and server-side rendering with React and Next.js.",
      "Manage client requirements, deployments, domain configuration and production updates.",
    ],
  },
  {
    period: "Dec 2025 — May 2026",
    start: "2025",
    company: "Keianza Technologies",
    title: "Full Stack Software Developer",
    place: "Mangalore, Karnataka",
    points: [
      "Built responsive web application features with React, Next.js, TypeScript and Tailwind CSS.",
      "Implemented venue booking, attraction management, food ordering and cart functionality over REST APIs.",
      "Contributed to backend services, admin dashboards and debugging within a monorepo architecture.",
    ],
  },
];

export const education = {
  period: "Oct 2021 — Jun 2025",
  school: "Yenepoya Institute of Technology",
  degree: "Bachelor of Engineering, Computer Science",
  place: "Mangalore, Karnataka",
  extras: [
    "CGPA 7.86",
    "Certifications in Cyber Crime, UI/UX Design, Web Development and App Development",
    "Workshops on Android development, cybersecurity & ethical hacking, and embedded systems & IoT",
    "Attended AI Developer Day at Microsoft, Bengaluru",
  ],
};
