export const CONTACT = {
  email: "aswin.swag19@gmail.com",
  whatsapp: {
    number: "73395639994",
    url: "https://wa.me/73395639994?text=Hi%20Aswin%2C%20I%20visited%20your%20portfolio%20and%20would%20like%20to%20discuss%20a%20project.",
  },
};

export const PROJECTS = [
  {
    id: "sensor-trust-lab",
    number: "01",
    title: "Sensor Trust Lab",
    subtitle: "Home Mind AI",
    category: "AI & IoT",
    poster: "/assets/thumbnails/sensor-trust-lab-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/sensor-trust-lab-${n}.jpg`),
    description:
      "Smart-home sensor verification system using trust scores, cross-sensor validation, quarantine and alerts.",
    tags: ["AI", "IoT", "Python", "Intelligent Systems"],
    badge: "Featured",
  },
  {
    id: "system-performance-benchmarking",
    number: "02",
    title: "System Performance Benchmarking",
    subtitle: "Sorting Algorithm Analysis",
    category: "Full-Stack",
    poster: "/assets/thumbnails/benchmarking-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/benchmarking-${n}.jpg`),
    description:
      "Compare Bubble Sort and Insertion Sort using mean, median, mode, variance, standard deviation and execution time.",
    tags: ["React", "FastAPI", "SQLite", "Recharts"],
  },
  {
    id: "elless-international",
    number: "03",
    title: "Elless International Website",
    subtitle: "Interactive Textile Experience",
    category: "Creative Development",
    poster: "/assets/thumbnails/elless-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/elless-${n}.jpg`),
    description:
      "Multi-page textile website concept featuring interactive fabric storytelling, animated visuals, brand information and product experiences.",
    tags: ["React", "Three.js", "GSAP", "Creative Development"],
  },
  {
    id: "anubhav-solutions",
    number: "04",
    title: "Anubhav Solutions Website",
    subtitle: "Digital Agency Website",
    category: "Web Development",
    poster: "/assets/thumbnails/anubhav-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/anubhav-${n}.jpg`),
    description:
      "Digital agency website concept featuring services, interactive 3D elements, animations and conversion-focused design.",
    tags: ["React", "Vite", "Three.js", "GSAP"],
  },
  {
    id: "edge-iiotset-ml",
    number: "05",
    title: "Edge-IIoTset Cybersecurity ML Project",
    subtitle: "Intrusion Classification",
    category: "Machine Learning",
    poster: "/assets/thumbnails/edge-iiot-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/edge-iiot-${n}.jpg`),
    description:
      "Cybersecurity classification on the 1.6 GB Edge-IIoTset dataset, trained in Colab with LightGBM and XGBoost, category_encoders, imbalanced-learn and Optuna tuning to maximize classification accuracy, with Supabase/Postgres integration.",
    tags: ["Colab", "LightGBM", "XGBoost", "Optuna", "Supabase"],
  },
  {
    id: "unigram-learning-platform",
    number: "06",
    title: "Unigram Learning Platform",
    subtitle: "Student + Mentor System",
    category: "AI Platform",
    poster: "/assets/thumbnails/unigram-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/unigram-${n}.jpg`),
    description:
      "Student and mentor learning platform with AI-assisted learning, built on Supabase, Edge Functions and Hugging Face inference.",
    tags: ["Supabase", "Edge Functions", "Hugging Face", "AI-Assisted Learning"],
  },
  {
    id: "elevaite-event-platform",
    number: "07",
    title: "ElevAIte",
    subtitle: "AI Event Platform",
    category: "AI Platform",
    poster: "/assets/thumbnails/elevaite-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/elevaite-${n}.jpg`),
    description:
      "Event-management concept with AI-related features, built with React 19 and Supabase.",
    tags: ["React 19", "Supabase", "NODE_EVENT", "AI Features"],
  },
  {
    id: "turf-booking-app",
    number: "08",
    title: "Turf Booking Application",
    subtitle: "Booking + Payments Demo",
    category: "Web App",
    poster: "/assets/thumbnails/turf-booking-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/turf-booking-${n}.jpg`),
    description:
      "Turf booking application with a booking system, Gmail login and a Stripe demo payment flow.",
    tags: ["Booking System", "Gmail Login", "Stripe Demo"],
  },
  {
    id: "spider-themed-portfolio",
    number: "09",
    title: "Interactive Spider-Themed Portfolio",
    subtitle: "Red-and-Black Web Concept",
    category: "Creative Development",
    poster: "/assets/thumbnails/spider-portfolio-1.jpg",
    thumbs: [1, 2, 3].map((n) => `/assets/thumbnails/spider-portfolio-${n}.jpg`),
    description:
      "Red-and-black interactive web concept featuring spider imagery, hover-based transformations, visual transitions and animated sections.",
    tags: ["React", "Interactive UI", "Animation", "Creative Development"],
  },
];

export const STATS = [
  { value: 25, suffix: "+", label: "Software Projects Built" },
  { value: 10, suffix: "+", label: "Technologies Used" },
  { value: 15, suffix: "+", label: "Services Offered" },
];

export const SERVICES = [
  {
    id: "fullstack",
    title: "Full-Stack Web Applications",
    priceLabel: "Starts from",
    price: "\u20b915,000",
    featured: true,
  },
  {
    id: "ai-apps",
    title: "AI-Powered Apps & Automation",
    priceLabel: "Starts from",
    price: "\u20b910,000",
    featured: false,
  },
  {
    id: "backend",
    title: "Backend APIs & Databases",
    priceLabel: "From \u2013 to",
    price: "\u20b96,000 \u2013 \u20b915,000",
    featured: false,
  },
  {
    id: "websites",
    title: "Business Websites & Landing Pages",
    priceLabel: "From \u2013 to",
    price: "\u20b94,000 \u2013 \u20b912,000",
    featured: false,
  },
  {
    id: "interactive",
    title: "Interactive 3D Web Experiences",
    priceLabel: "From \u2013 to",
    price: "\u20b98,000 \u2013 \u20b920,000",
    featured: false,
  },
];

export const SKILLS = [
  { name: "Full-Stack Development", category: "React \u00b7 JavaScript", level: "Advanced" },
  { name: "Backend APIs", category: "Python \u00b7 FastAPI", level: "Advanced" },
  { name: "Databases", category: "PostgreSQL \u00b7 Supabase \u00b7 SQLite", level: "Proficient" },
  { name: "AI-Powered Applications", category: "AI Integration", level: "Proficient" },
  { name: "Interactive 3D Web", category: "Three.js \u00b7 GSAP", level: "Proficient" },
  { name: "Software Engineering", category: "Algorithms \u00b7 Benchmarking", level: "Proficient" },
];

export const TECH = ["React", "Python", "FastAPI", "PostgreSQL", "Supabase", "Three.js"];
export const FOCUS = ["Full-Stack Development", "Backend Engineering", "AI-Powered Apps"];
