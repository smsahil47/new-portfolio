// Certificates carried over from the previous portfolio (public/certificateN.webp). Titles, issuers
// and dates are transcribed from each certificate image.

export type CertKind = "internship" | "course" | "event";

export interface Cert {
  id: number;
  title: string;
  issuer: string;
  /** Display date, as printed on the certificate. */
  date: string;
  /** For ordering, newest first. */
  sort: string;
  kind: CertKind;
  detail?: string;
  /** Thumbnail size; the full image is /certificate{id}.webp. */
  w: number;
  h: number;
}

export const CERT_KINDS: { id: CertKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "internship", label: "Internships" },
  { id: "course", label: "Courses" },
  { id: "event", label: "Workshops & events" },
];

const spoken = "Spoken Tutorial, IIT Bombay";

export const certifications: Cert[] = (
  [
    { id: 16, title: "Git", issuer: `${spoken} · EduPyramids`, date: "May 2025", sort: "2025-05-30", kind: "course", detail: "Score 86.67%", w: 720, h: 510 },
    { id: 21, title: "Cyber Security & Ethical Hacking", issuer: "TechByHeart (Edubyheart India), Bengaluru", date: "Jan – May 2025", sort: "2025-05-10", kind: "internship", detail: "27 Jan – 10 May 2025", w: 500, h: 720 },
    { id: 20, title: "AI – Data Engineer", issuer: "Inturn Advisors · Skill India / NSDC", date: "Mar 2025", sort: "2025-03-12", kind: "course", detail: "Grade B+", w: 720, h: 502 },
    { id: 15, title: "LaTeX", issuer: spoken, date: "Dec 2024", sort: "2024-12-12", kind: "course", detail: "Score 85%", w: 720, h: 510 },
    { id: 9, title: "Code Meet 2024 — 24-hour hackathon", issuer: "Srinivas University Institute of Engineering & Technology, Mukka", date: "Oct 2024", sort: "2024-10-20", kind: "event", detail: "Participant", w: 720, h: 510 },
    { id: 8, title: "Cyber Security", issuer: "Prodigy InfoTech", date: "Sep 2024", sort: "2024-09-30", kind: "internship", detail: "One-month internship", w: 720, h: 510 },
    { id: 7, title: "Website UI/UX Designing using ChatGPT", issuer: "Simplilearn SkillUp", date: "Aug 2024", sort: "2024-08-17", kind: "course", w: 720, h: 516 },
    { id: 6, title: "UI / UX for Beginners", issuer: "Great Learning Academy", date: "Aug 2024", sort: "2024-08-10", kind: "course", w: 720, h: 496 },
    { id: 14, title: "HTML", issuer: spoken, date: "Jul 2024", sort: "2024-07-23", kind: "course", detail: "Score 80%", w: 720, h: 510 },
    { id: 18, title: "YenTechMania — technical talk", issuer: "National-level technical fest, Yenepoya Institute of Technology", date: "Apr 2024", sort: "2024-04-30", kind: "event", w: 720, h: 518 },
    { id: 13, title: "Python 3.4.3", issuer: spoken, date: "Feb 2024", sort: "2024-02-28", kind: "course", detail: "Score 85%", w: 720, h: 510 },
    { id: 5, title: "Cybersecurity & Ethical Hacking workshop", issuer: "Cybernauts & TechByHeart, Yenepoya Institute of Technology", date: "Feb 2024", sort: "2024-02-15", kind: "event", detail: "Two-day workshop, with an EC-Council certification talk", w: 720, h: 496 },
    { id: 4, title: "Data Science with Python", issuer: "Zephyr Technologies & Solutions, Mangaluru", date: "Oct – Nov 2023", sort: "2023-11-25", kind: "internship", detail: "25 Oct – 25 Nov 2023", w: 514, h: 720 },
    { id: 12, title: "Java", issuer: spoken, date: "Aug 2023", sort: "2023-08-31", kind: "course", detail: "Score 70%", w: 720, h: 510 },
    { id: 10, title: "C", issuer: spoken, date: "Mar 2023", sort: "2023-03-27", kind: "course", detail: "Score 80%", w: 720, h: 510 },
    { id: 11, title: "C++", issuer: spoken, date: "Mar 2023", sort: "2023-03-26", kind: "course", detail: "Score 77.5%", w: 720, h: 510 },
    { id: 19, title: "Embedded System Design with IoT", issuer: "YIT Embedded Club, Yenepoya Institute of Technology", date: "Mar 2023", sort: "2023-03-25", kind: "event", detail: "Three-day workshop", w: 720, h: 496 },
    { id: 2, title: "Python for Data Science", issuer: "IBM", date: "Feb 2023", sort: "2023-02-17", kind: "course", detail: "Digital badge, verified on Credly", w: 720, h: 558 },
    { id: 1, title: "Python 101 for Data Science", issuer: "Cognitive Class · IBM Developer Skills Network", date: "Feb 2023", sort: "2023-02-16", kind: "course", w: 496, h: 720 },
    { id: 3, title: "Android App Development", issuer: "Genesis, Bengaluru", date: "Oct 2022", sort: "2022-10-29", kind: "internship", detail: "11 – 29 Oct 2022", w: 720, h: 504 },
    { id: 17, title: "Vigyan Sarvatra Pujyate", issuer: "Ministry of Culture & Vigyan Prasar, Pilikula Regional Science Centre", date: "Feb 2022", sort: "2022-02-28", kind: "event", detail: "Science & technology festival", w: 720, h: 518 },
  ] satisfies Cert[]
).sort((a, b) => b.sort.localeCompare(a.sort));
