export const SEED_TRACKS = [
  {
    code: "discovery",
    label: "Discovery question",
    sortOrder: 1,
    keywords: [
      "what challenges",
      "tell me about",
      "how do you",
      "walk me through",
      "current process",
      "what happens when",
    ].join("\n"),
  },
  {
    code: "next_step",
    label: "Next step",
    sortOrder: 2,
    keywords: [
      "next step",
      "follow up",
      "follow-up",
      "on the calendar",
      "send a proposal",
      "i will send",
      "i'll send",
    ].join("\n"),
  },
  {
    code: "budget",
    label: "Budget",
    sortOrder: 3,
    keywords: ["budget", "pricing", "price", "cost", "investment", "spend"].join("\n"),
  },
  {
    code: "timeline",
    label: "Timeline",
    sortOrder: 4,
    keywords: [
      "timeline",
      "when do you",
      "this quarter",
      "next quarter",
      "deadline",
      "go-live",
      "go live",
      "by when",
      "q1",
      "q2",
      "q3",
      "q4",
    ].join("\n"),
  },
  {
    code: "competitor",
    label: "Competitor",
    sortOrder: 5,
    keywords: [
      "competitor",
      "compared to",
      "alternative",
      "currently using",
      "switching from",
      "versus",
      "other vendor",
    ].join("\n"),
  },
] as const;

export const STRONG_TRANSCRIPT = `Rep: Thanks for making time, Maya. I want to understand how Northwind handles outbound notes today.
Maya Chen: We have six reps and a shared spreadsheet. Deals stall after the first demo.
Rep: Walk me through what happens when a prospect goes quiet after the demo.
Maya Chen: The rep sends one email, then the deal sits until the quarter review.
Rep: What challenges show up when that spreadsheet is the only record?
Maya Chen: Managers cannot see which calls covered money or a next step.
Rep: How do you fund a coaching tool this year, and what budget is already set aside?
Maya Chen: We set aside eighteen thousand for enablement if it replaces the spreadsheet.
Rep: What timeline are you working toward for go-live?
Maya Chen: We want this live before the Q2 kickoff, so the deadline is the last week of March.
Rep: Are you currently using another vendor, or comparing an alternative?
Maya Chen: We looked at a conversation-intelligence tool versus building a checklist in the CRM.
Rep: The next step is a working session on Thursday. I will send a proposal and put thirty minutes on the calendar.
Maya Chen: Send it to me and copy Jordan. We can follow up Friday if the numbers hold.`;

export const THIN_TRANSCRIPT = `Rep: Hi Sam, thanks for jumping on.
Sam Okonkwo: Sure, I have ten minutes.
Rep: I can show the product whenever you like.
Sam Okonkwo: Email me a deck and we can talk later.
Rep: I will send the overview after this call.`;
