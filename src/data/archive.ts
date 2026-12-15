// Earlier projects, carried over from the previous portfolio (its Firestore "projects" collection).
// Copy is condensed from those entries; nothing is added. No dates are given because none were recorded.
// Placeholder demo links ("yourprojectdemo.com") and profile-only GitHub links were dropped; the one
// repository linked below was checked to exist. Two entries used generated illustrations rather than
// screenshots, so they have no image here.

export type ArchiveKind = "web" | "ml" | "systems" | "graphics" | "design";

export interface ArchiveProject {
  slug: string;
  title: string;
  kind: ArchiveKind;
  summary: string;
  features: string[];
  stack: string[];
  /** Real screenshot or diagram from the project. */
  image?: { src: string; w: number; h: number; caption?: string };
  /** Short label for the generated tile when there is no image. */
  mark?: string;
  repo?: string;
  note?: string;
}

export const ARCHIVE_KINDS: { id: ArchiveKind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "web", label: "Web apps" },
  { id: "ml", label: "ML & security" },
  { id: "systems", label: "IoT & embedded" },
  { id: "graphics", label: "Graphics" },
  { id: "design", label: "UI design" },
];

export const archive: ArchiveProject[] = [
  {
    slug: "honeypot",
    title: "Next-Gen Honeypot System",
    kind: "ml",
    summary:
      "A Dionaea honeypot emulates vulnerable services to capture attacker activity. Logs are aggregated in real time and classified by an XGBoost model, with a PyQt5 interface for analysis.",
    features: [
      "Captures malicious activity with a service-based Dionaea honeypot",
      "Aggregates and processes logs in real time",
      "Classifies attack types with an XGBoost model",
      "GUI for real-time log analysis and attack visualisation",
    ],
    stack: ["Python", "Dionaea", "XGBoost", "PyQt5", "Linux"],
    mark: "honeypot://logs",
  },
  {
    slug: "object-detection",
    title: "Object Detection with OpenCV",
    kind: "ml",
    summary:
      "Real-time detection using a pre-trained MobileNet SSD loaded through OpenCV's dnn module. Each frame is classified and localised in a single pass, with labelled boxes drawn on the output.",
    features: [
      "Works on webcam, image and video input",
      "Single-pass classification and localisation (SSD)",
      "Bounding boxes and labels for people, cars and other objects",
    ],
    stack: ["Python", "OpenCV", "MobileNet SSD"],
    image: { src: "/archive/object-detection.webp", w: 797, h: 654 },
    repo: "https://github.com/smsahil47/Object-Recognition-Using-OpenCV",
  },
  {
    slug: "notenest",
    title: "NoteNest",
    kind: "web",
    summary:
      "A notes app in the style of Google Keep, built around accessibility: voice input, high contrast, adjustable type and screen-reader support.",
    features: [
      "Voice recognition and speech-to-text for hands-free notes",
      "High-contrast mode and adjustable font sizes",
      "Screen-reader compatibility",
      "Haptic feedback on interactive actions",
    ],
    stack: ["Python", "Flask", "PostgreSQL", "HTML", "CSS"],
    image: { src: "/archive/notenest.webp", w: 1280, h: 690 },
  },
  {
    slug: "agroculture",
    title: "Agriculture Farm Management System",
    kind: "web",
    summary:
      "A marketplace where farmers list produce and buyers purchase directly, with separate logins for each, a cart, and reference pages on crop trends, fertilisers and research institutes.",
    features: [
      "Farmers upload and manage their products",
      "Buyers add items to a cart and purchase directly from farmers",
      "Separate role-based logins for farmers and buyers",
      "Crop trends, fertiliser and research information, editable by authorised staff",
    ],
    stack: ["PHP", "MySQL", "JavaScript", "HTML", "CSS"],
    image: { src: "/archive/agroculture.webp", w: 1280, h: 584 },
  },
  {
    slug: "keypad-lock",
    title: "Keypad Lock System",
    kind: "systems",
    summary:
      "PIN-based access control: the right code unlocks the door, a wrong one sounds a buzzer. IoT integration adds remote status updates and monitoring.",
    features: [
      "PIN entry on a matrix keypad with LCD feedback",
      "Buzzer alert on an incorrect PIN",
      "Remote monitoring and status updates over IoT",
    ],
    stack: ["Arduino", "Firebase", "IoT"],
    image: { src: "/archive/keypad-lock.webp", w: 947, h: 730, caption: "Circuit layout" },
  },
  {
    slug: "surveillance-cam",
    title: "IoT Surveillance Camera",
    kind: "systems",
    summary:
      "An ESP32-CAM security camera that streams live video, detects motion and can be viewed remotely through a web interface, running continuously without intervention.",
    features: ["Real-time video streaming", "Motion detection", "Remote access through a web interface", "Continuous monitoring"],
    stack: ["ESP32-CAM", "Arduino IDE", "ESP-IDF"],
    mark: "esp32-cam::stream",
  },
  {
    slug: "moon-phases",
    title: "Moon Phases in OpenGL",
    kind: "graphics",
    summary:
      "A texture-mapped 3D Moon that rotates to show its changing phases, rendered with OpenGL and GLUT, with textures loaded through SOIL.",
    features: ["Texture mapping on a 3D sphere", "Continuous rotation through the phases", "Perspective view with smooth animation"],
    stack: ["C++", "OpenGL", "GLUT", "SOIL"],
    image: { src: "/archive/moon-phases.webp", w: 1280, h: 750 },
  },
  {
    slug: "food-menu",
    title: "Animated Food Menu",
    kind: "design",
    summary:
      "A motion study recreated from a concept seen on Instagram: a categorised sidebar, soft gradient background and menu items that slide in one by one.",
    features: ["Sideways slide-in animation for menu items", "Categorised sidebar navigation", "Minimal layout with a soft gradient background"],
    stack: ["Canva"],
    image: { src: "/archive/food-menu.webp", w: 1280, h: 712 },
  },
  {
    slug: "kia-concept",
    title: "Kia Landing Concept",
    kind: "design",
    summary:
      "A personal design exercise: a landing page cycling through Kia models with sliding animations, a navigation bar and a Discover call to action.",
    features: ["Model carousel with sliding animations", "Navigation for Buy, VR Showroom, Kia Connect and dealers", "Diagonal navy and yellow accents"],
    stack: ["Canva"],
    image: { src: "/archive/kia-concept.webp", w: 1280, h: 714 },
    note: "Unofficial concept, not affiliated with Kia.",
  },
  {
    slug: "crocs-concept",
    title: "Crocs Landing Concept",
    kind: "design",
    summary: "A landing page built in Wix Studio with product imagery, hover animations and a Shop Now call to action.",
    features: ["Hover animations on product images", "Home, About, Services and Contact navigation", "Clean, minimal layout"],
    stack: ["Wix Studio"],
    image: { src: "/archive/crocs-concept.webp", w: 1280, h: 534 },
    note: "Unofficial concept, not affiliated with Crocs.",
  },
];
