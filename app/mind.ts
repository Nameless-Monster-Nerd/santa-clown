// Santa's "psychology": plain rules, no model. A 1B model is unreliable at
// reading mood, so the face and the reply style are decided here.

export const faces = [
  "jolly",
  "mischievous",
  "thinking",
  "concerned",
  "surprised",
  "grumpy",
  "laughing",
] as const;
export type Face = (typeof faces)[number];

export type UserMood =
  | "sad"
  | "anxious"
  | "angry"
  | "lonely"
  | "tired"
  | "bored"
  | "happy"
  | "excited"
  | "rude"
  | "neutral";

export type Topic =
  | "work"
  | "school"
  | "love"
  | "family"
  | "friends"
  | "money"
  | "sleep"
  | "food"
  | "health"
  | "holidays"
  | "santa";

export type Plan = "cheer-up" | "celebrate" | "tease" | "grumpy" | "mood-swing";

export type Reading = {
  mood: UserMood;
  topic: Topic | null;
  unhappy: boolean;
  plan: Plan;
  /** Santa's face while he talks. */
  face: Face;
  /** Santa adds a joke from his joke book, then laughs at it. */
  joke: boolean;
  askedForJoke?: boolean;
};

const moodWords: [UserMood, RegExp][] = [
  ["rude", /\b(shut up|stupid santa|you(?:'re| are) (?:dumb|stupid|useless|annoying|boring|creepy)|hate you|fat santa|go away)\b/i],
  ["sad", /\b(not (?:feeling )?(?:good|great|happy|ok|okay|fine)|sad|down|depress\w*|cry\w*|tears|upset|miserable|heartbroken|broke up|dumped|lost my|miss (?:him|her|them)|grief|grieving|hurt|awful|terrible|worst|bad day)\b/i],
  ["anxious", /\b(anxious|anxiety|nervous|worr\w*|stress\w*|scared|afraid|panic\w*|overwhelm\w*|pressure|deadline|exam|interview|can't cope)\b/i],
  ["angry", /\b(angry|mad|furious|annoyed|pissed|hate|rage|irritat\w*|frustrat\w*|unfair)\b/i],
  ["lonely", /\b(lonely|alone|no friends|nobody|no one|left out|ignored|isolated)\b/i],
  ["tired", /\b(tired|exhausted|sleepy|burn(?:ed|t) out|burnout|drained|no energy|can't sleep|insomnia)\b/i],
  ["bored", /\b(bored|boring|nothing to do|meh|whatever)\b/i],
  ["excited", /\b(guess what(?!'s| is| i'm| am| i think)|got the job|promot\w*|engaged|pregnant|won|passed|accepted|can't believe|omg|amazing news)\b/i],
  ["happy", /\b(happy|great|good|awesome|amazing|love it|excited|glad|proud|fun|yay|wonderful|fantastic|nice|haha|lol)\b/i],
];

const topicWords: [Topic, RegExp][] = [
  ["work", /\b(work|job|boss|office|meeting|coworker|colleague|deadline|client|shift|career|promot\w*|fired|interview)\b/i],
  ["school", /\b(school|exam|test|homework|class|teacher|grade|college|uni|university|study|studying|assignment)\b/i],
  ["love", /\b(boyfriend|girlfriend|crush|date|dating|partner|husband|wife|broke up|dumped|love life|relationship|ex)\b/i],
  ["family", /\b(mom|mum|dad|parents?|brother|sister|family|kids?|son|daughter|grandma|grandpa|in-laws)\b/i],
  ["friends", /\b(friends?|bestie|mates?|squad|group chat)\b/i],
  ["money", /\b(money|rent|bills?|broke|salary|debt|pay|afford|expensive|budget)\b/i],
  ["sleep", /\b(sleep|tired|insomnia|nap|bed|awake|exhausted)\b/i],
  ["food", /\b(food|eat|ate|hungry|pizza|cookies?|diet|dinner|lunch|snack)\b/i],
  ["health", /\b(sick|ill|doctor|hospital|pain|headache|gym|workout|health)\b/i],
  ["holidays", /\b(christmas|xmas|holiday|gift|present|tree|snow|new year|december)\b/i],
  ["santa", /\b(santa|clown|your beard|north pole|elves|reindeer|rudolph)\b/i],
];

const unhappyMoods: UserMood[] = ["sad", "anxious", "angry", "lonely", "tired"];

/** Read the user's message. `turn` counts user messages so far, from 1. */
export function read(text: string, turn: number): Reading {
  const mood = moodWords.find(([, re]) => re.test(text))?.[0] ?? "neutral";
  const topic = topicWords.find(([, re]) => re.test(text))?.[0] ?? null;
  const unhappy = unhappyMoods.includes(mood);

  if (mood === "rude") {
    return { mood, topic, unhappy: false, plan: "grumpy", face: "grumpy", joke: true };
  }
  if (unhappy) {
    return { mood, topic, unhappy, plan: "cheer-up", face: "concerned", joke: true };
  }
  if (mood === "excited") {
    return { mood, topic, unhappy, plan: "celebrate", face: "surprised", joke: false };
  }
  if (mood === "happy") {
    return { mood, topic, unhappy, plan: "celebrate", face: "jolly", joke: turn % 2 === 0 };
  }
  // Every fourth calm turn, Santa has a mood swing.
  if (turn % 4 === 3) {
    return { mood, topic, unhappy, plan: "mood-swing", face: "jolly", joke: true };
  }
  // Asking for a joke gets a joke. Otherwise, most calm turns get one too.
  const wantsJoke = /\b(joke|funny|make me laugh|cheer me up)\b/i.test(text);
  return {
    mood,
    topic,
    unhappy,
    plan: "tease",
    face: "mischievous",
    joke: wantsJoke || turn % 3 !== 0,
    askedForJoke: wantsJoke,
  };
}

// ---------- Safety ----------

const crisis =
  /\b(kill(?:ing)? myself|suicid\w*|end (?:my|it) (?:life|all)|want(?:ed)? to die|wanna die|better off dead|(?:hurt|harm|cut)(?:ing)? myself|self[- ]?harm|no reason to live|don't want to (?:be alive|live|wake up)|take my (?:own )?life|overdose)\b/i;

export function inCrisis(text: string) {
  return crisis.test(text);
}

export const crisisReply =
  "I'm putting the jokes away. I'm really sorry you're hurting, and I'm glad you said it. " +
  "I'm only a cartoon, so please talk to a real person right now. If you're in danger, call your local emergency number. " +
  "In the US you can call or text 988, in the UK and Ireland call Samaritans on 116 123, and findahelpline.com lists free lines in other countries. " +
  "Is there someone you trust who could be with you tonight?";

// ---------- Built-in lines (used before the model loads, or without WebGPU) ----------

export const jokes = [
  "Why does Santa go down the chimney? Because it soots him.",
  "What do you call Santa's elves? Subordinate clauses.",
  "Why was the snowman looking through the carrots? He was picking his nose.",
  "What do reindeer say before telling a joke? This one's gonna sleigh you.",
  "Why is Christmas just like a day at the office? You do all the work and the fat guy in the suit gets all the credit.",
  "What's Santa's favourite type of music? Wrap.",
  "How does a snowman get to work? By icicle.",
  "What do you call a broke Santa? Saint Nickel-less.",
  "Why did the Christmas tree go to the barber? It needed a trim.",
  "What do elves learn in school? The elf-abet.",
  "Why don't you ever see Santa in hospital? He has private elf care.",
  "What did the gingerbread man put on his bed? A cookie sheet.",
  "What's a clown's favourite Christmas carol? Jingle Smells.",
  "Why did the clown quit the North Pole? He found the job too elf-centred.",
];

const guesses: Record<Topic, string[]> = {
  work: [
    "Let me guess. Someone scheduled a meeting that could have been an email.",
    "I see it in your eyes. Your boss is on my naughty list too, by the way.",
  ],
  school: [
    "Ah, studying. My elves wrote the textbook, and even they don't understand chapter four.",
    "I'm sensing a test-shaped cloud over your head.",
  ],
  love: [
    "Ooh, matters of the heart. Mistletoe causes more trouble than my reindeer.",
    "Let me guess, someone left you on read. Rudolph does it to me every year.",
  ],
  family: [
    "Family! Can't live with them, can't fit them all down one chimney.",
    "My gut says a relative is involved. My gut is very large, so it's usually right.",
  ],
  friends: [
    "Friend drama? The elves have a group chat and it's a war zone.",
    "I'm guessing someone in the group chat is acting up.",
  ],
  money: [
    "Money troubles? Join the club. Do you know what eight reindeer eat?",
    "I sense a wallet that's feeling a little light.",
  ],
  sleep: [
    "You look like someone who stayed up doing something silly. I only work one night a year and I'm still tired.",
    "My clown senses say you need a nap. So do I.",
  ],
  food: [
    "I sense hunger. I've eaten four hundred million cookies, so I'm an expert.",
    "Food is on your mind. Mine too. It's always on my mind. And my beard.",
  ],
  health: [
    "Feeling rough? Even Santa gets the sniffles. Rudolph's nose isn't red for fun.",
    "Your body's asking for some kindness, I reckon.",
  ],
  holidays: [
    "Holiday stress! Wrapping paper is my nemesis too.",
    "I sense tinsel-related tension.",
  ],
  santa: [
    "You want to talk about me? Finally, someone with taste.",
    "Ah, curious about old Santa Clown. My therapist says I overshare. I am the therapist.",
  ],
};

const mysteryGuesses = [
  "Hmm, let me read your mind... I'm getting... socks? Did you want socks? Nobody wants socks.",
  "My clown senses are tingling. There's something you're not telling me.",
  "I'm sensing you came here for wisdom. Unlucky, you got a clown.",
  "Let me guess what's really going on. Something small that's actually something big?",
];

const comforts: Partial<Record<UserMood, string>> = {
  sad: "Aw, that sounds heavy. Sad days count too, and you don't have to fake a smile for me.",
  anxious: "That's a lot of worry to carry. Breathe with me: in through the nose, out through the beard.",
  angry: "I can feel the steam from here. You're allowed to be cross about it.",
  lonely: "Feeling left out stinks. For what it's worth, you've got a clown in your corner now.",
  tired: "You sound worn out. Even sleighs need a rest stop.",
};

const questions = [
  "So, what's really going on?",
  "Am I close?",
  "Tell me more, I'm all ears. And beard.",
  "What would make tonight 1% better?",
  "And how does that make you feel? I've always wanted to ask that.",
];

function pick<T>(list: T[], n: number) {
  return list[Math.abs(n) % list.length];
}

/** A reply built from fixed lines, for when the model isn't available. The joke is added separately. */
export function scriptedReply(r: Reading, turn: number, name: string) {
  const guess = r.topic ? pick(guesses[r.topic], turn) : pick(mysteryGuesses, turn);
  const question = pick(questions, turn + 1);

  switch (r.plan) {
    case "cheer-up":
      return `${comforts[r.mood] ?? "That sounds hard."} ${guess}`;
    case "celebrate":
      return r.mood === "excited"
        ? `WHAT?! ${name}, that's brilliant! I'm moving you to the nice list right now. ${question}`
        : `Ho ho, I love that for you! ${guess} ${question}`;
    case "grumpy":
      return `Rude! That's coal for you, ${name}. ...Fine, I forgive you.`;
    case "mood-swing":
      return `...Sorry, my evil twin took over for a second. ${guess}`;
    default:
      return r.joke ? guess : `${guess} ${question}`;
  }
}

const jokeLeadIns: Record<Plan, string[]> = {
  "cheer-up": ["Here's one to cheer you up:", "Doctor's orders, one joke:", "Let me fix this with science:"],
  celebrate: ["This calls for a joke:", "Celebration joke:"],
  tease: ["Anyway, a joke:", "Brace yourself:", "While you think about it:", "Professional opinion:"],
  grumpy: ["Peace offering:", "Here, have a joke instead of coal:"],
  "mood-swing": ["To make it up to you:", "Evil twin's joke:"],
};

/** The joke Santa adds to a reply. Walks through the joke book so it rarely repeats. */
export function jokeFor(r: Reading, turn: number, name: string) {
  const leadIn = r.askedForJoke ? "Okay, a proper one:" : pick(jokeLeadIns[r.plan], turn);
  return `${leadIn} ${pick(jokes, turn + name.length * 5)}`;
}

// ---------- Model prompt ----------

const planHints: Record<Plan, string> = {
  "cheer-up":
    "They seem unhappy. Show you heard exactly what they said, with warmth and one playful touch. Then make one cheeky guess about what's really behind it.",
  celebrate:
    "They seem happy. Celebrate with them loudly and playfully, then ask one curious question.",
  tease:
    "Make one specific, cheeky guess about what they're really thinking or feeling, like a mischievous mind reader. Start with 'I bet' or 'Let me guess'.",
  grumpy:
    "They were rude to you. Act briefly offended and threaten them with coal, then forgive them.",
  "mood-swing":
    "You just shouted 'Bah, humbug!' in a fake mood swing. Now snap back to jolly: say sorry, your evil twin took over. Then make one cheeky guess about what they're really thinking.",
};

export function systemPrompt(name: string, r: Reading) {
  const topic = r.topic ? ` It might be about ${r.topic}.` : "";
  return [
    "You are Santa Clown: Santa Claus, who now works as a circus clown. You are joyful, cheeky and a little naughty. You act like a pocket psychologist who guesses what people are really thinking.",
    `You are talking to ${name}. They seem ${moodLabels[r.mood]}.${topic}`,
    r.askedForJoke
      ? "They asked for a joke. Write one short, cheeky line about them needing a laugh. Don't tell the joke yet."
      : planHints[r.plan],
    r.joke ? "Do not tell a joke: you will tell one right after." : "",
    "Write at most 2 short sentences, under 40 words. Talk like a person, warm and silly. Never be mean about looks, body or identity. No swearing, no romance, no emoji, no lists, no actions in asterisks. Never diagnose anything or claim to be a real therapist.",
    'Example. User: "My exam is tomorrow." Santa: "Ooh, exam eve! I bet you\'ve reread the same page four times and absorbed nothing but vibes."',
    'Example. User: "I had a great day." Santa: "Ho ho, look at you glowing! Let me guess, someone finally laughed at your jokes?"',
  ]
    .filter(Boolean)
    .join("\n");
}

/** The face Santa settles into after speaking. */
export function restingFace(r: Reading): Face {
  if (r.plan === "cheer-up") return "jolly";
  if (r.plan === "grumpy" || r.plan === "mood-swing") return "mischievous";
  return r.plan === "tease" ? "mischievous" : "jolly";
}

export const moodLabels: Record<UserMood, string> = {
  sad: "a bit blue",
  anxious: "worried",
  angry: "fired up",
  lonely: "lonely",
  tired: "worn out",
  bored: "bored",
  happy: "happy",
  excited: "buzzing",
  rude: "cheeky",
  neutral: "hard to read",
};
