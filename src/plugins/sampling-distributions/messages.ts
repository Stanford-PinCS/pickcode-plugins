export type Message =
    // The whole population, drawn once as dots on the top number line.
    | { type: "showAges"; ages: number[] }
    // One sample and the mean the student's code found for it. Sent once per sample.
    | { type: "addSampleMean"; sample: number[]; mean: number };