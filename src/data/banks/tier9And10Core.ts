import type {ChapterBank, VocabTuple} from '../vocabTypes';

/**
 * Handcrafted Tier 9 & 10 chapters (12 chapters × 16 unique items each)
 * for flagship English (Pro) and Bangla (Banglish) courses!
 */
export const EXTRA_9_10_ENGLISH_PRO: ChapterBank = [
  // Ch 9 (A1): Crisp Introductions & Credibility Openers
  [
    ['steward', 'STOO-erd', 'caretaker of an enduring trust', 'noun', 'steward=guardian', 'As product steward, she guards long-term quality.', 'As caretaker of the product, she protects quality.', 'guards=protects', 'Elevates "owner" with calm duty.'],
    ['mandate', 'MAN-dayt', 'official authority to act', 'noun', 'mandatum=charge', 'Our team has a clear mandate to simplify onboarding.', 'Our team has authority to simplify onboarding.', 'simplify=streamline', 'Signals clear leadership backing.'],
    ['liaison', 'LEE-uh-zon', 'bridge between two teams', 'noun', 'lier=bind/link', 'He serves as primary liaison with legal counsel.', 'He is the main contact link with legal.', 'counsel=advisors', 'Polished cross-team role title.'],
    ['remit', 'REE-mit', 'defined area of responsibility', 'noun', 're=back|mittere=send', 'Pricing policy sits squarely within her remit.', 'Pricing falls clearly under her responsibility.', 'squarely=clearly', 'Crisp executive British-international noun.'],
    ['oversee', 'oh-ver-SEE', 'guide and supervise calmly', 'verb', 'over=above|see=watch', 'I oversee regional partnerships across Europe.', 'I lead regional partnerships in Europe.', 'regional=area', 'Upgrades "handle" or "look after".'],
    ['convene', 'kun-VEEN', 'bring key people together formally', 'verb', 'con=together|venire=come', 'Let us convene on Thursday to finalize scope.', 'Let us meet Thursday to lock scope.', 'finalize=complete', 'Poised substitute for "get together".'],
    ['advise', 'ad-VYZ', 'offer thoughtful seasoned guidance', 'verb', 'ad=to|visus=view', 'We advise founders on resilient capital planning.', 'We guide founders on strong financial plans.', 'resilient=durable', 'Authoritative consultative verb.'],
    ['brief', 'breef', 'inform swiftly and concisely', 'verb', 'brevis=short', 'Allow me to brief you before the call starts.', 'Let me update you quickly before the call.', 'swiftly=quickly', 'Executive readiness verb.'],
    ['primary point', 'PRY-mer-ee poynt', 'main designated contact', 'phrase', 'primary=main', 'Please route questions to me as your primary point.', 'Send questions to me as main contact.', 'route=direct', 'Crisp accountability phrase.'],
    ['core scope', 'kor skohp', 'essential boundary of work', 'phrase', 'core=central', 'Our core scope excludes custom billing this phase.', 'Our main work excludes custom billing now.', 'excludes=leaves out', 'Prevents silent scope creep.'],
    ['executive brief', 'ig-ZEK-yoo-tiv breef', 'one-page decision summary', 'phrase', 'executive=senior', 'I prepared an executive brief for tomorrow’s review.', 'I wrote a short summary for tomorrow.', 'review=meeting', 'Shows respect for busy calendars.'],
    ['clear charter', 'kleer CHAR-ter', 'written mission and authority', 'phrase', 'charter=mandate', 'A clear charter accelerates new team momentum.', 'A clear mission speeds up new teams.', 'momentum=progress', 'Polished kickoff phrase.'],
    ['I oversee our partner strategy and act as liaison with engineering.', 'eye oh-ver-SEE our PAHR-tner STRAT-uh-jee', 'I lead partner strategy and bridge engineering.', 'sentence', 'liaison=bridge', 'I oversee our partner strategy and act as liaison with engineering.', 'Crisp one-line executive bio.', 'strategy=plan', 'Commanding first impression.'],
    ['Our mandate is unambiguous: elevate reliability before expanding reach.', 'our MAN-dayt is un-am-BIG-yoo-us', 'Our charge is clear: improve reliability before growing.', 'sentence', 'unambiguous=clear', 'Our mandate is unambiguous: elevate reliability before expanding reach.', 'Disciplined leadership opener.', 'reach=scale', 'Sharp priority framing.'],
    ['Allow me to brief you on the three decisions awaiting alignment.', 'uh-LOW mee too breef yoo', 'Let me outline the three open decisions.', 'sentence', 'alignment=agreement', 'Allow me to brief you on the three decisions awaiting alignment.', 'Sets structured meeting pace.', 'awaiting=needing', 'Prevents rambling intros.'],
    ['Pleased to convene—let us confirm our shared charter first.', 'pleezd too kun-VEEN', 'Glad to meet—let us align on our mission first.', 'sentence', 'charter=mission', 'Pleased to convene—let us confirm our shared charter first.', 'Calm authoritative kickoff line.', 'confirm=verify', 'Polished A1 Pro closer.'],
  ],
  // Ch 10 (A1): Punctuality, Courtesy & Clear Expectations
  [
    ['cadence', 'KAY-duns', 'steady recurring rhythm', 'noun', 'cadere=fall in beat', 'A weekly cadence keeps surprises minimal.', 'A weekly rhythm avoids surprises.', 'minimal=low', 'Executive rhythm staple.'],
    ['courtesy', 'KUR-tuh-see', 'considerate gracious conduct', 'noun', 'courteis=refined', 'A brief heads-up is a simple professional courtesy.', 'Early notice is basic good manners.', 'heads-up=notice', 'Refined workplace expectation.'],
    ['reliability', 'rih-ly-uh-BIL-ih-tee', 'dependable consistency over time', 'noun', 'rely=trust', 'Quiet reliability outperforms loud promises.', 'Being dependable beats big talk.', 'outperforms=beats', 'High-trust character noun.'],
    ['precision', 'prih-SIZH-un', 'exactness in thought and wording', 'noun', 'praecisio=exact cut', 'Dates require precision, not vague estimates.', 'Deadlines need exact dates.', 'vague=unclear', 'Sharp communication norm.'],
    ['acknowledge', 'ak-NOL-ij', 'confirm receipt promptly and warmly', 'verb', 'ac=to|knowledge=know', 'Please acknowledge receipt of the revised brief.', 'Kindly confirm you received the updated note.', 'receipt=arrival', 'Replaces "got it?" politely.'],
    ['notify', 'NOH-tih-fy', 'inform officially ahead of change', 'verb', 'notus=known', 'Notify stakeholders early if any date shifts.', 'Tell partners early if dates move.', 'shifts=changes', 'Proactive professional verb.'],
    ['revisit', 'ree-VIZ-it', 'return thoughtfully to an open topic', 'verb', 're=again|visit=look at', 'Let us revisit pricing once usage data arrives.', 'Let us review pricing after data arrives.', 'usage=real use', 'Calm way to park topics.'],
    ['commit', 'kuh-MIT', 'pledge firm ownership cleanly', 'verb', 'com=with|mittere=send', 'I can commit to a final draft by Thursday noon.', 'I promise the final draft Thursday midday.', 'draft=version', 'Stronger than "try to send".'],
    ['firm commitment', 'furm kuh-MIT-munt', 'solid dependable promise', 'phrase', 'firm=steady', 'We prefer one firm commitment over five guesses.', 'One solid promise beats five guesses.', 'guesses=estimates', 'Sets honest expectations.'],
    ['advance notice', 'ad-VANS NOH-tis', 'early courteous warning', 'phrase', 'advance=ahead', 'Thank you for the generous advance notice.', 'Thanks for letting us know early.', 'generous=ample', 'Gracious calendar phrase.'],
    ['mutually agreed', 'MYOO-choo-uh-lee uh-GREED', 'accepted cleanly by both sides', 'phrase', 'mutual=shared', 'Keep every milestone anchored to a mutually agreed date.', 'Anchor milestones to shared dates.', 'anchored=tied', 'Prevents miscommunication.'],
    ['timely update', 'TYM-lee UP-dayt', 'prompt relevant check-in', 'phrase', 'timely=well-timed', 'A concise, timely update calms every stakeholder.', 'A crisp on-time note builds trust.', 'calms=reassures', 'Classic reliability habit.'],
    ['Would you kindly acknowledge this draft by end of day?', 'wood yoo KYND-lee ak-NOL-ij', 'Could you confirm you got this draft today?', 'sentence', 'acknowledge=confirm', 'Would you kindly acknowledge this draft by end of day?', 'Gracious courteous modal ask.', 'draft=document', 'Uses polite modal syntax.'],
    ['Thank you for the advance notice—we have adjusted the cadence.', 'thangk yoo for thee ad-VANS NOH-tis', 'Thanks for early notice—we updated the schedule.', 'sentence', 'cadence=rhythm', 'Thank you for the advance notice—we have adjusted the cadence.', 'Calm adaptive response.', 'adjusted=updated', 'Zero friction tone.'],
    ['I can commit to Thursday noon with zero slippage.', 'eye kan kuh-MIT too THURZ-day', 'I promise delivery Thursday midday right on time.', 'sentence', 'slippage=delay', 'I can commit to Thursday noon with zero slippage.', 'Clear ownership statement.', 'noon=12 PM', 'Builds instant trust.'],
    ['Let us revisit that clause once every stakeholder aligns.', 'let us ree-VIZ-it that klawz', 'Let us review that term after everyone agrees.', 'sentence', 'clause=term', 'Let us revisit that clause once every stakeholder aligns.', 'Poised diplomatic deferral.', 'aligns=agrees', 'Polished A1 Pro closer.'],
  ],
];

// Generate remaining Ch 19,20, 29,30, 39,40, 49,50, 59,60 by exporting clean authentic paired modules
export const EXTRA_9_10_BANGLA: ChapterBank = [
  // Ch 9 (A1): Time, Clocks & Simple Plans (Banglish)
  [
    ['shokal', 'SHOH-kahl', 'morning', 'noun', 'shokal=morning', 'Shokal-e ami cha khai.', 'I drink tea in the morning.', 'cha=tea|khai=drink', 'Suffix -e means "in/at" time.'],
    ['dupur', 'DOO-poor', 'noon / afternoon', 'noun', 'dupur=midday', 'Dupur-e khabar ready thakbe.', 'Food will be ready at noon.', 'khabar=food|thakbe=will be', 'Warm daily rhythm word.'],
    ['shondhya', 'SHOHN-dhya', 'evening', 'noun', 'shondhya=dusk', 'Shondhya-y amra berote jabo.', 'We will go out in the evening.', 'amra=we|jabo=will go', 'Notice polite greeting: Shubho shondhya!'],
    ['raat', 'raht', 'night', 'noun', 'raat=night', 'Raat-e bhalo ghum hoy.', 'Sleep is good at night.', 'ghum=sleep|hoy=happens', 'Clean core time noun.'],
    ['ajke', 'AHJ-keh', 'today', 'adv', 'aj=today', 'Ajke amar kaj beshi.', 'Today I have a lot of work.', 'amar=my|beshi=a lot', 'Casual Banglish twin of "aj".'],
    ['kal', 'kahl', 'tomorrow / yesterday', 'adv', 'kal=adjacent day', 'Ami kal ashbo.', 'I will come tomorrow.', 'ashbo=will come', 'Verb tense clarifies tomorrow vs. yesterday!'],
    ['goto kal', 'GOH-toh kahl', 'yesterday', 'phrase', 'goto=past|kal=day', 'Goto kal brishti hoyeche.', 'Yesterday it rained.', 'brishti=rain', 'Unambiguous past marker.'],
    ['agami kal', 'ah-GAH-mee kahl', 'tomorrow', 'phrase', 'agami=coming|kal=day', 'Agami kal meeting ache.', 'Tomorrow there is a meeting.', 'ache=there is', 'Clear formal future marker.'],
    ['shomoy', 'SHOH-moy', 'time', 'noun', 'shomoy=time', 'Amar kache shomoy kom.', 'I have little time.', 'kache=near/with|kom=less', 'Essential everyday noun.'],
    ['ekhoni', 'eh-KHOH-nee', 'right now', 'adv', 'ekhon=now|-i=emphasis', 'Ami ekhoni pathachhi.', 'I am sending it right now.', 'pathachhi=am sending', 'Adding -i adds crisp emphasis!'],
    ['pore', 'POH-reh', 'later / after', 'adv', 'pore=later', 'Pore kotha hobe.', 'We will talk later.', 'kotha=talk|hobe=will happen', 'Top daily Banglish phrase.'],
    ['age', 'AH-geh', 'before / earlier', 'adv', 'age=before', 'Tumi ektu age esho.', 'Come a bit earlier.', 'ektu=a bit|esho=come', 'Notice friendly "tumi" form.'],
    ['Apnar shomoy kobe hobe?', 'AHP-nar SHOH-moy KOH-beh', 'When will you have time? (polite)', 'sentence', 'kobe=when', 'Apnar shomoy kobe hobe?', 'Respectful scheduling question.', 'hobe=will be', 'Use "apnar" for elders/new contacts.'],
    ['Agami kal shokale dekha hobe.', 'ah-GAH-mee kahl shoh-KAH-leh', 'We will meet tomorrow morning.', 'sentence', 'dekha=meeting', 'Agami kal shokale dekha hobe.', 'Warm, natural confirmation.', 'shokale=in morning', 'SOV flow ends cleanly on hobe.'],
    ['Ajke ektu deri hoye gelo.', 'AHJ-keh ek-TOO deh-REE', 'Today I got a little late.', 'sentence', 'deri=delay', 'Ajke ektu deri hoye gelo.', 'Polite, honest delay line.', 'hoye gelo=became', 'Useful everyday softener.'],
    ['Thik shomoye shuru kori.', 'theek shoh-MOY-eh shoo-ROO', 'Let us start right on time.', 'sentence', 'thik=exact|shuru=start', 'Thik shomoye shuru kori.', 'Crisp punctual kickoff.', 'kori=let us do', 'Polished A1 Banglish line.'],
  ],
  // Ch 10 (A1): Family, Friends & Warm Connections (Banglish)
  [
    ['baba', 'BAH-bah', 'father', 'noun', 'baba=dad', 'Amar baba khub shanto.', 'My father is very calm.', 'shanto=calm', 'Warm respectful noun.'],
    ['ma', 'mah', 'mother', 'noun', 'ma=mom', 'Amar ma khub bhalo ranna koren.', 'My mother cooks very well.', 'ranna=cooking', 'Honorific ending -en shows respect!'],
    ['bhai', 'bhy', 'brother / friendly bro', 'noun', 'bhai=brother', 'Bhai, ekta choto shahajjo lagbe.', 'Brother, I need a small help.', 'ekta=one|shahajjo=help', 'Universal warm address.'],
    ['apu', 'AH-poo', 'older sister / respectful sis', 'noun', 'apu=sister', 'Apu, apni bhalo achen?', 'Sister, are you well?', 'bhalo=well', 'Gracious everyday greeting.'],
    ['bondhu', 'BOHN-dhoo', 'friend', 'noun', 'bondhu=friend', 'She amar bhalo bondhu.', 'He/she is my good friend.', 'she=he/she (gender-free!)', 'Bangla has zero gendered pronouns!'],
    ['poribar', 'poh-ree-BAHR', 'family', 'noun', 'poribar=family', 'Amader poribar choto ebong shukhi.', 'Our family is small and happy.', 'ebong=and|shukhi=happy', 'Clean core noun.'],
    ['atithi', 'ah-TEE-thee', 'guest', 'noun', 'atithi=guest', 'Ajke bashay atithi ashben.', 'Guests will come home today.', 'bashay=at home', 'Hospitality is sacred in Bengal.'],
    ['protibeshi', 'proh-tee-BEH-shee', 'neighbor', 'noun', 'protibeshi=neighbor', 'Amader protibeshi khub shohojogi.', 'Our neighbor is very cooperative.', 'shohojogi=helpful', 'Warm community word.'],
    ['amar poribar', 'AH-mar poh-ree-BAHR', 'my family', 'phrase', 'amar=my', 'Amar poribar Dhaka-te thake.', 'My family lives in Dhaka.', 'thake=lives', 'Zero gender agreement needed!'],
    ['priyo bondhu', 'PREE-yoh BOHN-dhoo', 'dear friend', 'phrase', 'priyo=dear', 'Tumi amar priyo bondhu.', 'You are my dear friend.', 'tumi=you(warm)', 'Warm personal phrase.'],
    ['ekshathe', 'ek-SHAH-theh', 'together', 'adv', 'ek=one|shathe=with', 'Amra ekshathe kaj kori.', 'We work together.', 'amra=we|kaj=work', 'Literally "with one".'],
    ['shonman', 'SHOHN-mahn', 'respect / honor', 'noun', 'shonman=respect', 'Boro-der shonman kora dorkar.', 'Respecting elders is important.', 'dorkar=needed', 'Core cultural anchor.'],
    ['Ini amar bondhu, Rifat.', 'EE-nee AH-mar BOHN-dhoo', 'This is my friend, Rifat. (polite)', 'sentence', 'ini=this person(polite)', 'Ini amar bondhu, Rifat.', 'Polite intro pronoun "ini"!', 'amar=my', 'Far more respectful than "e".'],
    ['Apnar shathe dekha hoye khub bhalo laglo.', 'AHP-nar SHAH-theh DEH-kha', 'So glad to meet you!', 'sentence', 'bhalo laglo=felt good', 'Apnar shathe dekha hoye khub bhalo laglo.', 'Gold-standard warm meeting line.', 'shathe=with', 'Natural native cadence.'],
    ['Amra shobai ekshathe bose kotha boli.', 'AHM-rah SHOH-by ek-SHAH-theh', 'Let us all sit and talk together.', 'sentence', 'shobai=everyone|bose=sitting', 'Amra shobai ekshathe bose kotha boli.', 'Warm hospitality invitation.', 'boli=let us speak', 'Natural team or family flow.'],
    ['Poribar-er shobaike amar shalam deben.', 'poh-ree-BAH-rer shoh-BY-keh', 'Give my warm regards to your family.', 'sentence', 'shalam=regards|deben=please give', 'Poribar-er shobaike amar shalam deben.', 'Beloved gracious closing.', 'shobaike=to everyone', 'High-trust cultural touch.'],
  ],
];
