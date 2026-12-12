export interface CoreLexiconItem {
  term: string;
  phonetic: string;
  translation: string;
  partOfSpeech: string;
  exampleNative: string;
  exampleEnglish: string;
  note: string;
}

export interface LanguageLexiconPack {
  numbers: CoreLexiconItem[];
  timeDays: CoreLexiconItem[];
  essentials: CoreLexiconItem[];
  verbs: CoreLexiconItem[];
  travel: CoreLexiconItem[];
  grammarTips: {
    A1: string;
    A2: string;
    B1: string;
    B2: string;
    C1: string;
    C2: string;
  };
}

export const DEEP_LEXICON: Record<string, LanguageLexiconPack> = {
  spanish: {
    numbers: [
      {term: 'Uno / Dos / Tres', phonetic: 'OO-noh / dohs / trehs', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Quiero dos cafés, por favor.', exampleEnglish: 'I want two coffees, please.', note: '"Uno" shortens to "un" before masculine nouns.'},
      {term: 'Cuatro / Cinco', phonetic: 'KWAH-troh / THEEN-koh', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Faltan cinco minutos.', exampleEnglish: 'Five minutes remain.', note: 'Numbers stay invariable in plural counts.'},
      {term: 'Diez / Veinte', phonetic: 'dyehs / BEYN-teh', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Son veinte euros.', exampleEnglish: 'It is twenty euros.', note: 'Pronounce "v" softly like a gentle "b".'},
    ],
    timeDays: [
      {term: 'Hoy / Mañana', phonetic: 'oy / mah-NYAH-nah', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'Nos vemos mañana por la mañana.', exampleEnglish: 'See you tomorrow morning.', note: '"Mañana" means both morning and tomorrow depending on context.'},
      {term: 'Ahora mismo', phonetic: 'ah-OH-rah MEES-moh', translation: 'Right now', partOfSpeech: 'Time phrase', exampleNative: 'Salgo ahora mismo.', exampleEnglish: 'I am leaving right now.', note: '"Mismo" adds immediacy.'},
      {term: '¿Qué hora es?', phonetic: 'keh OH-rah ehs', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Disculpe, ¿qué hora es?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with "Es la una" (1:00) or "Son las tres" (3:00).'},
    ],
    essentials: [
      {term: 'Agua', phonetic: 'AH-gwah', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'Un vaso de agua fría, por favor.', exampleEnglish: 'A glass of cold water, please.', note: 'Uses "el agua" in singular despite being feminine.'},
      {term: 'No entiendo', phonetic: 'noh ehn-TYEHN-doh', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Perdón, no entiendo esa palabra.', exampleEnglish: 'Sorry, I do not understand that word.', note: 'Pair with "¿Puede repetir?" (Can you repeat?).'},
      {term: '¿Dónde está...?', phonetic: 'DOHN-deh ehs-TAH', translation: 'Where is...?', partOfSpeech: 'Question', exampleNative: '¿Dónde está la salida?', exampleEnglish: 'Where is the exit?', note: 'Always use "estar" for physical locations.'},
    ],
    verbs: [
      {term: 'Querer (quiero)', phonetic: 'keh-RER (KYEH-roh)', translation: 'To want (I want)', partOfSpeech: 'Verb', exampleNative: 'Quiero aprender español cada día.', exampleEnglish: 'I want to learn Spanish every day.', note: 'Stem changes e -> ie in present singular.'},
      {term: 'Necesitar (necesito)', phonetic: 'neh-theh-see-TAR', translation: 'To need (I need)', partOfSpeech: 'Verb', exampleNative: 'Necesito un billete de ida.', exampleEnglish: 'I need a one-way ticket.', note: 'Regular -ar verb conjugation.'},
      {term: 'Hablar (hablo)', phonetic: 'ah-BLAR (AH-bloh)', translation: 'To speak (I speak)', partOfSpeech: 'Verb', exampleNative: 'Hablo un poco de español.', exampleEnglish: 'I speak a little Spanish.', note: 'Initial "h" is always silent.'},
    ],
    travel: [
      {term: 'El billete / El tren', phonetic: 'ehl bee-YEH-teh / ehl trehn', translation: 'The ticket / The train', partOfSpeech: 'Noun', exampleNative: 'El tren sale del andén cuatro.', exampleEnglish: 'The train leaves from platform four.', note: 'In Latin America, "boleto" is commonly used for ticket.'},
      {term: 'La reserva', phonetic: 'lah reh-SEHR-bah', translation: 'The reservation', partOfSpeech: 'Noun', exampleNative: 'Tengo una reserva a mi nombre.', exampleEnglish: 'I have a reservation under my name.', note: 'Works at hotels and restaurants.'},
    ],
    grammarTips: {
      A1: 'Nouns carry grammatical gender (el / la). Match adjectives and articles to the noun ending.',
      A2: 'Use "estar" for locations and temporary states, and "ser" for identity, origin, and time.',
      B1: 'Use the preterite for completed past actions and the imperfect for ongoing background habits.',
      B2: 'Trigger the subjunctive after expressions of doubt, desire, or recommendation (quiero que...).',
      C1: 'Conditional clauses with "siempre y cuando" and "a menos que" always govern the subjunctive.',
      C2: 'Master literary connectors like "de ahí que", "no obstante", and "por ende" for executive cohesion.',
    },
  },
  french: {
    numbers: [
      {term: 'Un / Deux / Trois', phonetic: 'uhn / duh / trwah', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Deux billets, s’il vous plaît.', exampleEnglish: 'Two tickets, please.', note: 'Final "x" and "s" are silent unless linking into a vowel.'},
      {term: 'Quatre / Cinq', phonetic: 'KAH-truh / sahnk', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Dans cinq minutes.', exampleEnglish: 'In five minutes.', note: 'Keep nasal "cinq" crisp.'},
      {term: 'Dix / Vingt', phonetic: 'dees / vehn', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Il est dix heures.', exampleEnglish: 'It is ten o’clock.', note: '"Dix" softens to "z" before vowels (dix heures).'},
    ],
    timeDays: [
      {term: 'Aujourd’hui / Demain', phonetic: 'oh-zhoor-DWEE / duh-MEHN', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'À demain matin !', exampleEnglish: 'See you tomorrow morning!', note: 'Warm everyday farewell.'},
      {term: 'Maintenant', phonetic: 'mehn-tuh-NAHN', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'Nous partons maintenant.', exampleEnglish: 'We are leaving now.', note: 'Notice the silent final "t".'},
      {term: 'Quelle heure est-il ?', phonetic: 'kehl uhr eh-TEEL', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Pardon, quelle heure est-il ?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with "Il est..." + hour.'},
    ],
    essentials: [
      {term: 'De l’eau', phonetic: 'duh LOH', translation: 'Some water', partOfSpeech: 'Noun', exampleNative: 'Une carafe d’eau, s’il vous plaît.', exampleEnglish: 'A carafe of tap water, please.', note: 'Tap water is complimentary in French cafés.'},
      {term: 'Je ne comprends pas', phonetic: 'zhuh nuh kohn-PRAHN pah', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Désolé, je ne comprends pas bien.', exampleEnglish: 'Sorry, I do not understand well.', note: 'In fast speech, "ne" often softens.'},
      {term: 'Où est... ?', phonetic: 'oo EH', translation: 'Where is...?', partOfSpeech: 'Question', exampleNative: 'Où est la gare ?', exampleEnglish: 'Where is the train station?', note: 'Always lead with "Bonjour" or "Excusez-moi" first.'},
    ],
    verbs: [
      {term: 'Avoir (j’ai)', phonetic: 'ah-VWAR (zhay)', translation: 'To have (I have)', partOfSpeech: 'Verb', exampleNative: 'J’ai une question simple.', exampleEnglish: 'I have a simple question.', note: 'Also used for age and hunger (j’ai faim).'},
      {term: 'Aller (je vais)', phonetic: 'ah-LAY (zhuh veh)', translation: 'To go (I go)', partOfSpeech: 'Verb', exampleNative: 'Je vais au marché.', exampleEnglish: 'I am going to the market.', note: 'Combines with infinitive for near future (je vais partir).'},
      {term: 'Parler (je parle)', phonetic: 'par-LAY (zhuh parl)', translation: 'To speak (I speak)', partOfSpeech: 'Verb', exampleNative: 'Je parle un peu français.', exampleEnglish: 'I speak a little French.', note: 'Regular -er verb pattern.'},
    ],
    travel: [
      {term: 'Le billet / La gare', phonetic: 'luh bee-YEH / lah gar', translation: 'The ticket / The station', partOfSpeech: 'Noun', exampleNative: 'Le train arrive en gare.', exampleEnglish: 'The train arrives at the station.', note: 'Remember to validate paper tickets before boarding.'},
      {term: 'Une réservation', phonetic: 'yoon ray-zehr-vah-SYOHN', translation: 'A reservation', partOfSpeech: 'Noun', exampleNative: 'J’ai une réservation pour deux nuits.', exampleEnglish: 'I have a reservation for two nights.', note: 'All "-tion" nouns are feminine.'},
    ],
    grammarTips: {
      A1: 'French nouns are masculine (le/un) or feminine (la/une); silent final consonants link smoothly onto following vowels.',
      A2: 'Form past events with Passé Composé using avoir or être + past participle.',
      B1: 'Use pronouns "y" (places) and "en" (quantities/de-phrases) to avoid repeating nouns.',
      B2: 'Frame concessions gracefully using "bien que" (+ subjunctive) or "néanmoins".',
      C1: 'Master conditional hypotheses with "à supposer que" and nominalized phrasing.',
      C2: 'Use subject-verb inversion after "encore faut-il" and "peut-être" for elevated register.',
    },
  },
  japanese: {
    numbers: [
      {term: '一 / 二 / 三', phonetic: 'ichi / ni / san', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: '三番ホームです。', exampleEnglish: 'It is platform number three.', note: 'Use native counters (hitotsu, futatsu) when counting general objects.'},
      {term: '四 / 五', phonetic: 'yon / go', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: '五分待ってください。', exampleEnglish: 'Please wait five minutes.', note: '"Yon" is preferred over "shi" in everyday speech.'},
      {term: '十 / 百', phonetic: 'juu / hyaku', translation: 'Ten / Hundred', partOfSpeech: 'Number', exampleNative: '百円ショップです。', exampleEnglish: 'It is a 100-yen shop.', note: 'Clear even syllable timing.'},
    ],
    timeDays: [
      {term: '今日 / 明日', phonetic: 'kyou / ashita', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'また明日会いましょう。', exampleEnglish: 'Let us meet again tomorrow.', note: 'Polite ending "-mashou" invites shared action.'},
      {term: '今', phonetic: 'ima', translation: 'Now', partOfSpeech: 'Time', exampleNative: '今、何時ですか。', exampleEnglish: 'What time is it now?', note: 'Add "-ji" to hours (san-ji = 3 o’clock).'},
      {term: '毎日', phonetic: 'mai-nichi', translation: 'Every day', partOfSpeech: 'Frequency', exampleNative: '毎日日本語を勉強します。', exampleEnglish: 'I study Japanese every day.', note: '"Mai-" prefix means every.'},
    ],
    essentials: [
      {term: 'お水', phonetic: 'o-mi-zu', translation: 'Water (polite)', partOfSpeech: 'Noun', exampleNative: 'お水をください。', exampleEnglish: 'Water, please.', note: 'Prefix "o-" adds everyday politeness.'},
      {term: 'わかりません', phonetic: 'wa-ka-ri-ma-sen', translation: 'I do not understand', partOfSpeech: 'Essential verb', exampleNative: 'すみません、わかりません。', exampleEnglish: 'Excuse me, I do not understand.', note: 'Affirmative is "wakarimasu" (I understand).'},
      {term: 'どこですか', phonetic: 'do-ko de-su ka', translation: 'Where is it?', partOfSpeech: 'Question', exampleNative: '駅はどこですか。', exampleEnglish: 'Where is the station?', note: 'Particle "wa" marks the topic before "doko".'},
    ],
    verbs: [
      {term: '行く (行きます)', phonetic: 'i-ku (i-ki-ma-su)', translation: 'To go', partOfSpeech: 'Verb', exampleNative: '京都へ行きます。', exampleEnglish: 'I am going to Kyoto.', note: 'Verbs always stand at the very end of the sentence.'},
      {term: '食べる (食べます)', phonetic: 'ta-be-ru (ta-be-ma-su)', translation: 'To eat', partOfSpeech: 'Verb', exampleNative: '朝ごはんを食べます。', exampleEnglish: 'I eat breakfast.', note: 'Particle "o" marks the direct object.'},
      {term: '話す (話します)', phonetic: 'ha-na-su (ha-na-shi-ma-su)', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'ゆっくり話してください。', exampleEnglish: 'Please speak slowly.', note: 'Te-form + "kudasai" makes polite requests.'},
    ],
    travel: [
      {term: '切符 / 電車', phonetic: 'kip-pu / den-sha', translation: 'Ticket / Train', partOfSpeech: 'Noun', exampleNative: '電車が来ました。', exampleEnglish: 'The train has arrived.', note: 'Pause briefly on the doubled "pp" in kippu.'},
      {term: '予約', phonetic: 'yo-ya-ku', translation: 'Reservation', partOfSpeech: 'Noun', exampleNative: '予約があります。', exampleEnglish: 'I have a reservation.', note: 'Works for hotels, dining, and seats.'},
    ],
    grammarTips: {
      A1: 'Japanese word order places the verb at the end, and particles (wa, o, ni, de) mark grammatical roles.',
      A2: 'Master the Te-form (~te kudasai) to link actions and make polite requests.',
      B1: 'Use "~n desu" to give natural background explanations and connect softly.',
      B2: 'Contrast options and give collaborative advice using "~ta hou ga ii to omoimasu".',
      C1: 'Distinguish respectful Sonkeigo (elevating others) from humble Kenjōgo (lowering yourself).',
      C2: 'Employ classical connectors like "~mo saru koto nagara" and four-kanji idioms with precision.',
    },
  },
  german: {
    numbers: [
      {term: 'Eins / Zwei / Drei', phonetic: 'aynts / tsvay / dray', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Zwei Kaffee, bitte.', exampleEnglish: 'Two coffees, please.', note: '"Z" is pronounced sharply as "ts".'},
      {term: 'Vier / Fünf', phonetic: 'feer / fyoof', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Um fünf Uhr.', exampleEnglish: 'At five o’clock.', note: '"V" in "vier" sounds like "f".'},
      {term: 'Zehn / Zwanzig', phonetic: 'tsayn / TSVAHN-tsikh', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Das kostet zehn Euro.', exampleEnglish: 'That costs ten euros.', note: 'Compound numbers read units before tens (einundzwanzig = 21).'},
    ],
    timeDays: [
      {term: 'Heute / Morgen', phonetic: 'HOY-teh / MOR-gen', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'Bis morgen!', exampleEnglish: 'See you tomorrow!', note: 'Capitalized "der Morgen" = morning; lowercase "morgen" = tomorrow.'},
      {term: 'Jetzt', phonetic: 'yetst', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'Wir beginnen jetzt.', exampleEnglish: 'We are starting now.', note: 'Crisp "j" sounds like English "y".'},
      {term: 'Wie spät ist es?', phonetic: 'vee shpayt ist es', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Entschuldigung, wie spät ist es?', exampleEnglish: 'Excuse me, what time is it?', note: '"Sp" at the start of a syllable sounds like "shp".'},
    ],
    essentials: [
      {term: 'Das Wasser', phonetic: 'dahs VAH-ser', translation: 'The water', partOfSpeech: 'Noun', exampleNative: 'Ein Glas Wasser ohne Kohlensäure.', exampleEnglish: 'A glass of still water.', note: 'All German nouns are capitalized.'},
      {term: 'Ich verstehe nicht', phonetic: 'ikh fer-SHTAY-eh nikht', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Tut mir leid, ich verstehe nicht.', exampleEnglish: 'Sorry, I do not understand.', note: 'Add "bitte langsamer" (slower, please).'},
      {term: 'Wo ist...?', phonetic: 'voh ist', translation: 'Where is...?', partOfSpeech: 'Question', exampleNative: 'Wo ist der Ausgang?', exampleEnglish: 'Where is the exit?', note: 'Verb always holds second position in main statements.'},
    ],
    verbs: [
      {term: 'Haben (ich habe)', phonetic: 'HAH-ben', translation: 'To have (I have)', partOfSpeech: 'Verb', exampleNative: 'Ich habe Zeit.', exampleEnglish: 'I have time.', note: 'Core auxiliary for Perfekt past tense.'},
      {term: 'Gehen (ich gehe)', phonetic: 'GAY-en', translation: 'To go / walk', partOfSpeech: 'Verb', exampleNative: 'Ich gehe zu Fuß.', exampleEnglish: 'I am going on foot.', note: 'Silent "h" lengthens the preceding vowel.'},
      {term: 'Sprechen (ich spreche)', phonetic: 'SHPREH-khen', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'Sprechen Sie Englisch?', exampleEnglish: 'Do you speak English?', note: 'Formal "Sie" is always capitalized.'},
    ],
    travel: [
      {term: 'Die Fahrkarte / Der Zug', phonetic: 'dee FAR-kar-teh / der tsook', translation: 'The ticket / The train', partOfSpeech: 'Noun', exampleNative: 'Der Zug fährt pünktlich ab.', exampleEnglish: 'The train departs on time.', note: 'Separable verb "abfahren" splits in present tense.'},
      {term: 'Die Reservierung', phonetic: 'dee reh-zer-VEE-roong', translation: 'The reservation', partOfSpeech: 'Noun', exampleNative: 'Ich habe eine Reservierung.', exampleEnglish: 'I have a reservation.', note: 'All nouns ending in "-ung" are feminine.'},
    ],
    grammarTips: {
      A1: 'Capitalize every noun and learn its article (der, die, das) together as one unit.',
      A2: 'In main clauses, the conjugated verb always sits in the second grammatical slot.',
      B1: 'Subordinating conjunctions like "weil" and "dass" send the conjugated verb to the end.',
      B2: 'Structure balanced arguments cleanly with "einerseits ... andererseits" and "deshalb".',
      C1: 'Use nominalizations and passive-substitute constructions ("lässt sich umsetzen") professionally.',
      C2: 'Deploy modal particles (doch, ja, eben) and Konjunktiv II for nuanced executive diplomacy.',
    },
  },
  mandarin: {
    numbers: [
      {term: '一 / 二 / 三', phonetic: 'yī / èr / sān', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: '我要三个。', exampleEnglish: 'I want three.', note: 'Use "liǎng" (两) before measure words for quantity 2.'},
      {term: '四 / 五', phonetic: 'sì / wǔ', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: '五分钟。', exampleEnglish: 'Five minutes.', note: 'Keep 4th tone sharp on sì and dipping 3rd tone on wǔ.'},
      {term: '十 / 百', phonetic: 'shí / bǎi', translation: 'Ten / Hundred', partOfSpeech: 'Number', exampleNative: '二十块钱。', exampleEnglish: 'Twenty yuan.', note: 'Combine tens + ones directly (shíwǔ = 15).'},
    ],
    timeDays: [
      {term: '今天 / 明天', phonetic: 'jīntiān / míngtiān', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: '明天见！', exampleEnglish: 'See you tomorrow!', note: 'Time words appear before the verb.'},
      {term: '现在', phonetic: 'xiànzài', translation: 'Now', partOfSpeech: 'Time', exampleNative: '现在几点？', exampleEnglish: 'What time is it now?', note: '"Diǎn" (点) marks the hour.'},
      {term: '每天', phonetic: 'měitiān', translation: 'Every day', partOfSpeech: 'Frequency', exampleNative: '我每天练习中文。', exampleEnglish: 'I practice Chinese every day.', note: 'Chinese verbs never conjugate for tense.'},
    ],
    essentials: [
      {term: '水', phonetic: 'shuǐ', translation: 'Water', partOfSpeech: 'Noun', exampleNative: '请给我一杯水。', exampleEnglish: 'Please give me a glass of water.', note: 'Hot or warm water (rèshuǐ) is customary.'},
      {term: '我听不懂', phonetic: 'wǒ tīngbudǒng', translation: 'I do not understand (hearing)', partOfSpeech: 'Essential phrase', exampleNative: '不好意思，我听不懂。', exampleEnglish: 'Excuse me, I do not understand.', note: 'Resultative complement shows inability to catch spoken meaning.'},
      {term: '在哪里？', phonetic: 'zài nǎlǐ', translation: 'Where is it?', partOfSpeech: 'Question', exampleNative: '地铁站在哪里？', exampleEnglish: 'Where is the subway station?', note: 'Questions keep the exact same word order as statements.'},
    ],
    verbs: [
      {term: '要', phonetic: 'yào', translation: 'To want / need', partOfSpeech: 'Verb', exampleNative: '我要一杯茶。', exampleEnglish: 'I want a cup of tea.', note: 'Also marks future intention (wǒ yào qù = I am going to go).'},
      {term: '去', phonetic: 'qù', translation: 'To go', partOfSpeech: 'Verb', exampleNative: '我去市中心。', exampleEnglish: 'I am going downtown.', note: 'Round lips tightly on "ü" vowel.'},
      {term: '说', phonetic: 'shuō', translation: 'To speak / say', partOfSpeech: 'Verb', exampleNative: '请说慢一点。', exampleEnglish: 'Please speak a bit slower.', note: 'High flat 1st tone.'},
    ],
    travel: [
      {term: '车票 / 火车', phonetic: 'chēpiào / huǒchē', translation: 'Ticket / Train', partOfSpeech: 'Noun', exampleNative: '我买了火车票。', exampleEnglish: 'I bought a train ticket.', note: '"Le" after verb marks completed action.'},
      {term: '预订', phonetic: 'yùdìng', translation: 'Reservation / Book', partOfSpeech: 'Verb/Noun', exampleNative: '我有酒店预订。', exampleEnglish: 'I have a hotel reservation.', note: 'Two crisp falling 4th tones.'},
    ],
    grammarTips: {
      A1: 'Mandarin keeps SVO word order even in questions and places time phrases right after the subject.',
      A2: 'Use "le" (了) for completed changes and measure words (gè, bēi, běn) between numbers and nouns.',
      B1: 'Pair adjectives naturally with "yòu... yòu..." (both... and...) and explain reasons with "yīnwèi... suǒyǐ...".',
      B2: 'Soften proposals with "bùrú" (how about) and clarify scope with "bǎ" disposal sentences.',
      C1: 'Use formal conditionals ("zhǐyào... jiù...") and precision collocations like "dáchéng yízhì".',
      C2: 'Weave classical four-character Chengyu idioms like "wèiyǔchóumóu" naturally into formal synthesis.',
    },
  },
  italian: {
    numbers: [
      {term: 'Uno / Due / Tre', phonetic: 'OO-noh / DOO-eh / treh', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Due biglietti, per favore.', exampleEnglish: 'Two tickets, please.', note: 'Pronounce every vowel cleanly.'},
      {term: 'Quattro / Cinque', phonetic: 'KWAHT-troh / CHEEN-kweh', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Tra cinque minuti.', exampleEnglish: 'In five minutes.', note: '"Ci" sounds like "chee".'},
      {term: 'Dieci / Venti', phonetic: 'DYEH-chee / VEHN-tee', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Costa dieci euro.', exampleEnglish: 'It costs ten euros.', note: 'Drop final vowel on venti before uno/otto (ventuno).'},
    ],
    timeDays: [
      {term: 'Oggi / Domani', phonetic: 'OHJ-jee / doh-MAH-nee', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'Ci vediamo domani!', exampleEnglish: 'See you tomorrow!', note: 'Hold double "gg" softly in "oggi".'},
      {term: 'Adesso', phonetic: 'ah-DEHS-soh', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'Partiamo adesso.', exampleEnglish: 'We are leaving now.', note: 'Also commonly heard: "ora".'},
      {term: 'Che ore sono?', phonetic: 'keh OH-reh SOH-noh', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Scusi, che ore sono?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with "Sono le..." + hour.'},
    ],
    essentials: [
      {term: 'L’acqua', phonetic: 'LAHK-kwah', translation: 'The water', partOfSpeech: 'Noun', exampleNative: 'Acqua naturale o frizzante?', exampleEnglish: 'Still or sparkling water?', note: '"Cqu" sounds like a double "k-w".'},
      {term: 'Non capisco', phonetic: 'nohn kah-PEES-koh', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Mi scusi, non capisco.', exampleEnglish: 'Excuse me, I do not understand.', note: '"Capire" inserts "-isc-" in present singular.'},
      {term: 'Dov’è...?', phonetic: 'doh-VEH', translation: 'Where is...?', partOfSpeech: 'Question', exampleNative: 'Dov’è la stazione?', exampleEnglish: 'Where is the station?', note: 'Contracts "dove + è" smoothly.'},
    ],
    verbs: [
      {term: 'Volere (voglio)', phonetic: 'voh-LEH-reh (VOHL-yoh)', translation: 'To want', partOfSpeech: 'Verb', exampleNative: 'Vorrei un caffè.', exampleEnglish: 'I would like a coffee.', note: 'Conditional "vorrei" is politer than "voglio".'},
      {term: 'Andare (vado)', phonetic: 'ahn-DAH-reh', translation: 'To go', partOfSpeech: 'Verb', exampleNative: 'Vado al mercato.', exampleEnglish: 'I am going to the market.', note: 'Often followed by "a + infinitive".'},
      {term: 'Parlare (parlo)', phonetic: 'par-LAH-reh', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'Parlo un po’ d’italiano.', exampleEnglish: 'I speak a little Italian.', note: 'Subject pronouns are usually dropped.'},
    ],
    travel: [
      {term: 'Il biglietto / Il treno', phonetic: 'eel beel-YEHT-toh / eel TREH-noh', translation: 'The ticket / The train', partOfSpeech: 'Noun', exampleNative: 'Il treno parte dal binario due.', exampleEnglish: 'The train departs from track two.', note: '"Gl" sounds like "ly" in million.'},
      {term: 'La prenotazione', phonetic: 'lah preh-noh-tah-TSYOH-neh', translation: 'The reservation', partOfSpeech: 'Noun', exampleNative: 'Ho una prenotazione.', exampleEnglish: 'I have a reservation.', note: 'Double "z" / single "z" before -ione sounds like "ts".'},
    ],
    grammarTips: {
      A1: 'Pronounce double consonants cleanly—Italian timing distinguishes words like "anno" and "ano".',
      A2: 'Use Passato Prossimo (avere/essere + past participle) for everyday past actions.',
      B1: 'Use "ne" for quantities ("me ne dia un chilo") and "-issimo" for vivid emphasis.',
      B2: 'Bridge ideas cleanly using "tuttavia", "inoltre", and conditional politeness.',
      C1: 'Formal conditionals with "qualora" take the imperfect subjunctive cleanly.',
      C2: 'Control high-register concessions ("benché", "sebbene") and crisp idiomatic phrasing.',
    },
  },
  portuguese: {
    numbers: [
      {term: 'Um / Dois / Três', phonetic: 'oong / doys / trehs', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Dois cafés, por favor.', exampleEnglish: 'Two coffees, please.', note: 'Feminine forms: "uma", "duas".'},
      {term: 'Quatro / Cinco', phonetic: 'KWAH-troo / SEENG-koo', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Em cinco minutos.', exampleEnglish: 'In five minutes.', note: 'Unstressed final "-o" sounds like "oo".'},
      {term: 'Dez / Vinte', phonetic: 'dehs / VEEN-chee', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Custa vinte reais.', exampleEnglish: 'It costs twenty reais.', note: '"Te" softens to "chee" in Brazilian Portuguese.'},
    ],
    timeDays: [
      {term: 'Hoje / Amanhã', phonetic: 'OH-zhee / ah-mah-NYAHNG', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'Até amanhã!', exampleEnglish: 'See you tomorrow!', note: 'Silent initial "h" in hoje.'},
      {term: 'Agora', phonetic: 'ah-GOH-rah', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'Vamos sair agora.', exampleEnglish: 'We are leaving now.', note: 'Also "agora mesmo" for right now.'},
      {term: 'Que horas são?', phonetic: 'kee OH-rahs sahng', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Com licença, que horas são?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with "É uma hora" or "São duas horas".'},
    ],
    essentials: [
      {term: 'Água', phonetic: 'AH-gwah', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'Quero água sem gás.', exampleEnglish: 'I want still water.', note: '"Com gás" = sparkling.'},
      {term: 'Não entendi', phonetic: 'nahng ehn-tehn-JEE', translation: 'I did not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Desculpe, não entendi.', exampleEnglish: 'Sorry, I did not understand.', note: 'Very natural everyday response.'},
      {term: 'Onde fica...?', phonetic: 'OHN-jee FEE-kah', translation: 'Where is... located?', partOfSpeech: 'Question', exampleNative: 'Onde fica o metrô?', exampleEnglish: 'Where is the metro?', note: '"Ficar" is the go-to verb for permanent locations.'},
    ],
    verbs: [
      {term: 'Querer (quero)', phonetic: 'keh-REHR (KEH-roo)', translation: 'To want', partOfSpeech: 'Verb', exampleNative: 'Quero praticar todos os dias.', exampleEnglish: 'I want to practice every day.', note: '"Gostaria" is the polite conditional ("I would like").'},
      {term: 'Ir (vou)', phonetic: 'eer (voh)', translation: 'To go (I go)', partOfSpeech: 'Verb', exampleNative: 'Vou ao mercado.', exampleEnglish: 'I am going to the market.', note: '"Vou + infinitive" forms effortless future.'},
      {term: 'Falar (falo)', phonetic: 'fah-LAR (FAH-loo)', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'Falo um pouco de português.', exampleEnglish: 'I speak a little Portuguese.', note: 'Regular -ar verb.'},
    ],
    travel: [
      {term: 'A passagem / O trem', phonetic: 'ah pah-SAH-zhehng / oo trehng', translation: 'The ticket / The train', partOfSpeech: 'Noun', exampleNative: 'Comprei a passagem online.', exampleEnglish: 'I bought the ticket online.', note: 'Double "ss" keeps a crisp "s" sound.'},
      {term: 'A reserva', phonetic: 'ah heh-ZEHR-vah', translation: 'The reservation', partOfSpeech: 'Noun', exampleNative: 'Tenho uma reserva confirmada.', exampleEnglish: 'I have a confirmed reservation.', note: 'Initial "r" sounds breathy like "h".'},
    ],
    grammarTips: {
      A1: 'Use "ficar" for fixed locations (Onde fica?) and "estar" for temporary states.',
      A2: 'Express upcoming plans naturally with "ir + infinitive" (Vou viajar amanhã).',
      B1: 'Master nasal endings (-ão, -em) and direct object flow in Brazilian speech.',
      B2: 'Trigger the subjunctive cleanly after "embora", "talvez", and "espero que".',
      C1: 'Use the signature Portuguese future subjunctive after "quando" and "se" for anticipated events.',
      C2: 'Command formal discourse connectors ("todavia", "convém ressaltar") and idiomatic fluency.',
    },
  },
  korean: {
    numbers: [
      {term: '하나 / 둘 / 셋', phonetic: 'ha-na / dul / set', translation: 'One / Two / Three', partOfSpeech: 'Native number', exampleNative: '커피 두 잔 주세요.', exampleEnglish: 'Two cups of coffee, please.', note: 'Used with item counters (han, du, se).'},
      {term: '일 / 이 / 삼', phonetic: 'il / i / sam', translation: 'One / Two / Three (Sino)', partOfSpeech: 'Sino-Korean', exampleNative: '삼 번 출구예요.', exampleEnglish: 'It is exit number three.', note: 'Used for money, dates, minutes, and exit numbers.'},
      {term: '오 / 십', phonetic: 'o / sip', translation: 'Five / Ten', partOfSpeech: 'Number', exampleNative: '십 분 걸려요.', exampleEnglish: 'It takes ten minutes.', note: 'Keep final "-p" unreleased.'},
    ],
    timeDays: [
      {term: '오늘 / 내일', phonetic: 'o-neul / nae-il', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: '내일 만나요!', exampleEnglish: 'Let us meet tomorrow!', note: 'Time nouns appear near the start of the clause.'},
      {term: '지금', phonetic: 'ji-geum', translation: 'Now', partOfSpeech: 'Time', exampleNative: '지금 몇 시예요?', exampleEnglish: 'What time is it now?', note: 'Hours use native numbers; minutes use Sino-Korean.'},
      {term: '매일', phonetic: 'mae-il', translation: 'Every day', partOfSpeech: 'Frequency', exampleNative: '매일 한국어를 공부해요.', exampleEnglish: 'I study Korean every day.', note: 'Consistent Hangul spelling.'},
    ],
    essentials: [
      {term: '물', phonetic: 'mul', translation: 'Water', partOfSpeech: 'Noun', exampleNative: '물 좀 주세요.', exampleEnglish: 'Please give me some water.', note: '"Jom" softens requests politely.'},
      {term: '잘 모르겠어요', phonetic: 'jal mo-reu-ge-sseo-yo', translation: 'I am not sure / do not know', partOfSpeech: 'Essential phrase', exampleNative: '죄송하지만 잘 모르겠어요.', exampleEnglish: 'Sorry, I am not sure.', note: 'Softer and politer than a blunt "molla".'},
      {term: '어디예요?', phonetic: 'eo-di-ye-yo', translation: 'Where is it?', partOfSpeech: 'Question', exampleNative: '화장실이 어디예요?', exampleEnglish: 'Where is the restroom?', note: 'Direct and polite question.'},
    ],
    verbs: [
      {term: '가다 (가요)', phonetic: 'ga-da (ga-yo)', translation: 'To go', partOfSpeech: 'Verb', exampleNative: '서울역에 가요.', exampleEnglish: 'I am going to Seoul Station.', note: 'Particle "-에" marks destination.'},
      {term: '먹다 (먹어요)', phonetic: 'meok-da (meo-geo-yo)', translation: 'To eat', partOfSpeech: 'Verb', exampleNative: '점심을 먹어요.', exampleEnglish: 'I eat lunch.', note: 'Vowel harmony chooses -아요 or -어요.'},
      {term: '말하다 (말해요)', phonetic: 'mal-ha-da (mal-hae-yo)', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: '천천히 말해 주세요.', exampleEnglish: 'Please speak slowly.', note: '"-아/어 주세요" asks someone kindly to do something.'},
    ],
    travel: [
      {term: '표 / 지하철', phonetic: 'pyo / ji-ha-cheol', translation: 'Ticket / Subway', partOfSpeech: 'Noun', exampleNative: '지하철을 타요.', exampleEnglish: 'I take the subway.', note: 'Notice aspirated "p" in pyo.'},
      {term: '예약', phonetic: 'ye-yak', translation: 'Reservation', partOfSpeech: 'Noun', exampleNative: '예약을 확인해 주세요.', exampleEnglish: 'Please check my reservation.', note: 'Clear Sino-Korean noun.'},
    ],
    grammarTips: {
      A1: 'Korean is Subject–Object–Verb; attach "-요" to speak politely in everyday situations.',
      A2: 'Distinguish location static "-에" from action location "-에서" when navigating cities.',
      B1: 'Use "-거든요" to give friendly background context and "-아/어서" for natural sequence.',
      B2: 'Frame team recommendations politely with "-는 게 좋겠어요" and clear noun modifiers.',
      C1: 'Incorporate subject honorific "-(으)시-" and humble verbs like "드리다" in formal work.',
      C2: 'Command formal written endings (-습니다) and crisp Sino-Korean precision.',
    },
  },
  arabic: {
    numbers: [
      {term: 'واحد / اثنان / ثلاثة', phonetic: 'waa-hid / ith-naan / tha-laa-tha', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'قهوة واحدة من فضلك.', exampleEnglish: 'One coffee, please.', note: 'One and two follow the noun as adjectives.'},
      {term: 'أربعة / خمسة', phonetic: 'ar-ba-a / kham-sa', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'بعد خمس دقائق.', exampleEnglish: 'In five minutes.', note: 'Clear guttural "kh" in khamsa.'},
      {term: 'عشرة / عشرون', phonetic: 'a-sha-ra / ish-roon', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'السعر عشرون ديناراً.', exampleEnglish: 'The price is twenty dinars.', note: 'Counted singular noun follows tens.'},
    ],
    timeDays: [
      {term: 'اليوم / غداً', phonetic: 'al-yawm / gha-dan', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'أراك غداً إن شاء الله.', exampleEnglish: 'See you tomorrow, God willing.', note: 'Warm everyday parting.'},
      {term: 'الآن', phonetic: 'al-aan', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'نبدأ الدرس الآن.', exampleEnglish: 'We start the lesson now.', note: 'Long sustained "aa".'},
      {term: 'كم الساعة؟', phonetic: 'kam as-saa-a', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'لو سمحت، كم الساعة الآن؟', exampleEnglish: 'Excuse me, what time is it now?', note: 'Reply with "As-saa-a..." + ordinal number.'},
    ],
    essentials: [
      {term: 'ماء', phonetic: 'maa’', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'ماء بارد من فضلك.', exampleEnglish: 'Cold water, please.', note: 'Light glottal stop at the end.'},
      {term: 'لا أفهم', phonetic: 'laa af-ham', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'عفواً، لا أفهم جيداً.', exampleEnglish: 'Sorry, I do not understand well.', note: 'Prefix "a-" marks first person present.'},
      {term: 'أين...؟', phonetic: 'ay-na', translation: 'Where is...?', partOfSpeech: 'Question', exampleNative: 'أين الفندق؟', exampleEnglish: 'Where is the hotel?', note: 'No "is" verb needed in present equational sentences.'},
    ],
    verbs: [
      {term: 'أريد', phonetic: 'u-reed', translation: 'I want', partOfSpeech: 'Verb', exampleNative: 'أريد كوب شاي.', exampleEnglish: 'I want a cup of tea.', note: 'Politer option: "أود" (a-wadd = I would like).'},
      {term: 'أذهب', phonetic: 'adh-hab', translation: 'I go', partOfSpeech: 'Verb', exampleNative: 'أذهب إلى السوق.', exampleEnglish: 'I am going to the market.', note: 'Pronounce "dh" like "th" in "this".'},
      {term: 'أتكلم', phonetic: 'a-ta-kal-lam', translation: 'I speak', partOfSpeech: 'Verb', exampleNative: 'أتكلم العربية قليلاً.', exampleEnglish: 'I speak a little Arabic.', note: 'Double the "l" cleanly.'},
    ],
    travel: [
      {term: 'التذكرة / القطار', phonetic: 'at-tadh-ki-ra / al-qi-taar', translation: 'The ticket / The train', partOfSpeech: 'Noun', exampleNative: 'القطار يصل في الموعد.', exampleEnglish: 'The train arrives on time.', note: 'Prefix "al-" defines the noun.'},
      {term: 'الحجز', phonetic: 'al-hajz', translation: 'The reservation', partOfSpeech: 'Noun', exampleNative: 'لدي حجز باسمي.', exampleEnglish: 'I have a reservation under my name.', note: 'Built from 3-letter root h-j-z.'},
    ],
    grammarTips: {
      A1: 'Arabic roots carry core meaning in 3 consonants; present-tense equational sentences omit "is/are".',
      A2: 'Attach possessive suffixes directly to nouns (ismi = my name, baytuk = your house).',
      B1: 'Contrast completed past (fa’ala) with ongoing present (yaf’alu) using root templates.',
      B2: 'Structure reasoned viewpoints with "من المهم أن" (+ subjunctive) and "لذلك".',
      C1: 'Employ formal conditional connectors ("شريطة", "طالما") in institutional negotiations.',
      C2: 'Balance classical rhetorical openings ("مما لا شك فيه") with parallel syntax.',
    },
  },
  russian: {
    numbers: [
      {term: 'Один / Два / Три', phonetic: 'a-DEEN / dva / tree', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'Два билета, пожалуйста.', exampleEnglish: 'Two tickets, please.', note: '2, 3, 4 take genitive singular noun.'},
      {term: 'Четыре / Пять', phonetic: 'chye-TY-rye / pyat', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Через пять минут.', exampleEnglish: 'In five minutes.', note: '5+ takes genitive plural.'},
      {term: 'Десять / Двадцать', phonetic: 'DYE-syat / DVAT-tsat', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Это стоит десять евро.', exampleEnglish: 'This costs ten euros.', note: 'Soft sign "ь" lightens the final "t".'},
    ],
    timeDays: [
      {term: 'Сегодня / Завтра', phonetic: 'sye-VOD-nya / ZAV-tra', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'До завтра!', exampleEnglish: 'See you tomorrow!', note: 'Letter "г" in сегодня is pronounced like "v".'},
      {term: 'Сейчас', phonetic: 'syey-CHAS', translation: 'Right now', partOfSpeech: 'Time', exampleNative: 'Я иду сейчас.', exampleEnglish: 'I am going right now.', note: 'Everyday immediacy.'},
      {term: 'Который час?', phonetic: 'ka-TO-ry chas', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Скажите, который час?', exampleEnglish: 'Tell me, what time is it?', note: 'Literally "which hour?".'},
    ],
    essentials: [
      {term: 'Вода', phonetic: 'va-DA', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'Стакан воды, пожалуйста.', exampleEnglish: 'A glass of water, please.', note: 'Changes to "воду" as direct object.'},
      {term: 'Я не понимаю', phonetic: 'ya nye pa-nee-MA-yu', translation: 'I do not understand', partOfSpeech: 'Essential phrase', exampleNative: 'Извините, я не понимаю.', exampleEnglish: 'Excuse me, I do not understand.', note: 'Add "говорите медленнее" (speak more slowly).'},
      {term: 'Где находится...?', phonetic: 'gdyeh na-KHO-deet-sya', translation: 'Where is... located?', partOfSpeech: 'Question', exampleNative: 'Где находится вокзал?', exampleEnglish: 'Where is the train station?', note: 'Clear polite inquiry.'},
    ],
    verbs: [
      {term: 'Хотеть (хочу)', phonetic: 'kha-TYET (kha-CHOO)', translation: 'To want', partOfSpeech: 'Verb', exampleNative: 'Я хочу выучить русский.', exampleEnglish: 'I want to learn Russian.', note: 'Mixed conjugation verb.'},
      {term: 'Идти (иду)', phonetic: 'eet-TEE (ee-DOO)', translation: 'To go (on foot)', partOfSpeech: 'Verb', exampleNative: 'Я иду в центр.', exampleEnglish: 'I am walking downtown.', note: 'Distinguish walking (идти) from vehicle travel (ехать).'},
      {term: 'Говорить (говорю)', phonetic: 'ga-va-REET', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'Я немного говорю по-русски.', exampleEnglish: 'I speak a little Russian.', note: 'Unstressed "o" reduces cleanly to "a".'},
    ],
    travel: [
      {term: 'Билет / Поезд', phonetic: 'bee-LYET / PO-yezd', translation: 'Ticket / Train', partOfSpeech: 'Noun', exampleNative: 'Наш поезд отправляется.', exampleEnglish: 'Our train is departing.', note: 'Final "d" softens slightly toward "t".'},
      {term: 'Бронь', phonetic: 'bron', translation: 'Reservation', partOfSpeech: 'Noun', exampleNative: 'У меня есть бронь.', exampleEnglish: 'I have a reservation.', note: 'Short feminine noun.'},
    ],
    grammarTips: {
      A1: 'Russian omits "to be" in the present tense and relies on six noun cases for grammatical clarity.',
      A2: 'Distinguish motion on foot (идти) from transport (ехать) and directional prepositions (в / на).',
      B1: 'Choose imperfective verbs for ongoing processes and perfective verbs for completed results.',
      B2: 'Connect contrasting clauses naturally with "тем не менее" and "несмотря на".',
      C1: 'Use formal prepositional phrases ("при условии") and active/passive participles cleanly.',
      C2: 'Command high-register rhetoric ("как бы то ни было") and subtle aspect nuances.',
    },
  },
  hindi: {
    numbers: [
      {term: 'एक / दो / तीन', phonetic: 'ek / do / teen', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'दो टिकट दीजिए।', exampleEnglish: 'Please give two tickets.', note: 'Short, crisp number words.'},
      {term: 'चार / पाँच', phonetic: 'chaar / paanch', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'पाँच मिनट रुकिए।', exampleEnglish: 'Please wait five minutes.', note: 'Soft nasalization on paanch.'},
      {term: 'दस / बीस', phonetic: 'das / bees', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'यह बीस रुपये का है।', exampleEnglish: 'This is twenty rupees.', note: 'Consistent dental "d" and "t".'},
    ],
    timeDays: [
      {term: 'आज / कल', phonetic: 'aaj / kal', translation: 'Today / Tomorrow (or Yesterday)', partOfSpeech: 'Time', exampleNative: 'कल फिर मिलेंगे!', exampleEnglish: 'We will meet again tomorrow!', note: 'Verb tense clarifies whether "kal" means yesterday or tomorrow.'},
      {term: 'अभी', phonetic: 'a-bhee', translation: 'Right now', partOfSpeech: 'Time', exampleNative: 'मैं अभी आता हूँ।', exampleEnglish: 'I am coming right now.', note: 'Aspirated "bh".'},
      {term: 'कितने बजे हैं?', phonetic: 'kit-ne ba-je hain', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'माफ़ कीजिए, कितने बजे हैं?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with number + "baje hain".'},
    ],
    essentials: [
      {term: 'पानी', phonetic: 'paa-nee', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'थोड़ा पानी दीजिए।', exampleEnglish: 'Please give a little water.', note: 'Masculine noun.'},
      {term: 'मुझे समझ नहीं आया', phonetic: 'mu-jhe sa-majh na-heen aa-yaa', translation: 'I did not understand', partOfSpeech: 'Essential phrase', exampleNative: 'माफ़ कीजिए, मुझे समझ नहीं आया।', exampleEnglish: 'Sorry, I did not understand.', note: 'Polite and natural phrasing.'},
      {term: 'कहाँ है?', phonetic: 'ka-haan hai', translation: 'Where is it?', partOfSpeech: 'Question', exampleNative: 'बाज़ार कहाँ है?', exampleEnglish: 'Where is the market?', note: 'Verb "hai" sits at the end.'},
    ],
    verbs: [
      {term: 'जाना (जाता हूँ)', phonetic: 'jaa-naa', translation: 'To go', partOfSpeech: 'Verb', exampleNative: 'मैं बाज़ार जा रहा हूँ।', exampleEnglish: 'I am going to the market.', note: 'Auxiliary matches speaker gender.'},
      {term: 'चाहिए', phonetic: 'chaa-hi-ye', translation: 'Need / Want', partOfSpeech: 'Modal verb', exampleNative: 'मुझे एक टिकट चाहिए।', exampleEnglish: 'I need a ticket.', note: 'Pair with dative pronoun "mujhe" (to me).'},
      {term: 'बोलना (बोलता हूँ)', phonetic: 'bol-naa', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'कृपया धीरे बोलिए।', exampleEnglish: 'Please speak slowly.', note: 'Polite imperative ends in "-iye".'},
    ],
    travel: [
      {term: 'टिकट / गाड़ी', phonetic: 'ti-kat / gaa-dee', translation: 'Ticket / Train', partOfSpeech: 'Noun', exampleNative: 'गाड़ी समय पर है।', exampleEnglish: 'The train is on time.', note: '"Gaa-dee" covers trains and cars.'},
      {term: 'बुकिंग', phonetic: 'bu-king', translation: 'Booking / Reservation', partOfSpeech: 'Noun', exampleNative: 'मेरे नाम से बुकिंग है।', exampleEnglish: 'There is a booking under my name.', note: 'Universally understood.'},
    ],
    grammarTips: {
      A1: 'Hindi places postpositions after nouns (ghar mein = in house) and verbs at the end.',
      A2: 'Use "-iye" imperatives (jaaiye, deejiye) to keep all requests respectful.',
      B1: 'Build "-waala / waale" phrases to specify "the sweet ones" or "the next train".',
      B2: 'Frame balanced points with "हालाँकि ... फिर भी" (although ... still).',
      C1: 'Employ formal compound verbs like "सुनिश्चित करना" (ensure) and conditionals with "यदि".',
      C2: 'Master high-register Sanskritized vocabulary for executive clarity and persuasion.',
    },
  },
  turkish: {
    numbers: [
      {term: 'Bir / İki / Üç', phonetic: 'beer / ee-KEE / yooch', translation: 'One / Two / Three', partOfSpeech: 'Number', exampleNative: 'İki çay lütfen.', exampleEnglish: 'Two teas, please.', note: 'Nouns stay singular after numbers!'},
      {term: 'Dört / Beş', phonetic: 'duhrt / besh', translation: 'Four / Five', partOfSpeech: 'Number', exampleNative: 'Beş dakika sonra.', exampleEnglish: 'In five minutes.', note: 'Turkish "ş" always sounds like "sh".'},
      {term: 'On / Yirmi', phonetic: 'ohn / yeer-MEE', translation: 'Ten / Twenty', partOfSpeech: 'Number', exampleNative: 'Yirmi lira.', exampleEnglish: 'Twenty lira.', note: 'Strictly phonetic spelling.'},
    ],
    timeDays: [
      {term: 'Bugün / Yarın', phonetic: 'boo-GYOON / yah-RUHN', translation: 'Today / Tomorrow', partOfSpeech: 'Time', exampleNative: 'Yarın görüşürüz!', exampleEnglish: 'See you tomorrow!', note: 'Warm farewell.'},
      {term: 'Şimdi', phonetic: 'sheem-DEE', translation: 'Now', partOfSpeech: 'Time', exampleNative: 'Şimdi başlıyoruz.', exampleEnglish: 'We are starting now.', note: 'Immediate present.'},
      {term: 'Saat kaç?', phonetic: 'sah-AHT kach', translation: 'What time is it?', partOfSpeech: 'Question', exampleNative: 'Affedersiniz, saat kaç?', exampleEnglish: 'Excuse me, what time is it?', note: 'Reply with "Saat üç" (It is 3 o’clock).'},
    ],
    essentials: [
      {term: 'Su', phonetic: 'soo', translation: 'Water', partOfSpeech: 'Noun', exampleNative: 'Bir şişe su lütfen.', exampleEnglish: 'One bottle of water, please.', note: 'Short and clear.'},
      {term: 'Anlamıyorum', phonetic: 'ahn-lah-MUH-yoh-room', translation: 'I do not understand', partOfSpeech: 'Essential verb', exampleNative: 'Üzgünüm, anlamıyorum.', exampleEnglish: 'Sorry, I do not understand.', note: '"-ma-/-me-" inserts negation inside the verb.'},
      {term: 'Nerede?', phonetic: 'neh-reh-DEH', translation: 'Where is it?', partOfSpeech: 'Question', exampleNative: 'İstasyon nerede?', exampleEnglish: 'Where is the station?', note: 'Question word stays at the focus position.'},
    ],
    verbs: [
      {term: 'İstemek (istiyorum)', phonetic: 'ees-teh-MEHK', translation: 'To want', partOfSpeech: 'Verb', exampleNative: 'Türkçe öğrenmek istiyorum.', exampleEnglish: 'I want to learn Turkish.', note: 'Progressive suffix "-iyor" matches vowel harmony.'},
      {term: 'Gitmek (gidiyorum)', phonetic: 'geet-MEHK', translation: 'To go', partOfSpeech: 'Verb', exampleNative: 'Markete gidiyorum.', exampleEnglish: 'I am going to the market.', note: 'Consonant "t" softens to "d" before a vowel.'},
      {term: 'Konuşmak (konuşuyorum)', phonetic: 'koh-noosh-MAHK', translation: 'To speak', partOfSpeech: 'Verb', exampleNative: 'Yavaş konuşur musunuz?', exampleEnglish: 'Could you speak slowly?', note: 'Question particle "mı/mi/mu/mü" harmonizes with the verb.'},
    ],
    travel: [
      {term: 'Bilet / Tren', phonetic: 'bee-LEHT / trehn', translation: 'Ticket / Train', partOfSpeech: 'Noun', exampleNative: 'Tren saat onda kalkıyor.', exampleEnglish: 'The train departs at ten.', note: 'No consonant cluster vowel needed.'},
      {term: 'Rezervasyon', phonetic: 'reh-zehr-vah-SYON', translation: 'Reservation', partOfSpeech: 'Noun', exampleNative: 'Rezervasyonum var.', exampleEnglish: 'I have a reservation.', note: '"-um" suffix means "my".'},
    ],
    grammarTips: {
      A1: 'Turkish is agglutinative: suffixes attach cleanly in order and harmonize vowels with the root.',
      A2: 'Nouns stay singular after numbers (iki kitap, never iki kitaplar).',
      B1: 'Build polite "May I...?" requests with "-(y)Abilir miyim?" and reduplicate adjectives for vividness.',
      B2: 'Express obligation cleanly with "-malı/-meli" and coordinate clauses with participles.',
      C1: 'Connect subordinate ideas with "-dığı sürece" (as long as) and formal nominal clauses.',
      C2: 'Master concessive symmetry ("her ne kadar ... -sa da") and concise executive phrasing.',
    },
  },
};
