// Single source of truth for personal details. Everything here is taken from the résumé (Dec 2026).
export const profile = {
  name: "Shaikh Mohammed Sahil",
  shortName: "Sahil",
  role: "Full-Stack Developer",
  location: "Udupi, Karnataka, India",
  place: "Udupi, India · IST",
  timezone: "Asia/Kolkata",
  email: "smsahil00971@gmail.com",
  site: "https://smsahil.site",
  links: {
    github: "https://github.com/smsahil47",
    linkedin: "https://www.linkedin.com/in/smsahil47/",
    resume: "/Shaikh_Mohammed_Sahil_Resume.pdf",
  },
  availability: "Open to full-stack roles",
  current: { company: "One Directory", role: "Full Stack Developer" },
} as const;

export type Profile = typeof profile;
