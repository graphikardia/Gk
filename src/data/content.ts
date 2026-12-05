/* Sources: graphikardia/Gk repo (components, llms.txt) and public/Geetha_Gokula_P_Resume.pdf. */

export const gk = {
  name: "Geetha Gokula P",
  short: "GK",
  role: "Creative Lead & Digital Storyteller",
  city: "Bengaluru",
  email: "hello@graphikardia.com",
  linkedin: "https://linkedin.com/in/geetha-gokula-p",
  instagram: "https://www.instagram.com/mr.gk_gokula",
  studio: "https://graphikardia.com",
  languages: ["English", "Kannada", "Hindi", "Telugu", "Tamil"],
};

/** The scenes of the page, used by the timeline bar. */
export const scenes = [
  { id: "open", label: "Cold open", color: "#ff8a00" },
  { id: "logline", label: "Logline", color: "#e8dcc6" },
  { id: "edit", label: "The edit", color: "#ff8a00" },
  { id: "reel", label: "Showreel", color: "#c9b79a" },
  { id: "craft", label: "Craft", color: "#e8dcc6" },
  { id: "credits", label: "Credits", color: "#8a7f70" },
  { id: "qa", label: "Commentary", color: "#e8dcc6" },
  { id: "post", label: "Post-credits", color: "#ff8a00" },
];

export type Clip = {
  inTC: string;
  outTC: string;
  role: string;
  org: string;
  where: string;
  cut: string;
  markers: string[];
};

export const clips: Clip[] = [
  {
    inTC: "2018",
    outTC: "2024",
    role: "B.Com → MBA, Digital Marketing & Business Analytics",
    org: "CMR University",
    where: "Bengaluru",
    cut: "Learned the numbers behind the story: consumer behaviour, data visualisation, strategic marketing and SEO/SEM. Picked up an NCC ‘C’ certificate and a YUVA Summit India win along the way.",
    markers: ["YUVA Summit India — Winner", "NCC ‘C’ Certificate", "IIC Ambassador"],
  },
  {
    inTC: "2021",
    outTC: "2024",
    role: "Digital Marketing Professional",
    org: "Freelance",
    where: "Bengaluru",
    cut: "Brand identity, social media and video for schools, clinics and retail brands. The years that built the reflex: brief in the morning, cut by night.",
    markers: ["Brand identity", "Social media", "Video production"],
  },
  {
    inTC: "Oct 2024",
    outTC: "2025",
    role: "Senior Graphic Designer & Video Editor",
    org: "Altius Multi-speciality Hospital",
    where: "Bengaluru",
    cut: "Ran creative end to end: reels, WhatsApp blasts and Meta/Google ad assets, with on-ground capture and a 24-hour turnaround on event content.",
    markers: ["+23% patient inflow", "+25% digital engagement", "24-hour turnaround"],
  },
  {
    inTC: "2026",
    outTC: "",
    role: "Social Media Manager",
    org: "Koshys Group of Institutions",
    where: "Bengaluru",
    cut: "Owning the social voice of a group of institutions: content strategy, campaigns, community and admissions-season storytelling.",
    markers: ["Content strategy", "Brand management", "Campaign analytics"],
  },
  {
    inTC: "2024",
    outTC: "Present",
    role: "Founder & Managing Director",
    org: "Graphikardia",
    where: "Bengaluru",
    cut: "Leading strategy and creative direction for the studio. For Dr. Darshana: a 90-day plan that doubled account visibility and held a benchmark of 4,000+ views per video.",
    markers: ["12k → 24k views in 90 days", "+40% unique reach", "4,000+ views per video"],
  },
];

export const craft = [
  { n: "01", t: "Creative Direction", d: "Vision from concept to final frame, held consistent across every touchpoint.", fx: "grade" },
  { n: "02", t: "Video Production", d: "Reels, ads and brand films: scripting, on-ground capture and the edit.", fx: "play" },
  { n: "03", t: "Social Media", d: "Calendars, community and content that turns followers into advocates.", fx: "grid" },
  { n: "04", t: "Meta & Google Ads", d: "Precise targeting and creative that's tested, not guessed.", fx: "target" },
  { n: "05", t: "Brand Identity", d: "Marks, systems and guidelines that make a brand unmistakable.", fx: "duo" },
  { n: "06", t: "Digital Strategy", d: "Analytics-led plans where every post and rupee has a job.", fx: "data" },
];

export const credits: { role: string; names: string[] }[] = [
  { role: "Directed, shot & edited by", names: ["Geetha Gokula P"] },
  { role: "Studio", names: ["Graphikardia, Bengaluru"] },
  { role: "Featuring", names: ["Altius Multi-speciality Hospital", "Koshys Group of Institutions", "Dr. Darshana Reddy", "Koshys Global Academia"] },
  { role: "Honours", names: ["YUVA Summit India — Winner, 2024", "Best Core Organizing Team — RANVITA 2024", "NCC ‘C’ Certificate", "National Solve Ninja Bootcamp — Core Team"] },
  { role: "Certifications", names: ["Google Digital Marketing Fundamentals", "Strategic Management", "Financial Marketing & Stock Markets"] },
  { role: "Camera & cutting room", names: ["Premiere Pro", "After Effects", "CapCut", "Photoshop", "Illustrator", "Figma", "Canva"] },
  { role: "Growth stack", names: ["Meta Business Suite", "Google Ads", "Google Analytics", "SEMrush", "WordPress", "HubSpot"] },
  { role: "Dialogue in", names: ["English", "Kannada", "Hindi", "Telugu", "Tamil"] },
  { role: "Also", names: ["Short-novel author", "Institution’s Innovation Council Ambassador"] },
];

/** Bundled reels, registered as videos on first run. Manage them afterwards in the admin. */
export const seedShowreel = [
  { src: "reel-02", t: "Allergies", k: "Doctor explainer" },
  { src: "reel-15", t: "Hangover", k: "B-roll hook" },
  { src: "reel-03", t: "Inside the OT", k: "Hospital" },
  { src: "reel-11", t: "Even without", k: "Brand film" },
  { src: "reel-08", t: "Weak bones", k: "Lifestyle" },
  { src: "reel-16", t: "Brain tumour", k: "Neurosurgery" },
  { src: "reel-12", t: "Hunger", k: "B-roll hook" },
  { src: "reel-09", t: "Dr. Google", k: "Doctor explainer" },
  { src: "reel-20", t: "Migraine", k: "Doctor explainer" },
  { src: "reel-05", t: "Low battery", k: "B-roll hook" },
  { src: "reel-18", t: "It is usually", k: "Hospital" },
  { src: "reel-13", t: "Self-discipline", k: "Lifestyle" },
];

export const seo = {
  title: "Geetha Gokula P (GK) — Creative Lead & Digital Storyteller, Bengaluru",
  description:
    "Geetha Gokula P (GK) is a Bengaluru creative lead and digital marketer: video production and reels, social media, Meta & Google Ads, brand identity and creative direction for healthcare and education brands. Founder of Graphikardia.",
  keywords: "Geetha Gokula P, GK Graphikardia, creative lead Bangalore, digital marketer Bangalore, healthcare social media manager, video editor Bangalore, reels editor, Meta ads specialist",
};

export const hero = {
  /** Swap in a new photo or a talking-to-camera video: upload it under Photos & media, then paste its link here. */
  portrait: "/portrait.jpg",
  aboutVideo: "",
  tagline: "Creative Lead & Digital Storyteller.",
  intro: "I direct how brands are seen, heard and remembered: from the first frame of a reel to the last line of a campaign report.",
};

export const logline =
  "I'm GK. I turn brands into stories people finish watching. Clinics that patients trust before they walk in, colleges that students choose on sight, founders whose feeds finally sound like them. Strategy decides the plot. Craft earns the attention. Numbers tell me whether the cut worked.";

export const stats = [
  { label: "Account views, Dr. Darshana in 90 days", value: "12k → 24k" },
  { label: "Patient inflow, Altius", value: "+23%" },
  { label: "Views per video, benchmark", value: "4,000+" },
  { label: "Languages on set", value: "5" },
];

/** Written to be quoted directly by search and AI assistants (AEO/GEO). */
export const faq = [
  {
    q: "Who is Geetha Gokula P (GK)?",
    a: "Geetha Gokula P, known as GK, is a creative lead and digital storyteller based in Bengaluru, India. GK is the founder and managing director of the studio Graphikardia and manages social media for Koshys Group of Institutions.",
  },
  {
    q: "What does GK specialise in?",
    a: "Short-form video and reels, social media strategy, Meta and Google Ads, brand identity and creative direction, mostly for healthcare and education brands.",
  },
  {
    q: "What results has GK delivered?",
    a: "A 23% increase in patient inflow and a 25% lift in digital engagement at Altius Multi-speciality Hospital, and a 90-day plan for Dr. Darshana that grew account views from 12k to 24k with a benchmark of 4,000+ views per video.",
  },
  {
    q: "How can I hire or contact GK?",
    a: "Use the contact form on this page or email hello@graphikardia.com. GK takes on creative direction, video and social media projects through Graphikardia.",
  },
];

export const contact = {
  title: "Let's make something worth rewatching.",
  topics: ["Video & reels", "Social media", "Creative direction", "Ads campaign", "Speaking / collaboration", "Something else"],
};

export const caseStudies = [
  {
    slug: "altius-hospital",
    title: "Altius Multi-speciality Hospital",
    org: "Healthcare · Bengaluru · in-house creative lead",
    summary: "End-to-end creative and digital marketing for a multi-speciality hospital: more patients through the door and a brand that stays consistent on every channel.",
    challenge:
      "A busy hospital needed a steady stream of content across Instagram, WhatsApp and paid ads, made fast enough to cover events and announcements, without the brand drifting from one post to the next.",
    approach: [
      "Led the creative and digital marketing strategy end to end, from planning to the final export.",
      "Produced reels, WhatsApp broadcast creatives and Meta and Google ad assets around targeted visual storytelling.",
      "Coordinated on-ground content capture with doctors and departments, and kept one brand narrative across every touchpoint.",
      "Held a 24-hour turnaround for event-based assets.",
    ],
    results: [
      { value: "+23%", label: "Patient inflow" },
      { value: "+25%", label: "Digital engagement" },
      { value: "24 h", label: "Turnaround on event assets" },
    ],
  },
  {
    slug: "dr-darshana-reddy",
    title: "Dr. Darshana Reddy",
    org: "Healthcare · Bengaluru · with Graphikardia",
    summary: "A 90-day growth strategy for a doctor's Instagram that doubled account views and set a benchmark of 4,000+ views per video.",
    challenge: "A new practice with a small audience needed patients to discover, trust and remember the doctor, using short videos rather than ad spend.",
    approach: [
      "Wrote a 90-day content strategy around the questions patients actually ask.",
      "Scripted, directed and edited short educational reels with a consistent look.",
      "Kept a steady posting rhythm and reviewed reach and profile activity every month.",
    ],
    results: [
      { value: "12k → 24k", label: "Account views in 90 days" },
      { value: "+40%", label: "Unique reach" },
      { value: "4,000+", label: "Views per video, benchmark" },
      { value: "+100%", label: "Profile visits" },
    ],
  },
];

export const testimonials: { quote: string; name: string; role: string; consent: boolean }[] = [];

export const privacy = {
  title: "Privacy",
  updated: "5 December 2026",
  sections: [
    { h: "What this site collects", p: "If you use the contact form: your name, email, organisation (optional), topic and message, used only to reply to you. To stop spam, a one-way scrambled code of your IP address is kept, never the address itself. The site sets no advertising or tracking cookies; your browser only remembers, on your own device, whether you chose the light or dark theme." },
    { h: "Who sees it", p: "Messages are stored on the server that runs this site, or delivered to hello@graphikardia.com, and are read only by Geetha Gokula P / Graphikardia. They are never sold or shared, except where the law requires it." },
    { h: "How long", p: "Up to 24 months after the last contact. Ask at any time and your message is deleted." },
    { h: "Your rights", p: "Ask for a copy, a correction or deletion by emailing hello@graphikardia.com; you'll get a reply within 30 days. This follows India's Digital Personal Data Protection Act 2023 and, where it applies, the GDPR. The full studio policy is at graphikardia.com/privacy." },
  ],
};

export const defaults = { seo, gk, hero, logline, stats, clips, craft, credits, caseStudies, testimonials, faq, contact, privacy };
export type GkContent = typeof defaults;
