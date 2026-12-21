// The Atkinson-Shiffrin model: sensory memory -> short-term memory -> long-term memory.
// The lists sensory, shortTerm, and longTerm, and the saveStep() function, are set up for you.

const words = [
  "apple", "river", "chair", "lamp", "cloud",
  "piano", "tiger", "candle", "mirror", "ocean",
];

const capacity = 3;          // kept small so words get pushed out (real capacity is about 7)
const attentionChance = 0.4; // chance a word gets noticed
const rehearsalChance = 0.2; // chance a rehearsed word is stored

for (const word of words) {
  // Step 1: a new word arrives in sensory memory.
  sensory = [word];
  saveStep();

  // Step 2: attention. A noticed word moves to short-term memory.
  // A word nobody notices fades from sensory memory within a second.
  if (Math.random() < attentionChance) {
    shortTerm.push(word);
    if (shortTerm.length > capacity) {
      shortTerm.shift(); // short-term memory is full, so the oldest item gets pushed out
    }
  }
  sensory = [];
  saveStep();

  // Step 3: rehearsal. Repeating the oldest item can store a copy in long-term memory.
  const oldest = shortTerm[0];
  if (oldest && !longTerm.includes(oldest) && Math.random() < rehearsalChance) {
    longTerm.push(oldest);
  }
  saveStep();
}

// Try changing the numbers at the top, then run again:
//  - Set capacity to 3 and attentionChance to 1. Which words get pushed out?
//  - What happens to long-term memory if rehearsalChance is 0.1? What about 0.9?