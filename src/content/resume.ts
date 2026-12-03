// Single source of truth for everything on the site. Taken from the 2026 résumé (PDF).

export type Job = {
  id: string;
  company: string;
  role: string;
  start: string; // YYYY-MM
  end: string | null;
  context: string;
  stack: string[];
  summary: string;
  bullets: string[];
};

export const profile = {
  name: "Gustavo Tomazelli",
  role: "Software Development Engineer in Test",
  company: "Valstro",
  location: "Bournemouth, UK",
  email: "gugatomazelli@gmail.com",
  github: "https://github.com/SomethingCool15",
  linkedin: "https://www.linkedin.com/in/gustavo-tomazelli-198480220",
  // Education year left out until confirmed (the 2026 résumé says 2020, the earlier one said 2022).
  education: "BSc (Hons) Software Engineering, First Class · Bournemouth University",
};

export const jobs: Job[] = [
  {
    id: "valstro",
    company: "Valstro",
    role: "Software Development Engineer in Test",
    start: "2026-03",
    end: null,
    context: "In-house Playwright framework (TestKit) and market-data emulator for an order management system",
    stack: ["TypeScript", "Playwright", "Java", "Grafana", "Loki", "Tempo"],
    summary: "Purely code-driven quality engineering on an order management system, from the framework up to the CI it runs on.",
    bullets: [
      "Engineered new features for TestKit, an in-house TypeScript framework wrapping Playwright, as the OMS grew from the sales-trader flow to the execution-trader flow.",
      "Implemented level 2 market data in the market-data emulator so tests can mock order books, and built its inter-connectivity in Java.",
      "Write end-to-end and API tests in TypeScript with Playwright. No manual testing.",
      "Investigate nightly failures on a support rota under a zero-tolerance policy for flaky tests: either raise the bug or fix the test.",
      "Customised Loki, Tempo and Grafana to monitor test results, and used them to track runner starvation after optimising CI from large to medium runners across 10 parallel shards.",
    ],
  },
  {
    id: "jpmorgan",
    company: "J.P. Morgan",
    role: "Software Engineer II, Test Automation",
    start: "2025-10",
    end: "2026-03",
    context: "Quality engineering for an in-house foreign exchange order management system",
    stack: ["Kotlin", "Cucumber", "Selenium", "SQL"],
    summary: "Test design and automation for an FX order management system, covering amend and cancel, permissions, limits and restricted markets.",
    bullets: [
      "Wrote and executed test cases covering order amend and cancel (including bulk actions), user permissions and visibility, currency pairs, trading limits and approvals, and restricted markets.",
      "Found a defect in newly released bulk order actions: the API cancelled orders one at a time instead of sending the backend a single list, so large batches blew through the ~20-second websocket window. Raised it and worked with the developer on the fix.",
      "Automated the suitable test cases, and only those, with Kotlin and Cucumber, using Selenium for UI and API tests for the services.",
      "Seeded test data with SQL before runs and verified results with it afterwards.",
      "Ran the roughly three-day end-of-sprint regression suite as part of a five-person rota and submitted the results for formal review.",
    ],
  },
  {
    id: "xtract360",
    company: "Xtract360",
    role: "Automation Engineer",
    start: "2024-02",
    end: "2025-04",
    context: "JSON-based Cypress automation for motor-vehicle incident recreation",
    stack: ["JavaScript", "Cypress", "PostgreSQL", "React", "Xray"],
    summary: "Designed a JSON-driven automation system that non-technical colleagues could configure and run themselves.",
    bullets: [
      "Designed and built a dynamic automation system for claim processing: JSON configurations map and fill claim data across the platform, interpreting screen IDs, navigation structures and UI elements.",
      "Let non-technical users configure and run tests without writing code.",
      "Integrated Cypress Cloud into CI/CD with a nightly suite at 4 AM, so bugs surfaced before the working day started.",
      "Took ownership of a backlog of 150+ unsorted tickets and introduced a weekly 30-minute bug bash with product, bringing it down to 88 confirmed tickets.",
      "Implemented Xray in Jira for traceability, built a cross-client Postman collection, and authored the annual test strategy.",
    ],
  },
  {
    id: "serial-affinity",
    company: "Serial Affinity",
    role: "Junior Automation Engineer",
    start: "2022-10",
    end: "2024-02",
    context: "Migration of a JavaScript test suite to TypeScript",
    stack: ["TypeScript", "Cypress", "Azure", "Cucumber", "BrowserStack"],
    summary: "Led the JS → TypeScript migration and brought BDD to the Account team as its sole QA.",
    bullets: [
      "Designed and implemented an API test suite for user account creation and management for Keo, a newly launched company.",
      "Maintained Cypress and BrowserStack daily regressions at 8:30 AM, with reports posted to Slack.",
      "Led the migration of the Cypress specs from JavaScript to TypeScript, and championed Cucumber, authoring all of the Account app's specs in it.",
      "Sole QA representative for the Account team: three-amigos sessions plus automated and manual testing.",
    ],
  },
  {
    id: "tripleplay",
    company: "TriplePlay",
    role: "Junior Development Engineer",
    start: "2021-09",
    end: "2022-10",
    context: "API endpoints and automated tests for IPTV",
    stack: ["JavaScript", "PHP", "Mocha", "Chai", "Karma"],
    summary: "Built APIs, then built a custom test framework for hardware that nothing else would run on.",
    bullets: [
      "Developed and maintained API endpoints for customer and device data retrieval.",
      "Moved into automation for the SP1 IPTV device, a Fedora-based hardware product, ahead of its launch.",
      "Built Mocha into an in-house framework with a custom, readable test interface, because no other framework was compatible with the SP1's hardware.",
      "Automated video and audio playback tests over HDMI and web.",
    ],
  },
];

export const ninja = {
  name: "Your Ninja Chapter",
  formerly: "Shinobi No Mono",
  status: "Closed testing · v1.1",
  since: "2025-01",
  url: "https://www.byond.com/games/RoninCircuit/YourNinjaChapter",
  stack: ["DM (BYOND)", "JavaScript", "HTML5 Canvas"],
  pitch:
    "A multiplayer, persistent-world ninja RPG I'm building with friends. I own the core systems, the admin tooling and the interface.",
  stats: [
    { value: "280+", label: "merged pull requests" },
    { value: "1,200+", label: "commits" },
    { value: "0", label: "downtime for live edits" },
  ],
  bullets: [
    "Core systems: a multi-village economy with player stalls and shops, rank-based permissions, and catalogues of techniques and perks with requirements and visibility rules.",
    "Admin tooling: tiered permissions and a live-editable databook, so admins can change guides, items and rules in real time with no downtime.",
    "Rebuilt the player interface with HTML5 canvas windows, a pixel-art HUD and a shared design kit, and hardened chat rendering against HTML injection.",
    "Every change goes through pull requests and automated tests on a headless game server. Built with AI coding assistants: I direct the design, review the output and test every change.",
  ],
};

export const skills: Record<string, string[]> = {
  "Testing & automation": ["Playwright", "Cypress", "Selenium", "Cucumber", "Jest", "Mocha", "Chai", "Postman", "BrowserStack"],
  "Languages & frameworks": ["TypeScript", "JavaScript", "Kotlin", "Java", "React", "Node.js", "DM"],
  "CI/CD & observability": ["CI/CD", "Grafana", "Loki", "Tempo", "Cypress Cloud", "Xray", "Git", "Bitbucket"],
  Data: ["PostgreSQL", "MySQL", "Oracle SQL", "Firebase"],
  Practice: ["Agile", "TDD", "BDD"],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtMonth = (ym: string | null) => {
  if (!ym) return "Present";
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};
