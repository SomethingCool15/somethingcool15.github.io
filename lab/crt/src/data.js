// Single source of truth for résumé content.
export const RESUME = {
  name: "GUSTAVO TOMAZELLI",
  title: "SOFTWARE DEVELOPMENT ENGINEER IN TEST",
  location: "BOURNEMOUTH, UK",
  summary:
    "Software engineer specialising in end-to-end test automation and quality strategy. I build testing frameworks that scale, wire them into CI/CD, and make it easy for whole teams to trust what they ship.",
  links: {
    github: "github.com/SomethingCool15",
    linkedin: "linkedin.com/in/gustavo-tomazelli-198480220",
    email: "gugatomazelli@gmail.com",
  },
  jobs: [
    {
      company: "VALSTRO", role: "SDET", place: "",
      start: "2026-03", end: null,
      bullets: [
        "New features for TestKit, an in-house TypeScript framework wrapping Playwright.",
        "Level 2 market data in the market-data emulator, with inter-connectivity in Java.",
        "E2E and API tests in Playwright. Purely code-driven, no manual testing.",
        "Nightly failure triage under a zero-tolerance policy for flaky tests.",
        "Grafana, Loki and Tempo to track runner starvation across 10 parallel shards.",
      ],
      tags: ["TypeScript", "Playwright", "Java", "Grafana"],
    },
    {
      company: "J.P. MORGAN", role: "Software Engineer II", place: "Bournemouth",
      start: "2025-10", end: "2026-03",
      bullets: [
        "Tested an in-house FX order management system: amend, cancel, permissions, limits.",
        "Found the bulk-cancel defect: one request per order overran the ~20s websocket window.",
        "Automated with Kotlin + Cucumber, Selenium for UI, API tests for services.",
        "Ran the ~3-day end-of-sprint regression on a five-person rota.",
      ],
      tags: ["Kotlin", "Cucumber", "Selenium", "SQL"],
    },
    {
      company: "XTRACT360", role: "Automation Engineer", place: "London",
      start: "2024-02", end: "2025-04",
      bullets: [
        "JSON-driven Cypress automation that maps claim data onto any client screen.",
        "Let non-technical users configure and run tests without writing code.",
        "Cypress Cloud nightly suite at 4 AM, wired into CI/CD.",
        "Triaged a 150+ ticket backlog to 88 confirmed with a weekly bug bash.",
        "Rolled out Jira Xray; authored the annual test strategy.",
      ],
      tags: ["Cypress", "JavaScript", "PostgreSQL", "Xray"],
    },
    {
      company: "SERIAL AFFINITY", role: "Junior Automation Engineer", place: "Glasgow",
      start: "2022-10", end: "2024-02",
      bullets: [
        "Led the JavaScript → TypeScript migration of the Cypress specs.",
        "API test suite for account creation and management for Keo.",
        "Daily Cypress + BrowserStack regressions at 8:30 AM, reported to Slack.",
        "Championed Cucumber; sole QA for the Account team.",
      ],
      tags: ["TypeScript", "Cypress", "Cucumber", "Azure"],
    },
    {
      company: "TRIPLEPLAY", role: "Junior Development Engineer", place: "Poole",
      start: "2021-09", end: "2022-10",
      bullets: [
        "API endpoints for customer and device data.",
        "Built Mocha into an in-house framework for the SP1 IPTV hardware.",
        "Automated HDMI and web video/audio playback tests.",
      ],
      tags: ["JavaScript", "PHP", "Mocha", "Chai"],
    },
  ],
  projects: [
    {
      name: "YOUR NINJA CHAPTER", url: "byond.com/games/RoninCircuit/YourNinjaChapter",
      text: "Multiplayer persistent-world ninja RPG on BYOND, in closed testing (v1.1). Economy, ranks, live-editable admin databook, canvas HUD. 280+ merged PRs.",
    },
    {
      name: "NEETCODE SOLUTIONS", url: "github.com/SomethingCool15/neetcode-submissions",
      text: "22 data structures & algorithms problems solved in TypeScript, JavaScript and Java.",
    },
  ],
  skills: {
    "LANGUAGES": ["TypeScript", "JavaScript", "Kotlin", "Java", "React", "Node.js", "DM/BYOND"],
    "TESTING": ["Playwright", "Cypress", "Selenium", "Jest", "Mocha", "Chai", "Cucumber", "Postman", "BrowserStack"],
    "CI/CD": ["Grafana", "Loki", "Tempo", "Cypress Cloud", "Xray", "Git", "Bitbucket"],
    "DATA": ["PostgreSQL", "MySQL", "Oracle SQL", "Firebase"],
    "PRACTICE": ["Agile", "TDD", "BDD"],
  },
  education: "BSc (Hons) Software Engineering, First Class · Bournemouth University",
};
