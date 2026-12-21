// A market where making the product also harms other people (a negative externality).
// Each line follows: price = intercept + slope * quantity

const demandIntercept = 100;
const demandSlope = -2;     // demand slopes down, so its slope is negative
const supplyIntercept = 10;
const supplySlope = 1;      // supply slopes up, so its slope is positive
const externalCost = 30;    // harm to other people from each unit made

// The market ignores the harm. It settles where demand meets supply.
const marketQuantity =
  (demandIntercept - supplyIntercept) / (supplySlope - demandSlope);

// Society counts the harm. It wants where demand meets supply + externalCost.
const socialQuantity =
  (demandIntercept - supplyIntercept - externalCost) / (supplySlope - demandSlope);

showExternality(
  [demandIntercept, demandSlope],
  [supplyIntercept, supplySlope],
  externalCost,
  marketQuantity,
  socialQuantity
);

// Try it:
//  - Add `externalCost` as a sixth value inside showExternality to tax each unit by the harm it causes.
//  - Set externalCost to -30 to make a benefit to others (a positive externality).