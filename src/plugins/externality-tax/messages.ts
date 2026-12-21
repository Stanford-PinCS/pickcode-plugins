export type Message =
    // demand and supply are [intercept, slope] lines: price = intercept + slope * quantity.
    // externalCost is the harm to others per unit (positive), or the benefit to
    // others per unit (negative). marketQuantity and socialQuantity are the
    // student's answers. tax is optional: a per-unit tax, or a subsidy if negative.
    | {
          type: "showExternality";
          demand: number[];
          supply: number[];
          externalCost: number;
          marketQuantity: number;
          socialQuantity: number;
          tax?: number;
      };