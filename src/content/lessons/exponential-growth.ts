import type { Lesson } from "../types";

export const exponentialGrowth: Lesson = {
  id: "exponential-growth",
  subjectId: "mathematics",
  topicId: "exponential-growth",
  locale: "en",
  level: "lower-secondary",
  title: "Exponential growth",
  summary: "See why repeated multiplying starts slowly and then runs away.",
  minutes: 20,
  skills: {
    recognise: "Recognising exponential change",
    factor: "Finding the growth factor",
    formula: "Using y = a · bˣ",
    time: "Handling doubling periods",
  },
  misconceptions: {
    "adds-not-multiplies": {
      label: "Adding the same amount each step",
      remedy: "Exponential change multiplies. Each step works on the latest value, not the first one.",
    },
    "rate-as-factor": {
      label: "Using the percentage as the growth factor",
      remedy: "Keep the 100% you already had: a 4% rise is a factor of 1.04, a 30% fall is 0.70.",
    },
    "multiplies-by-steps": {
      label: "Multiplying by the number of steps",
      remedy: "Four steps of tripling is 3 × 3 × 3 × 3, which is 3⁴, not 3 × 4.",
    },
    "time-not-periods": {
      label: "Using hours as the exponent instead of periods",
      remedy: "First count how many doubling periods fit into the time.",
    },
    "wrong-direction": {
      label: "Mixing up growth and decay",
      remedy: "A growth factor above 1 increases the value. Between 0 and 1 it decreases.",
    },
  },
  sections: [
    {
      id: "multiply",
      title: "Adding or multiplying",
      kind: "explain",
      blocks: [
        {
          kind: "text",
          text: "Two savings jars each start with €20. Jar A gets **€10 added** every week. Jar B is **multiplied by 1.5** every week (imagine a very generous friend).",
        },
        { kind: "text", text: "Press play and watch what happens after the first week." },
        { kind: "visual", visual: { type: "add-vs-multiply" } },
        {
          kind: "key",
          text: "**Linear growth** adds the same amount each step. **Exponential growth** multiplies by the same number each step.",
        },
      ],
    },
    {
      id: "factor",
      title: "The growth factor",
      kind: "explain",
      blocks: [
        {
          kind: "text",
          text: "The number you multiply by each step is the **growth factor**. Percentages turn into growth factors easily: you keep the 100% you had, then add or remove the change.",
        },
        { kind: "visual", visual: { type: "growth-factor" } },
        {
          kind: "formula",
          text: "$b = 1 + \\frac{p}{100}$",
          legend: [
            ["$b$", "growth factor"],
            ["$p$", "percentage change per step (negative for a decrease)"],
          ],
        },
        {
          kind: "key",
          text: "A rise of 8% means $b = 1.08$. A fall of 8% means $b = 0.92$.",
        },
      ],
    },
    {
      id: "formula",
      title: "The formula and its graph",
      kind: "explain",
      blocks: [
        {
          kind: "text",
          text: "Start with $a$ and multiply by $b$ once per step. After $x$ steps you have multiplied $x$ times:",
        },
        {
          kind: "formula",
          text: "$y = a · b^{x}$",
          legend: [
            ["$a$", "starting value (the value when x = 0)"],
            ["$b$", "growth factor per step"],
            ["$x$", "number of steps"],
          ],
        },
        {
          kind: "text",
          text: "Move the sliders. Then drag across the graph: the step shown always multiplies the height by $b$, wherever you are on the curve.",
        },
        { kind: "visual", visual: { type: "exponential-explorer" } },
        {
          kind: "key",
          text: "$a$ sets where the curve starts. $b$ sets its shape: above 1 it rises, below 1 it falls, and at exactly 1 it stays flat.",
        },
      ],
    },
    {
      id: "doubling",
      title: "Doubling time",
      kind: "explain",
      blocks: [
        {
          kind: "text",
          text: "A growing exponential takes the **same time to double**, no matter how big it already is. Going from 10 to 20 takes as long as going from 10,000 to 20,000.",
        },
        { kind: "visual", visual: { type: "doubling-time" } },
        {
          kind: "key",
          text: "If something doubles every $T$ hours, then after $t$ hours it has doubled $\\frac{t}{T}$ times: $y = a · 2^{t/T}$.",
        },
      ],
    },
    {
      id: "examples",
      title: "Worked examples",
      kind: "examples",
      examples: [
        {
          id: "savings",
          title: "Savings with interest",
          problem: "You put €200 in an account that pays 5% compound interest per year (interest also earns interest). How much is there after 3 years?",
          steps: [
            { title: "Find the starting value", body: "$a = 200$" },
            { title: "Find the growth factor", body: "A 5% rise means $b = 1.05$." },
            { title: "Count the steps", body: "Three years, so $x = 3$." },
            { title: "Calculate", body: "$y = 200 · 1.05^{3} = 231.525$, so about **€231.53**." },
          ],
        },
        {
          id: "bacteria",
          title: "Doubling bacteria",
          problem: "A dish holds 500 bacteria. They double every 3 hours. How many are there after 12 hours?",
          steps: [
            { title: "Count the doubling periods", body: "$12 ÷ 3 = 4$ periods." },
            { title: "Set up the formula", body: "$y = 500 · 2^{4}$" },
            { title: "Calculate", body: "$2^{4} = 16$, so $y = 500 · 16 = 8000$ bacteria." },
          ],
        },
        {
          id: "car",
          title: "A car losing value",
          problem: "A car costs €20,000 and loses 15% of its value each year. What is it worth after 2 years?",
          steps: [
            { title: "Find the factor", body: "A 15% fall keeps 85%, so $b = 0.85$." },
            { title: "Calculate", body: "$y = 20000 · 0.85^{2} = 14450$, so **€14,450**." },
            {
              title: "Check it makes sense",
              body: "Two falls of 15% are not one fall of 30% (that would give €14,000). The second 15% is taken from a smaller amount.",
            },
          ],
        },
      ],
    },
    {
      id: "practice",
      title: "Practice",
      kind: "practice",
      questions: [
        {
          id: "p-factor",
          kind: "number",
          skill: "factor",
          prompt: "A town's population grows by 4% per year. What is the growth factor?",
          answer: 1.04,
          slips: [
            { value: 0.04, feedback: "That's the change on its own. Keep the original 100% too.", misconception: "rate-as-factor" },
            { value: 4, feedback: "4 would multiply the town by four every year. Turn 4% into a decimal and keep the original.", misconception: "rate-as-factor" },
            { value: 104, feedback: "104% is right as a percentage. Now write it as a decimal.", misconception: "rate-as-factor" },
          ],
          hints: ["After one year you have 100% plus 4%.", "Write 104% as a decimal."],
          solution: ["$100% + 4% = 104%$", "$104% = 1.04$"],
        },
        {
          id: "p-triple",
          kind: "number",
          skill: "formula",
          prompt: "A quantity starts at 40 and triples every step. What is it after 4 steps?",
          answer: 3240,
          slips: [
            { value: 480, feedback: "That multiplies by 3 × 4. Tripling four times is 3 × 3 × 3 × 3.", misconception: "multiplies-by-steps" },
            { value: 52, feedback: "That adds 3 four times. Tripling means multiplying by 3.", misconception: "adds-not-multiplies" },
          ],
          hints: ["Write out the first two steps: 40, then ...", "Use $y = a · b^{x}$ with $a = 40$, $b = 3$."],
          solution: ["$y = 40 · 3^{4}$", "$3^{4} = 81$", "$40 · 81 = 3240$"],
        },
        {
          id: "p-model",
          kind: "choice",
          skill: "formula",
          prompt: "A school has 1,500 students and shrinks by 8% per year. Which formula gives the number after $t$ years?",
          options: [
            { id: "a", label: "$y = 1500 · 0.08^{t}$", feedback: "That keeps only 8% each year. Losing 8% keeps 92%.", misconception: "rate-as-factor" },
            { id: "b", label: "$y = 1500 · 0.92^{t}$" },
            { id: "c", label: "$y = 1500 · 1.08^{t}$", feedback: "A factor above 1 makes the school grow.", misconception: "wrong-direction" },
            { id: "d", label: "$y = 1500 − 120t$", feedback: "That removes 120 every year. 8% of a smaller school is fewer than 120.", misconception: "adds-not-multiplies" },
          ],
          answer: "b",
          hints: ["What percentage of students remains after one year?"],
          solution: ["$100% − 8% = 92%$", "So $b = 0.92$ and $y = 1500 · 0.92^{t}$."],
        },
        {
          id: "p-interest",
          kind: "number",
          skill: "formula",
          unit: "€",
          prompt: "€800 earns 3% compound interest per year (interest also earns interest). How much is it after 5 years? Round to the nearest cent.",
          answer: 927.42,
          tolerance: 0.005,
          slips: [
            { value: 920, feedback: "That adds €24 every year. Later interest is also earned on earlier interest.", misconception: "adds-not-multiplies" },
          ],
          hints: ["What is the growth factor for 3%?", "Calculate $800 · 1.03^{5}$."],
          solution: ["$b = 1.03$", "$y = 800 · 1.03^{5} = 927.4192...$", "Rounded: €927.42"],
        },
        {
          id: "p-find-factor",
          kind: "number",
          skill: "factor",
          prompt: "A value goes from 250 to 300 in one step. What is the growth factor?",
          answer: 1.2,
          slips: [
            { value: 50, feedback: "50 is the amount added. The factor is what you multiply 250 by.", misconception: "adds-not-multiplies" },
            { value: 0.2, feedback: "0.2 is the relative increase. The factor includes the original 1.", misconception: "rate-as-factor" },
          ],
          hints: ["250 × ? = 300"],
          solution: ["$b = 300 ÷ 250 = 1.2$"],
        },
        {
          id: "p-decay",
          kind: "number",
          skill: "formula",
          unit: "€",
          prompt: "A phone worth €600 loses 25% of its value each year. What is it worth after 2 years?",
          answer: 337.5,
          tolerance: 0.005,
          slips: [
            { value: 300, feedback: "That takes off 50% at once. The second 25% comes off the smaller value.", misconception: "adds-not-multiplies" },
            { value: 37.5, feedback: "You multiplied by 0.25 twice. The phone keeps 75% each year.", misconception: "rate-as-factor" },
          ],
          hints: ["What share of the value is kept each year?"],
          solution: ["$b = 0.75$", "$y = 600 · 0.75^{2} = 337.5$"],
        },
      ],
    },
    {
      id: "check",
      title: "Knowledge check",
      kind: "check",
      passMark: 4,
      questions: [
        {
          id: "k-recognise",
          kind: "choice",
          skill: "recognise",
          prompt: "Which list of values grows exponentially?",
          options: [
            { id: "a", label: "5, 10, 15, 20", feedback: "This adds 5 each time.", misconception: "adds-not-multiplies" },
            { id: "b", label: "5, 10, 20, 40" },
            { id: "c", label: "5, 6, 8, 11", feedback: "The multiplier changes from step to step." },
          ],
          answer: "b",
          hints: [],
          solution: ["Each value is 2 times the one before."],
        },
        {
          id: "k-decrease",
          kind: "number",
          skill: "factor",
          prompt: "What is the growth factor for a decrease of 30% per step?",
          answer: 0.7,
          slips: [
            { value: 0.3, feedback: "0.3 is what is lost. The factor is what remains.", misconception: "rate-as-factor" },
            { value: 1.3, feedback: "1.3 is an increase of 30%.", misconception: "wrong-direction" },
          ],
          hints: [],
          solution: ["$100% − 30% = 70% = 0.7$"],
        },
        {
          id: "k-formula",
          kind: "number",
          skill: "formula",
          prompt: "Calculate $y = 200 · 1.5^{x}$ when $x = 3$.",
          answer: 675,
          slips: [
            { value: 900, feedback: "That is 200 × 1.5 × 3.", misconception: "multiplies-by-steps" },
          ],
          hints: [],
          solution: ["$1.5^{3} = 3.375$", "$200 · 3.375 = 675$"],
        },
        {
          id: "k-flat",
          kind: "choice",
          skill: "recognise",
          prompt: "What does the graph of $y = 50 · 1^{x}$ look like?",
          options: [
            { id: "a", label: "A curve that rises faster and faster", feedback: "Multiplying by 1 changes nothing.", misconception: "wrong-direction" },
            { id: "b", label: "A horizontal line at 50" },
            { id: "c", label: "A straight line rising by 50 each step", feedback: "Nothing is added. The value is multiplied by 1.", misconception: "adds-not-multiplies" },
          ],
          answer: "b",
          hints: [],
          solution: ["$1^{x} = 1$ for every $x$, so $y$ is always 50."],
        },
        {
          id: "k-periods",
          kind: "number",
          skill: "time",
          prompt: "50 cells double every 4 hours. How many cells are there after 12 hours?",
          answer: 400,
          slips: [
            { value: 204800, feedback: "That doubles 12 times. Count the 4-hour periods first.", misconception: "time-not-periods" },
            { value: 300, feedback: "That is 50 × 2 × 3. Three doublings is 2 × 2 × 2.", misconception: "multiplies-by-steps" },
          ],
          hints: [],
          solution: ["$12 ÷ 4 = 3$ doublings", "$50 · 2^{3} = 400$"],
        },
      ],
    },
  ],
  tutorNotes: {
    explanations: {
      new: "Think of one rule you repeat: **take what you have now and multiply it by the same number**. Start with 10 and double: 10, 20, 40, 80. The jumps get bigger (10, then 20, then 40) because each doubling works on a bigger amount.",
      some: "Exponential growth means a constant **ratio** between neighbouring values. In $y = a · b^{x}$, $a$ is where you start and $b$ is that ratio. Divide any value by the one before it and you get $b$.",
      confident: "The defining property is $f(x+1) = b · f(x)$: the change over one step is $(b − 1) · f(x)$, so it is proportional to the current value. When $b > 1$ the curve therefore gets steeper as it gets higher, and the doubling time $\\frac{\\ln 2}{\\ln b}$ is constant.",
    },
    analogy:
      "Picture a rumour. One person tells two friends, each of them tells two more, and so on. Nobody works harder than before, yet the number hearing it each round doubles because there are more people telling it.",
    sectionHints: {
      multiply: "Compare how much each jar gains in week 1 and in week 6. Which gain stays the same?",
      factor: "Ask: what percentage of the old value do I have after one step? Then write it as a decimal.",
      formula: "Set $b$ to 1, then just above and just below 1. What changes about the curve?",
      doubling: "Pick two heights where one is double the other, and compare the horizontal distance between them.",
      examples: "Before revealing the next step, say what you think it will be.",
      practice: "Write down $a$, $b$ and $x$ before calculating anything.",
      check: "This is your own check, so I won't help solve these. Afterwards we can go through any you missed.",
    },
    faq: [
      {
        keywords: ["linear", "difference", "add"],
        answer: "Linear growth **adds** a fixed amount each step (20, 30, 40). Exponential growth **multiplies** by a fixed factor (20, 30, 45). Check which stays constant: the difference or the ratio.",
      },
      {
        keywords: ["factor", "percent", "percentage"],
        answer: "Start from 100%, apply the change, then write it as a decimal. Up 7% gives 107%, so $b = 1.07$. Down 7% gives 93%, so $b = 0.93$.",
      },
      {
        keywords: ["decay", "decrease", "shrink", "less than 1"],
        answer: "When $b$ is between 0 and 1 you keep only part of the value each step, so it falls. It gets closer to zero but never reaches it when $a$ is positive.",
      },
      {
        keywords: ["double", "doubling", "half"],
        answer: "Doubling time is the number of steps it takes to become twice as big. For a given $b > 1$ it is always the same. For decay the matching idea is the half-life.",
      },
      {
        keywords: ["power", "exponent", "why x"],
        answer: "The exponent counts how many times you multiply. $b^{3}$ means $b · b · b$, so after 3 steps $y = a · b^{3}$.",
      },
    ],
  },
};
