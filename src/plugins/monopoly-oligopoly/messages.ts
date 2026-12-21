export type Message =
    // The market a firm faces. prices[i] is the price buyers pay when i + 1
    // units are sold, and marginalRevenues[i] is what unit i + 1 adds to revenue.
    | {
          type: "showMarket";
          prices: number[];
          marginalRevenues: number[];
          marginalCost: number;
          quantity: number;
      }
    // The firms that share that market: how much each one produces, and the profit the student's code found for each.
    | { type: "showFirms"; outputs: number[]; profits: number[] };