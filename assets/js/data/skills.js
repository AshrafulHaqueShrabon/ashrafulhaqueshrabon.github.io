// How a skill name in content/2-skills.md becomes a logo.
//
//   1. Your own icon:  "- Overleaf (icon: overleaf.png)"  -> content/images/overleaf.png
//   2. A logo that ships with the site (assets/icons/skills/...)
//   3. The Devicon library (150+ tech logos), tried automatically by name
//   4. A neat monogram tile (e.g. "QC" for Quantum Computing)
//
// You never need to edit this file, but you *can* add aliases here if a logo
// doesn't show up for a name you like to use.

// Logos in assets/icons/skills: Devicon (MIT), Simple Icons (CC0, Duolingo), Lobe Icons
// (MIT, Codex and Gemini CLI) and Lucide (ISC, the field icons). Linux and SQL were drawn for this site.
const LOCAL_DIR = 'assets/icons/skills/';
const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@v2.18.0/icons';

// name -> [file in assets/icons/skills, brand colour, aliases...]
const LOCAL = {
  c: ['c.svg', '#659ad3', 'c language', 'ansi c', 'c lang', 'c programming'],
  cplusplus: ['cplusplus.svg', '#00599c', 'c++', 'cpp', 'c plus plus'],
  python: ['python.svg', '#3776ab', 'python3', 'py'],
  java: ['java.svg', '#f89820'],
  html5: ['html5.svg', '#e34f26', 'html'],
  css3: ['css3.svg', '#1572b6', 'css'],
  javascript: ['javascript.svg', '#f0d300', 'js', 'ecmascript', 'java script'],
  git: ['git.svg', '#f05032'],
  github: ['github.svg', '#8250df', 'git hub'],
  vscode: ['vscode.svg', '#007acc', 'vs code', 'visual studio code', 'vsc'],
  blender: ['blender.svg', '#f5792a', 'blender 3d'],
  claude: ['claude.svg', '#d97757', 'claude code', 'claude ai', 'anthropic'],
  sql: ['sql.svg', '#2563c9', 'structured query language'],
  codex: ['codex.svg', '#7a9dff', 'openai codex', 'codex cli'],
  'gemini-cli': ['gemini-cli.svg', '#207cfe', 'gemini cli', 'google gemini cli'],
  linux: ['linux.svg', '#f8b21b', 'gnu linux', 'gnu/linux'],
  mysql: ['mysql.svg', '#00758f', 'my sql'],
  docker: ['docker.svg', '#2496ed'],
  vercel: ['vercel.svg', '#a3a3a3'],
  jupyter: ['jupyter.svg', '#f37626', 'jupyter notebook', 'jupyter notebooks', 'jupyterlab', 'jupyter lab', 'ipython'],
  figma: ['figma.svg', '#a259ff'],
  duolingo: ['duolingo.svg', '#58cc02'],

  // Fields / research areas (gradient line icons)
  'machine-learning': ['machine-learning.svg', '#8b5cf6', 'ml', 'machine learning', 'reinforcement learning', 'rl'],
  'artificial-intelligence': ['artificial-intelligence.svg', '#f472b6', 'ai', 'artificial intelligence', 'generative ai', 'gen ai', 'genai', 'llm', 'llms', 'large language models'],
  'deep-learning': ['deep-learning.svg', '#6366f1', 'dl', 'deep learning', 'neural networks', 'neural network'],
  'computer-vision': ['computer-vision.svg', '#14b8a6', 'cv', 'computer vision', 'image processing'],
  'natural-language-processing': ['natural-language-processing.svg', '#a855f7', 'nlp', 'natural language processing', 'computational linguistics'],
  'data-science': ['data-science.svg', '#22c55e', 'data science', 'data analysis', 'data analytics', 'data mining', 'big data'],
  robotics: ['robotics.svg', '#0ea5e9', 'robot', 'robots'],
  research: ['research.svg', '#10b981', 'academic research', 'scientific research'],
  cybersecurity: ['cybersecurity.svg', '#0ea5e9', 'cyber security', 'security', 'information security', 'infosec', 'network security'],
  'competitive-programming': ['competitive-programming.svg', '#f59e0b', 'competitive programming', 'cp', 'problem solving', 'icpc'],
  'computer-architecture': ['computer-architecture.svg', '#6366f1', 'computer architecture', 'embedded systems', 'embedded', 'hardware', 'iot', 'internet of things', 'vlsi'],
  'quantum-computing': ['quantum-computing.svg', '#06b6d4', 'quantum computing', 'quantum', 'physics'],
  bioinformatics: ['bioinformatics.svg', '#ec4899', 'computational biology', 'genomics'],
  'web-development': ['web-development.svg', '#3b82f6', 'web development', 'web dev', 'frontend', 'front end', 'backend', 'back end', 'full stack', 'fullstack'],
  'software-engineering': ['software-engineering.svg', '#6366f1', 'software engineering', 'software development', 'programming'],
  'ui-ux-design': ['ui-ux-design.svg', '#f43f5e', 'ui ux', 'ui/ux', 'ux', 'ui', 'design', 'graphic design', 'product design'],
  databases: ['databases.svg', '#0ea5e9', 'database', 'database systems', 'dbms'],
  'cloud-computing': ['cloud-computing.svg', '#38bdf8', 'cloud computing', 'cloud', 'devops', 'distributed systems'],
  'mobile-development': ['mobile-development.svg', '#8b5cf6', 'mobile development', 'app development', 'android development', 'ios development'],
  'game-development': ['game-development.svg', '#a855f7', 'game development', 'gamedev', 'game dev', 'game design'],
  mathematics: ['mathematics.svg', '#f59e0b', 'math', 'maths', 'statistics', 'linear algebra', 'probability'],
  algorithms: ['algorithms.svg', '#6366f1', 'data structures', 'dsa', 'data structures and algorithms', 'algorithm design'],
};

// Devicon folder names that differ from the plain name
const DEVICON_ALIASES = {
  node: 'nodejs', aws: 'amazonwebservices', gcp: 'googlecloud', googlecloudplatform: 'googlecloud',
  microsoftazure: 'azure', sklearn: 'scikitlearn', tf: 'tensorflow', postgres: 'postgresql',
  mongo: 'mongodb', k8s: 'kubernetes', net: 'dotnetcore', dotnet: 'dotnetcore', vue: 'vuejs',
  reactjs: 'react', reactnative: 'react', unreal: 'unrealengine', colab: 'googlecolab',
  jupyternotebook: 'jupyter', jupyterlab: 'jupyter', shell: 'bash', shellscript: 'bash',
  golang: 'go', windows: 'windows11', intellijidea: 'intellij', adobephotoshop: 'photoshop',
  adobeillustrator: 'illustrator', premiere: 'premierepro', adobepremiere: 'premierepro',
  adobeaftereffects: 'aftereffects', unity3d: 'unity', conda: 'anaconda', tailwind: 'tailwindcss',
  scss: 'sass', ts: 'typescript', springboot: 'spring', expressjs: 'express', d3: 'd3js',
  macos: 'apple', ios: 'apple', rpi: 'raspberrypi', raspberry: 'raspberrypi', mssql: 'microsoftsqlserver',
  sqlserver: 'microsoftsqlserver', visualstudio: 'visualstudio', androidsdk: 'android',
};

export const normSkill = (s) =>
  String(s || '').toLowerCase().replace(/\+/g, 'plus').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');

// Mostly-black logos are shown inverted in dark mode; dim ones are brightened.
const DARK_LOGOS = new Set(['github', 'vercel']);
const DIM_LOGOS = new Set(['mysql']);

const LOOKUP = new Map();
for (const [key, [file, color, ...aliases]] of Object.entries(LOCAL)) {
  const entry = { src: LOCAL_DIR + file, color, dark: DARK_LOGOS.has(key), dim: DIM_LOGOS.has(key) };
  LOOKUP.set(normSkill(key), entry);
  for (const a of aliases) LOOKUP.set(normSkill(a), entry);
}

/**
 * @returns {{ sources: string[], color: string|null, dark?: boolean, dim?: boolean }}
 *   sources: image URLs to try in order (empty -> show a monogram)
 */
export function resolveSkillIcon(name, customIcon, resolveAsset) {
  if (customIcon) {
    const v = customIcon.trim();
    // An emoji typed instead of a file name, e.g. "(icon: " followed by an emoji and ")"
    if (!/[./]/.test(v) && /\p{Extended_Pictographic}/u.test(v)) return { sources: [], emoji: v, color: null };
    return { sources: [resolveAsset ? resolveAsset(v) : v], color: null };
  }
  const n = normSkill(name);
  const local = LOOKUP.get(n);
  if (local) return { sources: [local.src], color: local.color, dark: local.dark, dim: local.dim };
  if (!n) return { sources: [], color: null };
  const slug = DEVICON_ALIASES[n] || n;
  return {
    sources: [`${DEVICON}/${slug}/${slug}-original.svg`, `${DEVICON}/${slug}/${slug}-plain.svg`],
    color: null,
  };
}

/** Optional pretty icon for each category heading (by name). */
export function categoryIcon(title) {
  const t = String(title || '').toLowerCase();
  if (/lang/.test(t)) return 'code';
  if (/tool|software|platform|framework|librar/.test(t)) return 'wrench';
  if (/field|interest|area|research|domain|topic/.test(t)) return 'compass';
  return 'sparkle';
}
