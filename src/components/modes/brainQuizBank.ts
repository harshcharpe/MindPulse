export type QuizCategory =
  | 'Logic Riddle'
  | 'Lateral Thinking'
  | 'Sequence Deduction'
  | 'Cognitive Bias Trap';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  question: string;
  options: readonly [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const QUIZ_SEEN_STORAGE_KEY = 'synapse_rush_quiz_seen_v1';

export const BRAIN_QUIZ_BANK: readonly QuizQuestion[] = [
  // --- Logic Riddles (11) ---
  {
    id: 'lr-1',
    category: 'Logic Riddle',
    question: 'If it takes 5 machines 5 minutes to make 5 widgets, how long would 100 machines take to make 100 widgets?',
    options: ['5 minutes', '100 minutes', '20 minutes', '1 minute'],
    correctIndex: 0,
    explanation: 'Each machine makes 1 widget in 5 minutes, so 100 machines in parallel take 5 minutes.',
  },
  {
    id: 'lr-2',
    category: 'Logic Riddle',
    question: 'A snail climbs 3m up a 10m wall each day and slips 2m each night. On which day does it reach the top?',
    options: ['Day 8', 'Day 10', 'Day 7', 'Day 9'],
    correctIndex: 0,
    explanation: 'After 7 full days it is at 7m; on Day 8 it climbs 3m to reach 10m before slipping.',
  },
  {
    id: 'lr-3',
    category: 'Logic Riddle',
    question: 'You pass the runner in 2nd place just before the finish line. What place are you in now?',
    options: ['2nd place', '1st place', '3rd place', 'Tied for 1st'],
    correctIndex: 0,
    explanation: 'Taking the spot of the 2nd-place runner puts you in 2nd place, not 1st.',
  },
  {
    id: 'lr-4',
    category: 'Logic Riddle',
    question: 'Three boxes are labeled APPLES, ORANGES, and MIXED—all labels are wrong. Which box do you pick one fruit from to label all three?',
    options: ['MIXED', 'APPLES', 'ORANGES', 'Any box works'],
    correctIndex: 0,
    explanation: 'Since MIXED is mislabeled, its fruit reveals its true single-fruit identity and forces the other two.',
  },
  {
    id: 'lr-5',
    category: 'Logic Riddle',
    question: 'How many times do the hands of a clock overlap in a 12-hour period (from 12:00 to 12:00 exclusive of repeat)?',
    options: ['11 times', '12 times', '10 times', '22 times'],
    correctIndex: 0,
    explanation: 'The minute hand laps the hour hand 11 times every 12 hours (missing the 11-o’clock hour).',
  },
  {
    id: 'lr-6',
    category: 'Logic Riddle',
    question: 'A drawer holds 6 black socks and 6 white socks in total darkness. Minimum socks to pull to guarantee a matching pair?',
    options: ['3 socks', '2 socks', '7 socks', '4 socks'],
    correctIndex: 0,
    explanation: 'By the pigeonhole principle, 3 socks across 2 colors guarantees at least one pair.',
  },
  {
    id: 'lr-7',
    category: 'Logic Riddle',
    question: 'If all Bloops are Razzies and all Razzies are Lazzies, must all Bloops be Lazzies?',
    options: ['Yes, always', 'No, never', 'Only sometimes', 'Cannot be determined'],
    correctIndex: 0,
    explanation: 'Syllogistic transitivity: Bloops ⊆ Razzies ⊆ Lazzies guarantees Bloops ⊆ Lazzies.',
  },
  {
    id: 'lr-8',
    category: 'Logic Riddle',
    question: 'A father is 36 and his son is 8. In how many years will the father be exactly triple the son’s age?',
    options: ['6 years', '4 years', '8 years', '10 years'],
    correctIndex: 0,
    explanation: 'In 6 years their ages will be 42 and 14, and 42 = 3 × 14.',
  },
  {
    id: 'lr-9',
    category: 'Logic Riddle',
    question: 'You have a 3L jug and a 5L jug with unlimited water. Minimum pours/fills needed to measure exactly 4L?',
    options: ['6 steps', '2 steps', '4 steps', 'Impossible'],
    correctIndex: 0,
    explanation: 'Fill 5L → pour 3L → empty 3L → transfer 2L → fill 5L → top up 3L leaves 4L in the 5L jug.',
  },
  {
    id: 'lr-10',
    category: 'Logic Riddle',
    question: 'Alice is taller than Bob, and Charlie is shorter than Bob. Who is the shortest?',
    options: ['Charlie', 'Bob', 'Alice', 'Tie'],
    correctIndex: 0,
    explanation: 'Ordering from tallest to shortest gives Alice > Bob > Charlie.',
  },
  {
    id: 'lr-11',
    category: 'Logic Riddle',
    question: 'A doctor gives you 3 pills and says take one every 30 minutes. How long until all 3 pills are taken?',
    options: ['60 minutes', '90 minutes', '30 minutes', '120 minutes'],
    correctIndex: 0,
    explanation: 'Pill 1 at 0 min, Pill 2 at 30 min, and Pill 3 at 60 min.',
  },

  // --- Lateral Thinking (11) ---
  {
    id: 'lt-1',
    category: 'Lateral Thinking',
    question: 'A man lives on the 12th floor. He takes the elevator down every morning, but only takes it up to the 7th floor on sunny days. Why?',
    options: [
      'He is too short to reach button 12 without his umbrella',
      'The elevator breaks after 5 PM',
      'He visits a friend on floor 7',
      'Floor 12 is locked during daytime',
    ],
    correctIndex: 0,
    explanation: 'On rainy days he carries an umbrella to press the 12th-floor button; otherwise he reaches only 7.',
  },
  {
    id: 'lt-2',
    category: 'Lateral Thinking',
    question: 'How many birthdays does the average person actually have?',
    options: ['1', '75', '365', '2'],
    correctIndex: 0,
    explanation: 'You are born only once—you have one birth day and celebrate its anniversary each year.',
  },
  {
    id: 'lt-3',
    category: 'Lateral Thinking',
    question: 'Some months have 30 days and some have 31. How many months have 28 days?',
    options: ['All 12 months', 'Only 1 month', '2 months', '6 months'],
    correctIndex: 0,
    explanation: 'Every single month has at least 28 days.',
  },
  {
    id: 'lt-4',
    category: 'Lateral Thinking',
    question: 'A plane crashes squarely on the border of Canada and the USA. Where do they bury the survivors?',
    options: [
      'Nowhere—survivors aren’t buried',
      'Canada',
      'The United States',
      'Their home countries',
    ],
    correctIndex: 0,
    explanation: 'Survivors are alive, so you do not bury them.',
  },
  {
    id: 'lt-5',
    category: 'Lateral Thinking',
    question: 'Which weighs more: a kilogram of steel bricks or a kilogram of goose feathers?',
    options: [
      'They weigh the exact same',
      'Kilogram of steel bricks',
      'Kilogram of feathers',
      'Depends on altitude',
    ],
    correctIndex: 0,
    explanation: 'One kilogram equals one kilogram regardless of density.',
  },
  {
    id: 'lt-6',
    category: 'Lateral Thinking',
    question: 'A cowboy rode into town on Friday, stayed 3 nights, and left on Friday. How is that possible?',
    options: [
      'His horse was named Friday',
      'It was a leap year',
      'He crossed the date line',
      'He forgot a calendar day',
    ],
    correctIndex: 0,
    explanation: 'Friday is the name of the horse he rode in and out on.',
  },
  {
    id: 'lt-7',
    category: 'Lateral Thinking',
    question: 'What gets wetter the more it dries?',
    options: ['A towel', 'A sponge', 'Ice', 'Sand'],
    correctIndex: 0,
    explanation: 'A towel absorbs moisture while drying something else.',
  },
  {
    id: 'lt-8',
    category: 'Lateral Thinking',
    question: 'You enter a dark cabin with 1 match, an oil lamp, a candle, and a fireplace. What do you light first?',
    options: ['The match', 'The candle', 'The oil lamp', 'The fireplace'],
    correctIndex: 0,
    explanation: 'You must strike the match before it can ignite anything else.',
  },
  {
    id: 'lt-9',
    category: 'Lateral Thinking',
    question: 'Divide 30 by half and add 10. What is the result?',
    options: ['70', '25', '15', '40'],
    correctIndex: 0,
    explanation: 'Dividing by 0.5 multiplies by 2 (30 ÷ 0.5 = 60), then + 10 = 70.',
  },
  {
    id: 'lt-10',
    category: 'Lateral Thinking',
    question: 'Before Mount Everest was discovered, what was the highest mountain on Earth?',
    options: ['Mount Everest', 'K2', 'Kilimanjaro', 'Mount Olympus'],
    correctIndex: 0,
    explanation: 'Everest was still the tallest mountain before humans named or measured it.',
  },
  {
    id: 'lt-11',
    category: 'Lateral Thinking',
    question: 'If an electric train travels south at 100 km/h and wind blows west, which way does the smoke blow?',
    options: ['No smoke—it’s electric', 'West', 'North-west', 'North'],
    correctIndex: 0,
    explanation: 'Electric trains do not emit steam or smoke.',
  },

  // --- Sequence Deduction (11) ---
  {
    id: 'sd-1',
    category: 'Sequence Deduction',
    question: 'What comes next in the sequence: 2, 6, 12, 20, 30, ?',
    options: ['42', '40', '44', '38'],
    correctIndex: 0,
    explanation: 'Differences increase by +2 each step (+4, +6, +8, +10, +12 → 30 + 12 = 42).',
  },
  {
    id: 'sd-2',
    category: 'Sequence Deduction',
    question: 'Find the missing letter: A, C, F, J, O, ?',
    options: ['U', 'T', 'V', 'S'],
    correctIndex: 0,
    explanation: 'Alphabet jumps are +2, +3, +4, +5, +6 (O is 15th; 15 + 6 = 21st = U).',
  },
  {
    id: 'sd-3',
    category: 'Sequence Deduction',
    question: 'What replaces ?: 1, 1, 2, 3, 5, 8, 13, ?',
    options: ['21', '20', '18', '24'],
    correctIndex: 0,
    explanation: 'Fibonacci sequence: each term is the sum of the two before it (8 + 13 = 21).',
  },
  {
    id: 'sd-4',
    category: 'Sequence Deduction',
    question: 'Complete the sequence: 81, 27, 9, 3, ?',
    options: ['1', '0', '1.5', '2'],
    correctIndex: 0,
    explanation: 'Each term is divided by 3 (3 ÷ 3 = 1).',
  },
  {
    id: 'sd-5',
    category: 'Sequence Deduction',
    question: 'What letter completes the sequence: O, T, T, F, F, S, S, ?',
    options: ['E', 'N', 'T', 'S'],
    correctIndex: 0,
    explanation: 'First letters of numbers: One, Two, Three, Four, Five, Six, Seven, Eight (E).',
  },
  {
    id: 'sd-6',
    category: 'Sequence Deduction',
    question: 'Find the next number: 3, 5, 9, 17, 33, ?',
    options: ['65', '64', '57', '67'],
    correctIndex: 0,
    explanation: 'Multiply by 2 and subtract 1, or add doubling powers of 2 (+2, +4, +8, +16, +32).',
  },
  {
    id: 'sd-7',
    category: 'Sequence Deduction',
    question: 'What comes next: 1, 4, 9, 16, 25, 36, ?',
    options: ['49', '48', '45', '64'],
    correctIndex: 0,
    explanation: 'Consecutive perfect squares: 1², 2², 3², 4², 5², 6², 7² = 49.',
  },
  {
    id: 'sd-8',
    category: 'Sequence Deduction',
    question: 'Complete the alternating series: 10, 15, 13, 18, 16, 21, ?',
    options: ['19', '24', '18', '23'],
    correctIndex: 0,
    explanation: 'The pattern alternates +5 and -2 (21 - 2 = 19).',
  },
  {
    id: 'sd-9',
    category: 'Sequence Deduction',
    question: 'Find the next prime number: 11, 13, 17, 19, 23, ?',
    options: ['29', '25', '27', '31'],
    correctIndex: 0,
    explanation: '25 (5×5) and 27 (3×9) are composite, so the next prime after 23 is 29.',
  },
  {
    id: 'sd-10',
    category: 'Sequence Deduction',
    question: 'What is the next cube: 1, 8, 27, 64, ?',
    options: ['125', '100', '128', '81'],
    correctIndex: 0,
    explanation: 'Consecutive cubes: 1³, 2³, 3³, 4³, 5³ = 125.',
  },
  {
    id: 'sd-11',
    category: 'Sequence Deduction',
    question: 'Find the missing value: 4, 9, 19, 39, 79, ?',
    options: ['159', '149', '158', '160'],
    correctIndex: 0,
    explanation: 'Rule is (previous × 2) + 1: 79 × 2 + 1 = 159.',
  },

  // --- Cognitive Bias Traps (11) ---
  {
    id: 'cb-1',
    category: 'Cognitive Bias Trap',
    question: 'A bat and a ball cost $1.10 total. The bat costs $1.00 more than the ball. How much does the ball cost?',
    options: ['$0.05', '$0.10', '$0.15', '$0.01'],
    correctIndex: 0,
    explanation: 'If ball = $0.05 and bat = $1.05, difference is $1.00 and sum is $1.10 ($0.10 would give $1.20).',
  },
  {
    id: 'cb-2',
    category: 'Cognitive Bias Trap',
    question: 'A lily-pad patch doubles in size every day and covers a lake in 48 days. On which day is the lake half covered?',
    options: ['Day 47', 'Day 24', 'Day 36', 'Day 46'],
    correctIndex: 0,
    explanation: 'Because it doubles daily, it must be 50% covered one day before 100%—on Day 47.',
  },
  {
    id: 'cb-3',
    category: 'Cognitive Bias Trap',
    question: 'A fair coin lands Heads 5 times in a row. What is the probability the 6th flip is Tails?',
    options: ['50%', 'More than 50%', 'Less than 50%', '96.9%'],
    correctIndex: 0,
    explanation: 'Gambler’s fallacy trap: independent fair coin flips always have a 50% chance.',
  },
  {
    id: 'cb-4',
    category: 'Cognitive Bias Trap',
    question: 'In the Monty Hall problem (3 doors, 1 car), host opens a goat door after you pick. Should you switch?',
    options: [
      'Yes—switching wins 2/3 of the time',
      'No—staying wins 2/3',
      'Equal 50/50 odds either way',
      'Switch only if you picked Door 1',
    ],
    correctIndex: 0,
    explanation: 'Your initial pick had a 1/3 chance; switching transfers the 2/3 probability onto the remaining door.',
  },
  {
    id: 'cb-5',
    category: 'Cognitive Bias Trap',
    question: 'A stock drops 50% on Monday and gains 50% on Tuesday. Compared to Sunday, where is it now?',
    options: ['Down 25%', 'Back to 0% (break-even)', 'Up 25%', 'Down 50%'],
    correctIndex: 0,
    explanation: '$100 → $50 (-50%) → $75 (+50% of $50), which is 25% below the start.',
  },
  {
    id: 'cb-6',
    category: 'Cognitive Bias Trap',
    question: 'Linda is an outspoken philosophy grad. Which is strictly more probable: (A) she is a bank teller, or (B) a bank teller AND activist?',
    options: [
      '(A) Bank teller alone',
      '(B) Bank teller AND activist',
      'Both are equally probable',
      'Cannot compare probabilities',
    ],
    correctIndex: 0,
    explanation: 'Conjunction fallacy: P(A ∩ B) can never exceed P(A).',
  },
  {
    id: 'cb-7',
    category: 'Cognitive Bias Trap',
    question: 'Engineers inspected bullet holes on returning bombers to add armor. Where should armor actually go?',
    options: [
      'Where returning planes had NO bullet holes',
      'Where bullet holes were densest',
      'Equally on wings only',
      'Only on the tail fin',
    ],
    correctIndex: 0,
    explanation: 'Survivorship bias: planes hit in engines/cockpit didn’t make it back to be counted.',
  },
  {
    id: 'cb-8',
    category: 'Cognitive Bias Trap',
    question: 'A rare disease affects 1 in 1,000 people; a test has a 5% false positive rate. If you test positive, your chance of being sick is closest to:',
    options: ['~2%', '95%', '50%', '99%'],
    correctIndex: 0,
    explanation: 'Base-rate neglect: out of 1,000, ~1 true positive vs ~50 false positives → ~1/51 ≈ 2%.',
  },
  {
    id: 'cb-9',
    category: 'Cognitive Bias Trap',
    question: 'You pay $10 for a non-refundable movie ticket, then get offered a free ticket to a show you’d enjoy more. Rational choice?',
    options: [
      'Go to the free show you prefer',
      'Watch the movie so $10 isn’t wasted',
      'Flip a coin',
      'Stay home',
    ],
    correctIndex: 0,
    explanation: 'Sunk-cost fallacy: the $10 is already spent regardless of which event you attend.',
  },
  {
    id: 'cb-10',
    category: 'Cognitive Bias Trap',
    question: 'You drive 60 km/h one way and 30 km/h back over the same distance. What is your average speed for the round trip?',
    options: ['40 km/h', '45 km/h', '50 km/h', '35 km/h'],
    correctIndex: 0,
    explanation: 'Harmonic mean applies over equal distances: 2×60×30 / (60+30) = 40 km/h.',
  },
  {
    id: 'cb-11',
    category: 'Cognitive Bias Trap',
    question: 'A hospital averages 45 births/day (Small: 15/day). Which is more likely to have a day with >60% boys?',
    options: [
      'The smaller hospital',
      'The larger hospital',
      'Equally likely',
      'Neither can exceed 55%',
    ],
    correctIndex: 0,
    explanation: 'Law of large numbers: smaller sample sizes experience wider variance from the 50% mean.',
  },
];

export interface PresentedQuizQuestion {
  id: string;
  category: QuizCategory;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function loadSeenQuizIds(): string[] {
  try {
    const raw = window.localStorage.getItem(QUIZ_SEEN_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function saveSeenQuizIds(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(QUIZ_SEEN_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors gracefully.
  }
}

function presentQuestion(
  q: QuizQuestion,
  rng: () => number
): PresentedQuizQuestion {
  const tagged = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffle(tagged, rng);
  return {
    id: q.id,
    category: q.category,
    question: q.question,
    options: shuffled.map((t) => t.text),
    correctIndex: shuffled.findIndex((t) => t.isCorrect),
    explanation: q.explanation,
  };
}

/**
 * Selects `count` replay-safe questions prioritizing unseen IDs before recycling.
 */
export function selectReplaySafeQuizQuestions(
  count: number,
  seenIds: readonly string[],
  rng: () => number = Math.random
): { questions: PresentedQuizQuestion[]; nextSeenIds: string[] } {
  const seenSet = new Set(seenIds);
  const unseen = shuffle(
    BRAIN_QUIZ_BANK.filter((q) => !seenSet.has(q.id)),
    rng
  );

  let picked: QuizQuestion[];
  let updatedSeen: string[];

  if (unseen.length >= count) {
    picked = unseen.slice(0, count);
    updatedSeen = [...seenSet, ...picked.map((q) => q.id)];
  } else {
    const remainingNeeded = count - unseen.length;
    const unseenIdSet = new Set(unseen.map((q) => q.id));
    const recycled = shuffle(
      BRAIN_QUIZ_BANK.filter((q) => !unseenIdSet.has(q.id)),
      rng
    ).slice(0, remainingNeeded);
    picked = [...unseen, ...recycled];
    // Reset cycle cleanly so newly recycled items stay tracked
    updatedSeen = picked.map((q) => q.id);
  }

  return {
    questions: picked.map((q) => presentQuestion(q, rng)),
    nextSeenIds: updatedSeen,
  };
}
