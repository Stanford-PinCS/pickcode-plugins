/** One day of the student's business. Amounts are for that day only, in pence. */
export type DayRecord = {
  day: number;
  price: number;
  copies: number;
  revenue: number;
  costs: number;
};

/**
 * `duty` is the stamp duty per newspaper. The plugin applies it only on the
 * "After Stamp Act" tab, so the student's code never has to.
 */
export type Message = { type: "showTimeline"; days: DayRecord[]; duty: number };

// All labels and explanatory copy shown in the student-facing pane.
export const copy = {
  empty: "Run your JavaScript to open the printing shop and explore 30 days of business.",
  tabs: { before: "Before Stamp Act", after: "After Stamp Act" },
  tabsLabel: "Choose whether the stamp duty applies",
  daysElapsed: "Days elapsed",
  daysOf: "of",
  price: "Selling price",
  perPaper: "per newspaper",
  customers: "Customers today",
  slider: "Days elapsed",
  sliderStart: "Day 0",
  sliderEnd: "Day 30",
  revenue: "Revenue",
  taxes: "Stamp taxes",
  earnings: "Earnings",
  breakdown: "Where your revenue goes",
  total: "total",
  production: "Printing",
  duty: "Stamp duty",
  noteReady: "Your shop is ready. Drag the slider to see how the days unfold.",
  noteBefore: "Your business operates without the stamp duty. Switch to After Stamp Act to see what changes.",
  noteAfter: "Every newspaper now carries the stamp duty, so less of each sale becomes earnings.",
  compareTitle: "Before vs. after, at this day",
  compareBefore: "Before",
  compareAfter: "After",
  compareChange: "Change",
  compareRevenue: "Revenue",
  compareTaxes: "Stamp taxes",
  compareEarnings: "Earnings",
  note: "Fictional classroom model. Days are simulation days, not actual historical dates. Amounts are in pence (d).",
} as const;
