export type PortfolioProject = {
  id: string;
  title: string;
  number: string;
  arcana: string;
  category: string;
  year: string;
  summary: string;
  role: string;
  stack: string[];
  contribution: string;
  cover: { src: string; alt: string };
  images: { src: string; alt: string }[];
  links: { label: string; href: string }[];
};

export const profile = {
  name: "Lee Wai Yee",
  email: "wwaiyyee@gmail.com",
  github: "https://github.com/wwaiyyee",
  linkedin: "https://www.linkedin.com/in/lee-wai-yee/",
  location: "Kuala Lumpur / Petaling Jaya, Malaysia",
  degree: "Bachelor of Computer Science (Artificial Intelligence)",
  university: "Taylor’s University",
  graduation: "2026",
  honours: "First Class Honours",
  cgpa: "3.78 / 4.00",
  availability: "Available from November 2026",
};

export const readingCopy = {
  hero: {
    role: "AI graduate / aspiring software engineer",
    lines: ["Wai Yee — I look for the pattern,", "then build something from it."],
  },
  introduction: {
    text: "I look for patterns—in data, in a tarot spread, through a camera lens. I’m an AI graduate and aspiring software engineer. My favourite part is making sense of a messy problem, then building something useful.",
    note: "a little observation. a lot of iteration.",
  },
  work: ["From “what if”", "to “it works”."],
  perspectives: {
    kicker: "three ways I approach a problem",
    lines: ["Find the pattern.", "Build the system.", "Change the perspective."],
    note: "AI to spot the signal. Software to make it useful. Perspective to ask a better question.",
  },
  about: {
    kicker: "beyond the work",
    title: "More than what I build.",
    text: "I’m a First Class AI graduate from Taylor’s University. At TNG Digital, I worked with the Applied AI team on computer vision and eKYC: teaching models to detect documents and landmarks, then testing and refining what they could see. I’m looking for the next engineering challenge—and a team to build with.",
  },
  connect: {
    kicker: "there’s always another chapter",
    invitation: "Let’s give the next idea somewhere to go.",
  },
} as const;

export const projects: PortfolioProject[] = [
  {
    id: "twinkle", title: "Twinkle", number: "01", arcana: "XVII · The Star",
    category: "Interactive learning / 3D", year: "2025",
    summary: "A playful 3D learning space for neurodiverse children, bringing storytelling, voice, and conversational AI into one world.",
    role: "Creative technology & frontend development",
    stack: ["React", "Three.js", "WebGL", "Figma"],
    contribution: "Exploring how accessible interfaces, 3D interaction, and visual feedback can make learning more engaging. Built as a collaborative hackathon prototype.",
    cover: { src: "/twinkle/twinkle-landing.png", alt: "Twinkle learning platform landing page" },
    images: [
      { src: "/twinkle/twinkle-room.png", alt: "Twinkle’s interactive 3D learning room" },
      { src: "/twinkle/twinkle-landing.png", alt: "Twinkle learning platform introduction" },
      { src: "/twinkle/twinkle-book.png", alt: "Twinkle’s illustrated vocabulary storybook" },
    ],
    links: [
      { label: "Explore prototype", href: "https://cursorhack-twinkle.vercel.app" },
      { label: "Watch demo", href: "https://www.youtube.com/watch?v=sECy8B561VM" },
    ],
  },
  {
    id: "intellibox", title: "IntelliBox", number: "02", arcana: "I · The Magician",
    category: "AI agents / Workflow automation", year: "2025",
    summary: "An AI agent workspace that brings multi-model tools, conversational workflows, and an agent marketplace together.",
    role: "UI/UX design",
    stack: ["AI agents", "Workflow automation", "Figma"],
    contribution: "Designing clear interaction flows for coordinating AI agents, from a unified chat workspace to discovering tools in the marketplace.",
    cover: { src: "/intellibox/intellibox-landing.png", alt: "IntelliBox landing page" },
    images: [
      { src: "/intellibox/intellibox-chat.png", alt: "IntelliBox’s multi-agent chat workspace" },
      { src: "/intellibox/intellibox-landing.png", alt: "IntelliBox introduction and agent workspace" },
      { src: "/intellibox/intellibox-marketplace.png", alt: "IntelliBox agent marketplace interface" },
    ],
    links: [{ label: "View repository", href: "https://github.com/Jay-366/techtrove2.0" }],
  },
  {
    id: "dopews-my", title: "DOPEWS-MY", number: "03", arcana: "X · Wheel of Fortune",
    category: "Applied machine learning / Data", year: "2026",
    summary: "A data-driven dashboard for exploring dengue outbreak risk in Malaysia through forecasts, hotspot maps, and public information.",
    role: "UI/UX design & frontend development",
    stack: ["React", "Python", "Scikit-learn", "Node.js", "MongoDB"],
    contribution: "Turning forecast and environmental data into readable interfaces, with a focus on geographic exploration and making complex risk information easier to understand.",
    cover: { src: "/dopews-my/DOPEWS-landing.png", alt: "DOPEWS-MY dengue prediction platform landing page" },
    images: [
      { src: "/dopews-my/DOPEWS-heatmap.png", alt: "DOPEWS-MY geographic dengue hotspot dashboard" },
      { src: "/dopews-my/DOPEWS-landing.png", alt: "DOPEWS-MY dengue prediction platform homepage" },
      { src: "/dopews-my/DOPEWS-education.png", alt: "DOPEWS-MY public dengue awareness interface" },
    ],
    links: [{ label: "View repository", href: "https://github.com/Cedctf/fyp" }],
  },
  {
    id: "intellitrade", title: "IntelliTrade", number: "04", arcana: "XXI · The World",
    category: "AI marketplace / Web3", year: "2025",
    summary: "A decentralized AI-agent marketplace connecting agent discovery, direct chat, ownership, and cross-chain payments.",
    role: "UI/UX design",
    stack: ["AI agents", "Web3", "IPFS", "Figma"],
    contribution: "Designing the experience of discovering, subscribing to, and interacting with AI agents across a connected marketplace.",
    cover: { src: "/intellibox/intellibox-landing.png", alt: "IntelliBox landing page selected as the IntelliTrade preview" },
    images: [
      { src: "/intellitrade/intellitrade-marketplace.jpeg", alt: "IntelliTrade AI-agent marketplace" },
      { src: "/intellitrade/intellitrade-landing.jpeg", alt: "IntelliTrade decentralized marketplace homepage" },
      { src: "/intellitrade/intellitrade-chat.png", alt: "IntelliTrade direct agent conversation interface" },
    ],
    links: [
      { label: "Explore prototype", href: "https://intellitrade-theta.vercel.app/" },
      { label: "View showcase", href: "https://ethglobal.com/showcase/intellitrade-a31dd" },
    ],
  },
  {
    id: "ethclbet", title: "ETHCLBET", number: "05", arcana: "A connected perspective",
    category: "Web3 / Prediction markets", year: "2025",
    summary: "A prediction-market aggregation project that brings cross-platform markets and probability comparisons into one interface.",
    role: "Collaborative hackathon project",
    stack: ["Web3", "Blockchain", "Market aggregation"],
    contribution: "Exploring how information from separate prediction platforms can be brought together into a readable, connected experience.",
    cover: { src: "/ethclbet/ethclbet-landing.png", alt: "ETHCLBET prediction market landing page" },
    images: [
      { src: "/ethclbet/ethclbet-landing.png", alt: "ETHCLBET prediction market aggregation platform" },
      { src: "/ethclbet/ethclbet-market.png", alt: "ETHCLBET market comparison interface" },
    ],
    links: [{ label: "View repository", href: "https://github.com/cedctf/ethclbet" }],
  },
  {
    id: "realytic", title: "Realytic", number: "06", arcana: "A closer look",
    category: "Multimodal AI / Media verification", year: "2026",
    summary: "Multimodal deepfake and fraud detection across images, video, and audio, with risk assessment.",
    role: "VHack 2026 hackathon project",
    stack: ["Multimodal AI", "Image, video & audio analysis"],
    contribution: "Created for VHack 2026, where the project placed fifth. The project brings media verification and risk assessment into one interface.",
    cover: { src: "/realytic/realytic-upload.png", alt: "Realytic media upload interface" },
    images: [{ src: "/realytic/realytic-upload.png", alt: "Realytic media upload interface" }],
    links: [{ label: "View repository", href: "https://github.com/wwaiyyee/vhack" }],
  },
];

export const chapters = [
  {
    id: "builder", label: "The Maker", subtitle: "From a question to a working system.",
    text: "A good prototype starts a conversation. I like following it into the details: how the model behaves, how the backend fits together, and what makes the whole thing dependable. Computer vision, LLMs, AI agents, and software engineering give me plenty of questions to keep working on.",
  },
  {
    id: "reader", label: "The Reader", subtitle: "Another way to read the patterns.",
    text: "Tarot makes room for a different kind of question. A spread brings images, symbols, and stories into focus; I enjoy the pause it creates to reflect, notice connections, and consider another possibility.",
  },
  {
    id: "wanderer", label: "The Wanderer", subtitle: "A wider world. A closer look.",
    text: "A new place changes what I notice. A camera gives me a reason to stay with it—the light, the quiet detail, the story just outside the frame. Travel and photography remind me how much there is to see when I stop assuming I already know.",
  },
] as const;

export const interests = ["Computer vision", "LLMs & AI agents", "Backend systems", "AI automation", "Software engineering"];

export function findProject(id: string | null) {
  const aliases: Record<string, string> = { dopews: "dopews-my", "01": "dopews-my", "02": "twinkle", "03": "intellitrade", "04": "intellibox" };
  return projects.find((project) => project.id === (id ? aliases[id] ?? id : ""));
}
