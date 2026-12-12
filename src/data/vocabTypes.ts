import type {CEFRLevel} from '../types/curriculum';

export type AnimeSceneKey =
  | 'greetings'
  | 'cafe'
  | 'city'
  | 'market'
  | 'study'
  | 'executive';

export interface WordGloss {
  w: string;
  m: string;
}

/**
 * Compact chapter vocabulary tuple:
 * [term, phonetic, translation, partOfSpeech, termGloss, exampleNative, exampleEnglish, exampleGloss, note]
 * Gloss strings use "word=meaning|word2=meaning2" so every multi-word phrase & sentence
 * displays a clear word-by-word literal translation.
 */
export type VocabTuple = readonly [
  term: string,
  phonetic: string,
  translation: string,
  pos: string,
  termGloss: string,
  exNative: string,
  exEnglish: string,
  exGloss: string,
  note: string,
];

export type ChapterBank = readonly VocabTuple[][]; // 36 chapters × 16 items each

export interface ChapterTopicMeta {
  unitNumber: number;
  level: CEFRLevel;
  unitTitle: string;
  grammarTitle: string;
  grammarRule: string;
  scene: AnimeSceneKey;
  lessonTitles: readonly [string, string, string, string];
  lessonFocus: readonly [string, string, string, string];
}

export const CHAPTER_TOPICS: readonly ChapterTopicMeta[] = [
  // ======================== A1 (Chapters 1–6) ========================
  {
    unitNumber: 1,
    level: 'A1',
    unitTitle: 'Greetings & Politeness',
    grammarTitle: 'Warm Openers & Polite Words',
    grammarRule: 'Start with simple single greeting words, then pair them with polite words like please and thank you.',
    scene: 'greetings',
    lessonTitles: [
      'Basic Hello & Goodbye',
      'Please, Sorry & Yes/No',
      'Simple Polite Pairs',
      'First Greeting Conversation',
    ],
    lessonFocus: ['Core Words', 'Polite Words', 'Word Pairs', 'First Dialogue'],
  },
  {
    unitNumber: 2,
    level: 'A1',
    unitTitle: 'Numbers 1–100 & Counting',
    grammarTitle: 'Counting Things Step by Step',
    grammarRule: 'Learn small numbers first, then place a number right before a noun to count everyday items.',
    scene: 'cafe',
    lessonTitles: [
      'Numbers One to Five',
      'Numbers Six to Hundred',
      'Counting Everyday Items',
      'Asking How Many & Prices',
    ],
    lessonFocus: ['Small Numbers', 'Larger Numbers', 'Number + Noun', 'Real Counting'],
  },
  {
    unitNumber: 3,
    level: 'A1',
    unitTitle: 'Time, Days & Daily Moments',
    grammarTitle: 'When Things Happen',
    grammarRule: 'Simple time words like today, tomorrow, and now sit cleanly near the start or end of a short sentence.',
    scene: 'study',
    lessonTitles: [
      'Today, Tomorrow & Now',
      'Morning, Afternoon & Night',
      'Simple Time Phrases',
      'Asking & Telling the Time',
    ],
    lessonFocus: ['Core Time Words', 'Parts of Day', 'Time Combinations', 'Time Dialogue'],
  },
  {
    unitNumber: 4,
    level: 'A1',
    unitTitle: 'Water, Tea & Café Drinks',
    grammarTitle: 'Asking Kindly for Drinks',
    grammarRule: 'Combine a drink noun with a simple adjective like cold or hot, plus please, to order smoothly.',
    scene: 'cafe',
    lessonTitles: [
      'Water, Tea, Coffee & Milk',
      'Cup, Glass, Hot & Cold',
      'Ordering Simple Drinks',
      'At the Café Counter',
    ],
    lessonFocus: ['Drink Words', 'Table Basics', '2-Word Orders', 'Café Dialogue'],
  },
  {
    unitNumber: 5,
    level: 'A1',
    unitTitle: 'Family, Friends & People',
    grammarTitle: 'Talking About Loved Ones',
    grammarRule: 'Place a simple word for my or your with family words to introduce the people in your life.',
    scene: 'greetings',
    lessonTitles: [
      'Mother, Father & Siblings',
      'Friend, Child & Family',
      'My Family & Good Friends',
      'Introducing Someone Warmly',
    ],
    lessonFocus: ['Family Words', 'People Words', 'Possessive Pairs', 'Family Dialogue'],
  },
  {
    unitNumber: 6,
    level: 'A1',
    unitTitle: 'Everyday Items & Belongings',
    grammarTitle: 'Naming What You Carry',
    grammarRule: 'Pair everyday carry nouns with this, that, or my to ask politely where personal items are.',
    scene: 'study',
    lessonTitles: [
      'Bag, Phone, Wallet & Glasses',
      'Watch, Umbrella, Hat & Coat',
      'My Carry Item Pairs',
      'Finding Lost Belongings',
    ],
    lessonFocus: ['Carry Essentials', 'Daily Wear', 'Possessive Items', 'A1 Graduation Prep'],
  },

  // ======================== A2 (Chapters 7–12) ========================
  {
    unitNumber: 7,
    level: 'A2',
    unitTitle: 'Food, Fruit & Everyday Meals',
    grammarTitle: 'Describing Fresh Food',
    grammarRule: 'Pair simple food nouns with taste words like fresh, sweet, or warm to build easy meal requests.',
    scene: 'market',
    lessonTitles: [
      'Bread, Rice, Soup & Fruit',
      'Fresh, Sweet, Salt & Meal',
      'Simple Meal Combinations',
      'Ordering a Warm Meal',
    ],
    lessonFocus: ['Staple Foods', 'Taste & Meals', 'Food Phrases', 'Dining Dialogue'],
  },
  {
    unitNumber: 8,
    level: 'A2',
    unitTitle: 'Home, Rooms & Daily Objects',
    grammarTitle: 'Where Things Are at Home',
    grammarRule: 'Use simple location words like in or on with room and furniture names to describe everyday objects.',
    scene: 'study',
    lessonTitles: [
      'House, Room, Door & Window',
      'Table, Chair, Key & Book',
      'On the Table & In the Bag',
      'Finding Things at Home',
    ],
    lessonFocus: ['Home Spaces', 'Daily Objects', 'Simple Locations', 'Home Dialogue'],
  },
  {
    unitNumber: 9,
    level: 'A2',
    unitTitle: 'Everyday Action Verbs',
    grammarTitle: 'Doing Things Every Day',
    grammarRule: 'Start with clear present-tense action verbs like go, eat, read, and help in short subject-verb phrases.',
    scene: 'study',
    lessonTitles: [
      'Go, Come, Eat & Drink',
      'Read, Write, Open & Help',
      'Short Action Combinations',
      'Talking About Daily Actions',
    ],
    lessonFocus: ['Core Verbs', 'Active Verbs', 'Verb + Object', 'Action Dialogue'],
  },
  {
    unitNumber: 10,
    level: 'A2',
    unitTitle: 'Colors, Sizes & Descriptions',
    grammarTitle: 'Adding Clear Details',
    grammarRule: 'Match a descriptive word like big, small, new, or blue directly with a noun you already know.',
    scene: 'market',
    lessonTitles: [
      'White, Black, Red & Blue',
      'Big, Small, New & Good',
      'Color & Size Pairs',
      'Describing What You See',
    ],
    lessonFocus: ['Color Words', 'Size & Quality', 'Noun + Adjective', 'Description Flow'],
  },
  {
    unitNumber: 11,
    level: 'A2',
    unitTitle: 'Weather, Sky & Nature',
    grammarTitle: 'Commenting on the Day',
    grammarRule: 'Combine weather nouns and light adjectives to talk naturally about sun, rain, and outdoor plans.',
    scene: 'city',
    lessonTitles: [
      'Sun, Rain, Wind & Sky',
      'Tree, Sea, Warm & Cool',
      'Weather Combinations',
      'Talking About Today’s Weather',
    ],
    lessonFocus: ['Weather Words', 'Nature Words', 'Weather Pairs', 'Weather Dialogue'],
  },
  {
    unitNumber: 12,
    level: 'A2',
    unitTitle: 'Cooking, Kitchen & Recipes',
    grammarTitle: 'Simple Kitchen Steps',
    grammarRule: 'Link gentle kitchen verbs like wash, cut, and heat with ingredients to follow an easy recipe.',
    scene: 'market',
    lessonTitles: [
      'Kitchen, Pan, Spoon & Bowl',
      'Wash, Cut, Boil & Taste',
      'Cooking Step Pairs',
      'Making Dinner Together',
    ],
    lessonFocus: ['Kitchen Tools', 'Cooking Verbs', 'Recipe Steps', 'A2 Graduation Prep'],
  },

  // ======================== B1 (Chapters 13–18) ========================
  {
    unitNumber: 13,
    level: 'B1',
    unitTitle: 'City Places & Directions',
    grammarTitle: 'Navigating Streets Clearly',
    grammarRule: 'Combine turn or go with left, right, straight, and city landmarks to give or follow directions.',
    scene: 'city',
    lessonTitles: [
      'Street, Park, Bank & Bridge',
      'Left, Right, Straight & Near',
      'Simple Direction Phrases',
      'Asking Locals the Way',
    ],
    lessonFocus: ['City Places', 'Direction Words', 'Turn Phrases', 'Street Dialogue'],
  },
  {
    unitNumber: 14,
    level: 'B1',
    unitTitle: 'Trains, Buses & Travel',
    grammarTitle: 'Getting Around Smoothly',
    grammarRule: 'Connect transport nouns with ticket, platform, and arrival verbs for calm station conversations.',
    scene: 'city',
    lessonTitles: [
      'Train, Bus, Ticket & Station',
      'Platform, Seat, Arrive & Leave',
      'Travel Combinations',
      'Buying a Ticket at the Station',
    ],
    lessonFocus: ['Transit Words', 'Station Words', 'Ticket Phrases', 'Station Dialogue'],
  },
  {
    unitNumber: 15,
    level: 'B1',
    unitTitle: 'Hotels & Checking In',
    grammarTitle: 'Polite Stays & Requests',
    grammarRule: 'Use I have or could I have with room, reservation, and floor words when checking into a hotel.',
    scene: 'greetings',
    lessonTitles: [
      'Hotel, Reservation & Key Card',
      'Floor, Quiet, Towel & Stay',
      'Checking-In Combinations',
      'Speaking at Reception',
    ],
    lessonFocus: ['Hotel Basics', 'Room Comfort', 'Check-In Pairs', 'Reception Dialogue'],
  },
  {
    unitNumber: 16,
    level: 'B1',
    unitTitle: 'Shopping, Clothes & Prices',
    grammarTitle: 'Asking Sizes & Prices',
    grammarRule: 'Pair clothing nouns with size, color, cheap, or expensive to browse local markets comfortably.',
    scene: 'market',
    lessonTitles: [
      'Shop, Price, Cash & Card',
      'Shirt, Shoes, Coat & Size',
      'Shopping Combinations',
      'Buying Clothes Politely',
    ],
    lessonFocus: ['Payment Words', 'Clothing Words', 'Market Phrases', 'Shop Dialogue'],
  },
  {
    unitNumber: 17,
    level: 'B1',
    unitTitle: 'Body, Health & Pharmacy',
    grammarTitle: 'Explaining How You Feel',
    grammarRule: 'Keep health expressions simple by naming the body part or feeling before asking kindly for rest or care.',
    scene: 'study',
    lessonTitles: [
      'Head, Hand, Eye & Heart',
      'Tired, Pain, Medicine & Doctor',
      'Health & Rest Phrases',
      'B1 Pharmacy Check-In',
    ],
    lessonFocus: ['Body Words', 'Care Words', 'Wellness Pairs', 'Pharmacy Dialogue'],
  },
  {
    unitNumber: 18,
    level: 'B1',
    unitTitle: 'Events, Parties & Invitations',
    grammarTitle: 'Inviting Friends Warmly',
    grammarRule: 'Combine invite, join, bring, and celebration nouns to coordinate gatherings with warm manners.',
    scene: 'greetings',
    lessonTitles: [
      'Party, Gift, Birthday & Toast',
      'Invite, Join, Celebrate & Welcome',
      'Invitation Word Pairs',
      'Planning a Warm Gathering',
    ],
    lessonFocus: ['Event Nouns', 'Social Verbs', 'Invite Phrases', 'B1 Graduation Prep'],
  },

  // ======================== B2 (Chapters 19–24) ========================
  {
    unitNumber: 19,
    level: 'B2',
    unitTitle: 'Work, Office & Daily Schedule',
    grammarTitle: 'Coordinating Everyday Work',
    grammarRule: 'Pair core workplace nouns like meeting and project with clear timing and action verbs.',
    scene: 'executive',
    lessonTitles: [
      'Office, Meeting & Colleague',
      'Project, Plan, Email & Task',
      'Workplace Combinations',
      'Checking Team Schedules',
    ],
    lessonFocus: ['Team Nouns', 'Workflow Nouns', 'Office Phrases', 'Team Dialogue'],
  },
  {
    unitNumber: 20,
    level: 'B2',
    unitTitle: 'Hobbies, Music & Weekends',
    grammarTitle: 'Sharing What You Enjoy',
    grammarRule: 'Link simple enjoyment verbs with music, reading, cooking, and weekend leisure nouns.',
    scene: 'cafe',
    lessonTitles: [
      'Music, Song, Movie & Sport',
      'Cook, Paint, Walk & Weekend',
      'Leisure Combinations',
      'Chatting About Hobbies',
    ],
    lessonFocus: ['Arts & Sport', 'Weekend Actions', 'Hobby Pairs', 'Leisure Dialogue'],
  },
  {
    unitNumber: 21,
    level: 'B2',
    unitTitle: 'Feelings & Warm Reactions',
    grammarTitle: 'Expressing Emotion Naturally',
    grammarRule: 'Use I feel or I am with clear emotion adjectives to react warmly in everyday conversations.',
    scene: 'greetings',
    lessonTitles: [
      'Happy, Calm, Sad & Excited',
      'Grateful, Proud, Kind & Patient',
      'Emotional Combinations',
      'Sharing How You Feel',
    ],
    lessonFocus: ['Core Feelings', 'Warm Traits', 'Reaction Pairs', 'Empathy Dialogue'],
  },
  {
    unitNumber: 22,
    level: 'B2',
    unitTitle: 'Reasons, Sequence & Stories',
    grammarTitle: 'Connecting Events Smoothly',
    grammarRule: 'Bridge two short ideas using simple connectors like first, then, because, and finally.',
    scene: 'study',
    lessonTitles: [
      'First, Then, Always & Finally',
      'Because, Story, Memory & Change',
      'Story Connector Phrases',
      'Telling a Short Story',
    ],
    lessonFocus: ['Sequence Words', 'Story Words', 'Connector Pairs', 'Story Dialogue'],
  },
  {
    unitNumber: 23,
    level: 'B2',
    unitTitle: 'Helping & Everyday Solutions',
    grammarTitle: 'Solving Small Issues Kindly',
    grammarRule: 'Combine polite help verbs like explain, repeat, and fix with clear everyday objects.',
    scene: 'city',
    lessonTitles: [
      'Problem, Solution & Advice',
      'Explain, Repeat, Fix & Together',
      'Helpful Combinations',
      'Everyday Support Chat',
    ],
    lessonFocus: ['Solution Nouns', 'Helpful Verbs', 'Support Phrases', 'Support Dialogue'],
  },
  {
    unitNumber: 24,
    level: 'B2',
    unitTitle: 'Media, Books & Sharing Ideas',
    grammarTitle: 'Discussing What You Read',
    grammarRule: 'Pair article, book, and chapter nouns with recommend and summarize verbs to swap insights smoothly.',
    scene: 'study',
    lessonTitles: [
      'Book, Newspaper, Radio & Page',
      'Read, Recommend, Share & Learn',
      'Media Recommendation Pairs',
      'Book & Podcast Chat',
    ],
    lessonFocus: ['Reading Words', 'Sharing Verbs', 'Review Phrases', 'B2 Graduation Prep'],
  },

  // ======================== C1 (Chapters 25–30) ========================
  {
    unitNumber: 25,
    level: 'C1',
    unitTitle: 'Opinions & Tactful Agreement',
    grammarTitle: 'Sharing Views Respectfully',
    grammarRule: 'Soften opinions with phrases like in my view and however so disagreements stay warm and clear.',
    scene: 'executive',
    lessonTitles: [
      'Opinion, Agree, Fair & Clear',
      'However, Although & Maybe',
      'Balanced Viewpoint Pairs',
      'Sharing an Honest View',
    ],
    lessonFocus: ['Stance Words', 'Contrast Words', 'Tactful Pairs', 'Discussion Dialogue'],
  },
  {
    unitNumber: 26,
    level: 'C1',
    unitTitle: 'Teamwork, Goals & Quality',
    grammarTitle: 'Aligning on Shared Goals',
    grammarRule: 'Pair goal and priority nouns with supportive action verbs to guide group decisions clearly.',
    scene: 'executive',
    lessonTitles: [
      'Goal, Quality, Choice & Result',
      'Priority, Effort & Support',
      'Alignment Combinations',
      'Reviewing Team Progress',
    ],
    lessonFocus: ['Goal Nouns', 'Team Values', 'Progress Pairs', 'Team Review'],
  },
  {
    unitNumber: 27,
    level: 'C1',
    unitTitle: 'Technology & Digital Life',
    grammarTitle: 'Everyday Digital Fluency',
    grammarRule: 'Keep tech talk approachable by linking device nouns with simple verbs like save, send, and update.',
    scene: 'study',
    lessonTitles: [
      'Screen, Message, File & Network',
      'Search, Update, Battery & Password',
      'Digital Action Phrases',
      'Troubleshooting Together',
    ],
    lessonFocus: ['Device Words', 'Digital Safety', 'Tech Phrases', 'Tech Dialogue'],
  },
  {
    unitNumber: 28,
    level: 'C1',
    unitTitle: 'Culture, Traditions & Community',
    grammarTitle: 'Appreciating Local Customs',
    grammarRule: 'Connect cultural nouns like festival, guest, and tradition with expressions of respect and warmth.',
    scene: 'market',
    lessonTitles: [
      'Culture, Tradition & Festival',
      'Neighbor, Guest, Respect & Art',
      'Community Combinations',
      'Talking About Local Customs',
    ],
    lessonFocus: ['Heritage Words', 'Hospitality', 'Cultural Pairs', 'Community Dialogue'],
  },
  {
    unitNumber: 29,
    level: 'C1',
    unitTitle: 'Plans, Hopes & Possibilities',
    grammarTitle: 'Looking Ahead With Clarity',
    grammarRule: 'Express future possibilities smoothly with hope, prepare, and if-clauses built from simple words.',
    scene: 'study',
    lessonTitles: [
      'Future, Hope, Dream & Journey',
      'Prepare, Decide & Opportunity',
      'Forward-Looking Phrases',
      'Future Plans Chat',
    ],
    lessonFocus: ['Vision Words', 'Planning Verbs', 'Future Pairs', 'Future Dialogue'],
  },
  {
    unitNumber: 30,
    level: 'C1',
    unitTitle: 'Leadership, Feedback & Clarity',
    grammarTitle: 'Guiding Teams Constructively',
    grammarRule: 'Balance direct feedback with appreciation by pairing constructive verbs with shared goals.',
    scene: 'executive',
    lessonTitles: [
      'Feedback, Vision, Trust & Clarity',
      'Encourage, Listen, Guide & Improve',
      'Constructive Review Pairs',
      'Executive Feedback Check-In',
    ],
    lessonFocus: ['Leadership Nouns', 'Coaching Verbs', 'Feedback Pairs', 'C1 Graduation Prep'],
  },

  // ======================== C2 (Chapters 31–36) ========================
  {
    unitNumber: 31,
    level: 'C2',
    unitTitle: 'Agreements & Calm Negotiation',
    grammarTitle: 'Reaching Fair Terms',
    grammarRule: 'State conditions cleanly and protect mutual benefit with precise, calm wording.',
    scene: 'executive',
    lessonTitles: [
      'Agreement, Term & Proposal',
      'Condition, Mutual & Confirm',
      'Negotiation Combinations',
      'Confirming Shared Terms',
    ],
    lessonFocus: ['Contract Nouns', 'Fair Conditions', 'Deal Phrases', 'Negotiation Dialogue'],
  },
  {
    unitNumber: 32,
    level: 'C2',
    unitTitle: 'Principles, Trust & Responsibility',
    grammarTitle: 'Speaking With Integrity',
    grammarRule: 'Pair abstract values like trust, truth, and responsibility with clear everyday commitments.',
    scene: 'study',
    lessonTitles: [
      'Rule, Principle, Trust & Truth',
      'Promise, Evidence & Safety',
      'Integrity Combinations',
      'Clarifying Standards',
    ],
    lessonFocus: ['Value Nouns', 'Proof & Care', 'Standard Phrases', 'Ethics Dialogue'],
  },
  {
    unitNumber: 33,
    level: 'C2',
    unitTitle: 'Analysis, Contrast & Precision',
    grammarTitle: 'Comparing Ideas Sharply',
    grammarRule: 'Separate cause from effect and highlight subtle differences using crisp analytical phrases.',
    scene: 'executive',
    lessonTitles: [
      'Cause, Effect, Detail & Pattern',
      'Compare, Summary & Context',
      'Analytical Combinations',
      'Presenting Clear Insights',
    ],
    lessonFocus: ['Logic Nouns', 'Comparison Words', 'Insight Pairs', 'Analysis Dialogue'],
  },
  {
    unitNumber: 34,
    level: 'C2',
    unitTitle: 'Idioms & Everyday Wisdom',
    grammarTitle: 'Literal Words Behind Idioms',
    grammarRule: 'See each individual word inside famous idioms so the figurative image makes instant sense.',
    scene: 'greetings',
    lessonTitles: [
      'Wisdom & Patience Idioms',
      'Effort & Action Idioms',
      'Warmth & Friendship Sayings',
      'Using Idioms Naturally',
    ],
    lessonFocus: ['Classic Proverbs', 'Action Idioms', 'Social Sayings', 'Idiom Dialogue'],
  },
  {
    unitNumber: 35,
    level: 'C2',
    unitTitle: 'Natural Poise & Native Mastery',
    grammarTitle: 'Graceful High-Fluency Speech',
    grammarRule: 'Blend effortless connectors, diplomatic warmth, and crystal clarity across any conversation.',
    scene: 'executive',
    lessonTitles: [
      'Graceful Transitional Phrases',
      'Nuanced Diplomatic Responses',
      'Polished Closing Expressions',
      'Native Poise Conversation',
    ],
    lessonFocus: ['Flow Connectors', 'Diplomatic Tact', 'Closing Poise', 'Mastery Dialogue'],
  },
  {
    unitNumber: 36,
    level: 'C2',
    unitTitle: 'Storytelling & Native Eloquence',
    grammarTitle: 'Crafting Vivid Narratives',
    grammarRule: 'Weave subtle timing cues, vivid metaphors, and reflective nuance to captivate any native listener.',
    scene: 'executive',
    lessonTitles: [
      'Voice, Rhythm, Tone & Nuance',
      'Evoke, Reflect, Conclude & Inspire',
      'Eloquent Narrative Pairs',
      'C2 Grand Graduation Keynote',
    ],
    lessonFocus: ['Rhetoric Craft', 'Storytelling Verbs', 'Narrative Flair', 'Final Graduation Prep'],
  },
];

export function parseWordGloss(raw: string): WordGloss[] {
  if (!raw.trim()) return [];
  return raw
    .split('|')
    .map((chunk) => {
      const eqIdx = chunk.indexOf('=');
      if (eqIdx === -1) {
        return {w: chunk.trim(), m: ''};
      }
      return {
        w: chunk.slice(0, eqIdx).trim(),
        m: chunk.slice(eqIdx + 1).trim(),
      };
    })
    .filter((entry) => entry.w.length > 0 && entry.m.length > 0);
}
