// Hidden setup, run before the student's code.

let sensory = [];
let shortTerm = [];
let longTerm = [];

// One saved copy of each box per step, so the plugin can replay the run.
const sensoryHistory = [];
const shortTermHistory = [];
const longTermHistory = [];

function saveStep() {
  sensoryHistory.push([...sensory]);
  shortTermHistory.push([...shortTerm]);
  longTermHistory.push([...longTerm]);
}