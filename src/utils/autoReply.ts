import { AppType, AutoReplyConfig, AutoReplyMode, ReplyReference } from '../types';
import { parseApiJson } from './api';

export interface RecentMessageSnippet {
  id?: string | number;
  sender: string;
  senderName?: string;
  text: string;
}

export function cleanHumanChatText(text: string): string {
  return String(text || '')
    .replace(/([.!?])[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, '$1 ')
    .replace(/[ \t]*(?:---+|_{2,}|--|—|–)[ \t]*/g, ', ')
    .replace(/,[ \t]*,+/g, ',')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'to', 'of', 'in', 'on', 'at', 'for', 'with',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'i', 'you', 'we', 'they', 'he',
  'she', 'it', 'me', 'my', 'your', 'our', 'their', 'this', 'that', 'these', 'those', 'do',
  'does', 'did', 'have', 'has', 'had', 'will', 'would', 'can', 'could', 'should', 'may',
  'might', 'just', 'so', 'very', 'really', 'now', 'here', 'there', 'then', 'about', 'from',
  'please', 'plz', 'pls', 'sir', 'bro', 'dear', 'hey', 'hi', 'hello', 'ok', 'okay', 'yes', 'no',
  'receive', 'received', 'send', 'sent', 'give', 'gave', 'get', 'got', 'need', 'want', 'make'
]);

function pickNonRepeating(options: string[], recentContactReplies: string[]): string {
  const fresh = options.filter(
    (opt) => !recentContactReplies.some((prev) => prev.toLowerCase() === opt.toLowerCase())
  );
  const pool = fresh.length > 0 ? fresh : options;
  return pool[Math.floor(Math.random() * pool.length)];
}

function extractAmounts(text: string): string[] {
  const matches = text.match(
    /(?:\$\s?\d+(?:,\d{3})*(?:\.\d+)?|\b\d+(?:,\d{3})*(?:\.\d+)?\s?(?:usd|dollars?|eur|euros?|credits?|coins?|btc|usdt|gbp|%))/gi
  );
  return matches ? matches.map((m) => m.trim()) : [];
}

function extractTimeRefs(text: string): string[] {
  const matches = text.match(
    /(?:\b\d{1,2}:\d{2}\s?(?:am|pm)?\b|\b(?:today|tonight|tomorrow|yesterday|morning|afternoon|evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|this week|this weekend|\d+\s?(?:min|mins|minutes|hour|hours|hr|hrs|days?))\b)/gi
  );
  return matches ? matches.map((m) => m.trim()) : [];
}

function extractTopicPhrase(text: string): string {
  const cleaned = text
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/[^\w\s$']/g, ' ')
    .trim();
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w.toLowerCase()));
  if (words.length === 0) return '';
  return words.slice(0, 4).join(' ');
}

function isShortAck(lower: string): boolean {
  return /^(?:ok+|okay|yes|yeah|yep|yup|sure|alright|fine|no|nope|nah|done|sent|ready|check|k+|kk|lol|haha|hahaha|nice|cool|bet|\?\?+|\!+)$/i.test(
    lower.trim()
  );
}

/**
 * Generates an accurate, context-aware automated reply tailored directly to the user's message
 * and recent conversation context, respecting 'friend', 'cooperation', or 'argument' stance.
 */
export function generateAutoReply(
  userMessage: string,
  config?: AutoReplyConfig,
  contactName?: string,
  recentMessages?: RecentMessageSnippet[]
): string {
  if (config?.customReply && config.customReply.trim()) {
    return cleanHumanChatText(config.customReply.trim());
  }

  const mode: AutoReplyMode = config?.mode || 'friend';
  const raw = (userMessage || '').trim();
  const lower = raw.toLowerCase();
  const firstName = contactName ? contactName.split(' ')[0] : 'friend';

  const recentContactReplies = (recentMessages || [])
    .filter((m) => m.sender !== 'me' && m.sender !== 'system' && m.text)
    .slice(-5)
    .map((m) => m.text);
  const lastContactQuestion = [...recentContactReplies]
    .reverse()
    .find((t) => t.includes('?') || /\b(send|confirm|sort|check|give|let me know|tell me|what|how|where)\b/i.test(t));

  const amounts = extractAmounts(raw);
  const amount = amounts[0];
  const timeRefs = extractTimeRefs(raw);
  const timeRef = timeRefs[0];
  const topic = extractTopicPhrase(raw);

  const finalize = (s: string) => cleanHumanChatText(s);

  // 1. Photo / Voice / Location attachments
  if (/^(?:📷\s*photo|photo|🎤\s*\[voice|voice message)/i.test(lower) || lower.includes('shared location')) {
    if (lower.includes('voice')) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `I listened to your voice note, and I still don't buy that explanation. Write out the exact facts here.`,
                `Sending a voice note doesn't answer my point. Give me a straight written answer.`
              ]
            : mode === 'friend'
              ? [
                  `Just listened to your voice note haha, totally hear you! What made you think of that just now?`,
                  `Got your voice note! Sounds like a whole story, tell me the rest when you get a sec.`
                ]
              : [
                  `Just listened to your voice note, loud and clear! I'll follow up on what you mentioned right away.`,
                  `Got your voice message! Thanks for explaining that clearly, I'm on it.`
                ],
          recentContactReplies
        )
      );
    }
    if (lower.includes('location')) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `Why are you sharing that location now? That wasn't where we agreed to sort this out.`,
                `I see the location pin, but we need to settle the main issue before anyone goes anywhere.`
              ]
            : mode === 'friend'
              ? [
                  `Ooh got the pin! Looks super close by actually, are you heading there right now?`,
                  `Nice, I see where you are! Let me know once you get settled in.`
                ]
              : [
                  `Got the location pin! Thanks for sharing, I'll check the route and update you shortly.`,
                  `Location received! That helps a lot, I'll coordinate from here.`
                ],
          recentContactReplies
        )
      );
    }
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `I looked at that photo, and it still doesn't prove what you're claiming.`,
              `A screenshot alone doesn't clear this up, look closer at the details.`
            ]
          : mode === 'friend'
            ? [
                `Wait I love that pic! Looks awesome, where did you take that?`,
                `Just saw the photo you sent! Everything looks super clean, what's the backstory?`
              ]
            : [
                `Got the photo, thanks! Everything in the image looks clear, let me know the next step.`,
                `Received the picture! Appreciate you sending that over so quickly.`
              ],
        recentContactReplies
      )
    );
  }

  // 2. Short nudges like "??", "hello?", "reply"
  if (/^\?+$/.test(lower) || /^(?:reply|answer me|u there|you there|are you there|anyone there)\??$/i.test(lower)) {
    const contextRef = lastContactQuestion ? ` about "${lastContactQuestion.slice(0, 55)}"` : '';
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `I saw your message${contextRef}. I'm waiting for a real answer from you, not "??".`,
              `Don't rush me with question marks, address what I asked${contextRef} first.`
            ]
          : mode === 'friend'
            ? [
                `My bad, stepped away from my phone for a sec! I'm right here now${contextRef}, what's going on?`,
                `Yup I'm here! Sorry I missed that ping, talk to me, what happened?`
              ]
            : [
                `I'm right here! Sorry for the brief delay, let's pick right back up${contextRef}.`,
                `Hey! Yes I'm online now. Tell me what you need and we'll sort it out together.`
              ],
        recentContactReplies
      )
    );
  }

  // 3. Greetings & check-ins
  if (/^(?:hi+|hey+|hello+|good\s*(?:morning|afternoon|evening)|yo+|sup|what'?s up|how are you|how r u|how's it going|how is it going|wsg|wyd)[!.\s?]*$/i.test(lower)) {
    const isAskingHow = /how (?:are|r) (?:you|u)|how'?s it going|what'?s up|wsg|wyd/i.test(lower);
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? isAskingHow
            ? [
                `Honestly, I've been waiting on an update from you. Can we actually resolve this today?`,
                `Not great while things are still up in the air. Let's get straight to the point.`
              ]
            : [
                `Hey. Before we move on, we still need to settle what we discussed earlier.`,
                `Hello, glad you finally texted. Are we actually fixing this now?`
              ]
          : mode === 'friend'
            ? isAskingHow
              ? [
                  `Doing pretty good tbh, just chilling and catching up on stuff! How's your day going so far?`,
                  `All good over here! Honestly just glad to hear from you, what have you been up to today?`
                ]
              : [
                  `Heyyy! Good to see you pop up, how's everything going with you today?`,
                  `Yo! What's good? Tell me everything, how's your week treating you?`
                ]
            : isAskingHow
              ? [
                  `Hey! Doing well on my end, thanks for asking. How are things going with you today?`,
                  `Hi! Everything's going smoothly here, hope you're having a great day too. What's on your mind?`
                ]
              : [
                  `Hey! Great to hear from you, how can I help you out today?`,
                  `Hello! Good timing, I'm online right now. What are we working on?`
                ],
        recentContactReplies
      )
    );
  }

  // 4. Financial / Deposit / Withdrawal / Payment / Trade topics
  if (
    amount ||
    /\b(deposit|withdraw|withdrawal|payment|paid|pay|transfer|send money|money|balance|trade|profit|account|wallet|fee|charge|refund|sort|receipt|tx|invoice|price|cost)\b/i.test(
      lower
    )
  ) {
    const amtText = amount ? amount : 'the payment';
    if (/\b(withdraw|withdrawal|cash out|payout)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `You keep asking about withdrawing${amount ? ` ${amount}` : ''}, yet you still haven't confirmed the first step.`,
                `I'm not believing that withdrawal goes through smoothly until I see concrete confirmation${amount ? ` for ${amount}` : ''}.`
              ]
            : mode === 'friend'
              ? [
                  `Fingers crossed that ${amount ? `${amount} ` : ''}withdrawal hits your account super fast! Did they give you an ETA yet?`,
                  `Honestly once ${amtText} clears, you can finally relax a bit. Keep me updated on how quick it lands.`
                ]
              : [
                  `Yes, once ${amtText} is verified, your withdrawal can be processed straight to your account without delay.`,
                  `Understood on the withdrawal${amount ? ` (${amount})` : ''}, let's double check the details first so it clears cleanly.`
                ],
          recentContactReplies
        )
      );
    }

    if (/\b(sent|paid|transferred|done|deposited|sorted)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `You say you sent ${amtText}, so where is the transaction receipt or reference number?`,
                `Saying ${amtText} is paid doesn't prove it, share the exact confirmation right now.`
              ]
            : mode === 'friend'
              ? [
                  `Niceee, glad you got ${amtText} taken care of! Let me know when it shows as confirmed on your end.`,
                  `Sweet! Always feels good getting ${amtText} out of the way. Everything look good on the receipt?`
                ]
              : [
                  `Awesome, thank you for confirming ${amtText}! Share the reference or screenshot whenever you're ready so I can log it.`,
                  `Got it, glad ${amtText} went through! I'll verify it right away and update you.`
                ],
          recentContactReplies
        )
      );
    }

    if (/\b(refund|back|return)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `If you wanted a refund of ${amtText}, you should have raised it before starting the process.`,
                `Asking for ${amtText} back right now makes no sense after everything was already set up.`
              ]
            : mode === 'friend'
              ? [
                  `Ugh yeah I don't blame you for wanting ${amtText} back, definitely push to get that sorted cleanly!`,
                  `For real, ask for the full ${amtText} back and save your receipts just in case.`
                ]
              : [
                  `I hear you regarding ${amtText}, let's review your transaction record together so we handle it fairly and quickly.`,
                  `No problem, let's check the status of ${amtText} and get this resolved smoothly for you.`
                ],
          recentContactReplies
        )
      );
    }

    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Why are the numbers for ${amtText} changing again? Check what we agreed on originally.`,
              `That ${amount ? `${amount} figure` : 'payment figure'} makes no sense to me, break down how you calculated that.`
            ]
          : mode === 'friend'
            ? [
                `Gotcha on ${amtText}, honestly just double check the details first so there are no surprises later. What's the plan with it?`,
                `Makes sense! Dealing with ${amtText} can be a bit much sometimes, want a second pair of eyes on it?`
              ]
            : [
                `Got it regarding ${amtText}. Let's confirm the exact steps and make sure everything lines up properly.`,
                `Makes sense! Once ${amtText} is confirmed, we can move right ahead with the next step.`
              ],
        recentContactReplies
      )
    );
  }

  // 5. Login / Credentials / Verification / Code / Account access
  if (/\b(login|password|email|account|code|otp|verify|verification|link|number|details)\b/i.test(lower)) {
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Why didn't you send the exact ${topic || 'account details'} earlier instead of making me chase you?`,
              `Those ${topic || 'details'} aren't matching up on my side, double check what you just sent.`
            ]
          : mode === 'friend'
            ? [
                `Did the ${topic || 'verification'} end up working for you or is it still acting weird?`,
                `Hate when ${topic || 'login stuff'} glitches like that, let me know if it finally lets you in!`
              ]
            : [
                `Got it! Send over the ${topic || 'details'} safely here and I'll verify everything right away.`,
                `Thanks for updating me on the ${topic || 'account details'}, let me know as soon as you're ready to verify.`
              ],
        recentContactReplies
      )
    );
  }

  // 6. Personal mood / Feelings / Stories
  const hasScheduleCue = /\b(meet|meeting|schedule|call|zoom|available|free|hang out|hangout|lunch|dinner|coffee|tonight|tomorrow|\d{1,2}:\d{2})\b/i.test(lower);
  if (
    !hasScheduleCue &&
    /\b(tired|exhausted|stressed|happy|excited|sad|bored|sick|hungry|work|job|school|exam|weekend|movie|music|food|eat|eating|sleep)\b/i.test(lower)
  ) {
    if (mode === 'friend') {
      return finalize(
        pickNonRepeating(
          [
            `Honestly I feel that so much right now lol, ${topic ? `dealing with ${topic}` : 'days like that'} really take it out of you. Take a little breather if you can!`,
            `Wait really? Tell me more about ${topic || 'that'}! Sounds like your day has been non-stop.`,
            `No way, you definitely deserve to unwind after ${topic || 'all that'}. What are you getting up to tonight?`
          ],
          recentContactReplies
        )
      );
    }
  }

  // 7. Schedule / Timing / Calls / Meetings
  if (timeRef || /\b(meet|meeting|schedule|call|zoom|available|free|busy|late|wait|soon|hang out|hangout|lunch|dinner|coffee)\b/i.test(lower)) {
    const tLabel = timeRef || 'then';
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `No, pushing this to ${tLabel} doesn't work. We keep delaying this and nothing gets done.`,
              `You always say ${tLabel} and then disappear. Let's handle it right now.`
            ]
          : mode === 'friend'
            ? [
                `Ooh ${tLabel} sounds super good! Count me in, what time were you thinking?`,
                `Yeah ${tLabel} totally works for me! I'll keep my schedule open, just text me when you're ready.`
              ]
            : [
                `${tLabel.charAt(0).toUpperCase() + tLabel.slice(1)} works great for me! I'll make sure I'm available then.`,
                `Perfect, let's lock in ${tLabel}. Ping me a few minutes before so we're both ready.`
              ],
        recentContactReplies
      )
    );
  }

  // 8. Thanks / Apologies / Laughter
  if (/\b(thanks|thank you|thx|ty|appreciate|grateful)\b/i.test(lower)) {
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Don't thank me yet, let's actually see you follow through on what you promised.`,
              `You're welcome, just make sure this actually gets finished properly this time.`
            ]
          : mode === 'friend'
            ? [
                `Anytime! You know I've always got your back, what else is new with you?`,
                `Of course! Seriously no need to thank me, always happy to help.`
              ]
            : [
                `You're very welcome! Always happy to help and work through this with you.`,
                `Anytime at all! Glad we could get that sorted out smoothly.`
              ],
        recentContactReplies
      )
    );
  }

  if (/\b(sorry|apologize|my bad|forgive|oops|mistake)\b/i.test(lower)) {
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Saying sorry doesn't fix what happened. What are you actually going to do differently right now?`,
              `An apology is cheap, show me through action that you're serious.`
            ]
          : mode === 'friend'
            ? [
                `Hey don't even worry about it at all! Seriously, you're totally good, what are we doing next?`,
                `All good! Stuff happens, don't stress over it for a second.`
              ]
            : [
                `No worries at all! These things happen, let's just move forward together from here.`,
                `Totally fine, don't stress about it! Thanks for being upfront about it.`
              ],
        recentContactReplies
      )
    );
  }

  // 9. Short agreements / denials / laughs referencing previous question
  if (isShortAck(lower)) {
    if (/^(?:lol|haha|hahaha|nice|cool|bet)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `It's not funny, stay focused on solving what we started.`,
                `Laughing it off doesn't settle anything. Let's get serious.`
              ]
            : mode === 'friend'
              ? [
                  `Right?! Haha I knew you'd vibe with that. Anyway what are your plans for the rest of the day?`,
                  `Lol for real! Wait quick question, are you free later or pretty booked up?`
                ]
              : [
                  `Glad we're on the same page! Let me know whenever you want to take the next step.`,
                  `Sounds great! Ready whenever you are.`
                ],
          recentContactReplies
        )
      );
    }

    const isNegative = /^(no|nope|nah)\b/i.test(lower);
    const prevRef = lastContactQuestion ? ` about "${lastContactQuestion.slice(0, 48)}"` : '';
    if (isNegative) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `Wait, what do you mean "no"${prevRef}? You can't just shut it down without giving a reason.`,
                `Saying no isn't an explanation${prevRef}, tell me what your actual objection is.`
              ]
            : mode === 'friend'
              ? [
                  `Fair enough! No pressure at all${prevRef}, what would you rather do instead?`,
                  `Haha totally fine! Good thing I checked, what sounds better to you?`
                ]
              : [
                  `Gotcha, no problem if that doesn't work${prevRef}. What alternative works better for you?`,
                  `Okay, understood! Let me know what needs to change so we can adjust.`
                ],
          recentContactReplies
        )
      );
    }
    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Don't just give me a one-word reply${prevRef}, confirm the exact details so there's no confusion later.`,
              `Saying "${raw}" doesn't actually resolve anything${prevRef}. Be specific.`
            ]
          : mode === 'friend'
            ? [
                `Bet, sounds like a plan${prevRef}! Hit me up whenever you're ready.`,
                `Awesome! Glad we're on the same wavelength, anything else on your mind?`
              ]
            : [
                `Awesome, glad we're aligned${prevRef}! I'll go ahead and move to the next step.`,
                `Perfect, noted! Let me know if anything else comes up on your side.`
              ],
        recentContactReplies
      )
    );
  }

  // 10. Direct Questions
  if (
    raw.includes('?') ||
    /^(?:what|when|where|who|why|how|can|could|will|would|did|do|does|are|is|have|has|should|which|tell me)\b/i.test(lower)
  ) {
    if (/\b(?:what|which)\s+(?:do you think|are your thoughts|should|would you)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `Honestly? I think ${topic || 'that idea'} has major flaws you haven't thought through yet.`,
                `My honest opinion on ${topic || 'this'}: it won't work unless we change the whole approach.`
              ]
            : mode === 'friend'
              ? [
                  `Honestly, I think going with ${topic || 'your gut'} makes total sense! What side are you leaning toward right now?`,
                  `Personally I'd say keep it simple${topic ? ` with ${topic}` : ''}, wait what's making you hesitate?`
                ]
              : [
                  `I think ${topic || 'that'} is a solid direction! Let's map out the easiest next step together.`,
                  `That sounds very reasonable to me${topic ? ` regarding ${topic}` : ''}. I'm fully on board.`
                ],
          recentContactReplies
        )
      );
    }

    if (/\b(why|how come)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `Why? Because ${topic ? `with "${topic}", ` : ''}you didn't stick to the original plan and now we're behind.`,
                `You already know why${topic ? ` about ${topic}` : ''}, stop acting surprised and address the facts.`
              ]
            : mode === 'friend'
              ? [
                  `Honestly? Probably just because ${topic ? `${topic} took a weird turn` : 'things got a little hectic earlier'}. Honestly glad we're talking it out though!`,
                  `Good question haha, I wondered the same thing${topic ? ` about ${topic}` : ''}! What do you make of it?`
                ]
              : [
                  `Good question${topic ? ` about ${topic}` : ''}, it was set up that way to keep everything reliable and smooth for both of us.`,
                  `That's fair to ask${topic ? ` regarding ${topic}` : ''}. It prevents unnecessary delays later.`
                ],
          recentContactReplies
        )
      );
    }

    if (/\b(can you|could you|will you|would you|help|assist)\b/i.test(lower)) {
      return finalize(
        pickNonRepeating(
          mode === 'argument'
            ? [
                `Why should I handle ${topic || 'that'} right now when you haven't done your part yet?`,
                `I'm not stepping in on ${topic || 'this'} until you clear up the issue we talked about.`
              ]
            : mode === 'friend'
              ? [
                  `Yeah of course I can help with ${topic || 'that'}! Tell me exactly what you need and we'll knock it out.`,
                  `For sure, got you covered${topic ? ` on ${topic}` : ''}! What's the first thing you need done?`
                ]
              : [
                  `Yes, of course I can help with ${topic || 'that'}! Send any extra details you have and I'll get right on it.`,
                  `Definitely, consider it handled${topic ? ` for ${topic}` : ''}. I'll keep you posted as soon as it's done.`
                ],
          recentContactReplies
        )
      );
    }

    return finalize(
      pickNonRepeating(
        mode === 'argument'
          ? [
              `Wait, why are you asking "${raw.slice(0, 55)}" now? We already went over ${topic || 'this'} earlier.`,
              `That question about ${topic || 'this'} misses the whole point. Check what I wrote before.`
            ]
          : mode === 'friend'
            ? [
                `Oh good question${topic ? ` about ${topic}` : ''}! Honestly from what I've seen it looks pretty promising, what are you thinking of doing?`,
                `Wait yeah about "${raw.slice(0, 52)}", I'd go for it honestly! Have you talked to anyone else about it yet?`
              ]
            : [
                `Good question about ${topic || 'that'}! Yes, everything looks solid on my side, what would you like to do next?`,
                `Regarding "${raw.slice(0, 55)}", yes that looks completely fine from here. Ready whenever you are!`
              ],
        recentContactReplies
      )
    );
  }

  // 11. Specific statement reflection
  const snippet = raw.length > 64 ? `${raw.slice(0, 61)}...` : raw;
  const topicNote = topic || snippet;

  if (mode === 'argument') {
    return finalize(
      pickNonRepeating(
        [
          `Hold on, saying "${snippet}" doesn't line up with what you told me before.`,
          `I completely disagree on ${topicNote}. Look at the facts instead of spinning it.`,
          `Wait a second, ${firstName}, why are you claiming "${snippet}" when we both know that's off?`,
          `That point about ${topicNote} makes zero sense to me. Back it up with real proof.`
        ],
        recentContactReplies
      )
    );
  }

  if (mode === 'friend') {
    return finalize(
      pickNonRepeating(
        [
          `Wait for real? "${snippet}", honestly that makes a lot of sense! What's your next move with it?`,
          `Totally get where you're coming from on ${topicNote}! How are you feeling about it all right now?`,
          `Haha okay I hear you on "${snippet}", keep going with that energy and tell me what happens next!`,
          `That's so true about ${topicNote}. Wait, did that just happen today or earlier this week?`
        ],
        recentContactReplies
      )
    );
  }

  return finalize(
    pickNonRepeating(
      [
        `Got it, "${snippet}" makes total sense to me. Let's go ahead with that!`,
        `I completely agree on ${topicNote}! I'll align everything on my end right now.`,
        `Sounds good regarding ${topicNote}, appreciate the clear update!`,
        `Understood clearly on "${snippet}". Count on me, let's take care of it together.`
      ],
      recentContactReplies
    )
  );
}

/**
 * Requests a direct, multi-turn conversational response from the server Gemini AI endpoint,
 * cleanly falling back to the local contextual engine if offline or unavailable.
 */
export async function fetchContextualAutoReply(params: {
  authToken?: string | null;
  appType: AppType;
  contactName: string;
  userMessage: string;
  config: AutoReplyConfig;
  recentMessages: RecentMessageSnippet[];
}): Promise<string> {
  const { authToken, appType, contactName, userMessage, config, recentMessages } = params;

  if (config.customReply && config.customReply.trim()) {
    return cleanHumanChatText(config.customReply.trim());
  }

  if (authToken) {
    try {
      const response = await fetch('/api/auto-reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          appType,
          contactName,
          message: userMessage,
          mode: config.mode,
          customReply: config.customReply || '',
          recentMessages: recentMessages.slice(-14)
        })
      });

      if (response.ok) {
        const data = await parseApiJson<{ reply?: string | null; fallback?: boolean }>(response);
        if (data?.reply && typeof data.reply === 'string' && data.reply.trim()) {
          return cleanHumanChatText(data.reply.trim());
        }
      }
    } catch {
      // Network or server fallback
    }
  }

  return generateAutoReply(userMessage, config, contactName, recentMessages);
}

export function getSamplePreview(mode: AutoReplyMode): string {
  if (mode === 'argument') {
    return '“Hold on, saying that doesn’t line up with what we agreed on. Check the facts first.”';
  }
  if (mode === 'friend') {
    return '“Wait for real?! Honestly I totally feel you on that, tell me what happened next!”';
  }
  return '“Got it, that makes total sense! Let’s go ahead and handle the next step together.”';
}

export interface GroupReplyItem {
  senderName: string;
  senderAvatar?: string;
  text: string;
  isVoiceNote?: boolean;
  duration?: string;
  replyTo?: ReplyReference;
}

function isTradingTopic(topic: string): boolean {
  return /\b(trad|beginner|forex|crypto|stock|market|chart|candlestick|pip|entry|stop\s*loss|swing|scalp|btc|eth|gold|xau|nasdaq)\b/i.test(
    topic
  );
}

export function generateGroupReplies(params: {
  groupName: string;
  groupTopic: string;
  members: Array<{ name: string; avatar?: string }>;
  userMessage: string;
  voiceNotesEnabled?: boolean;
  recentMessages?: RecentMessageSnippet[];
  isBackground?: boolean;
}): GroupReplyItem[] {
  const {
    groupTopic,
    members,
    userMessage,
    voiceNotesEnabled,
    recentMessages = [],
    isBackground = false
  } = params;
  if (!members || members.length === 0) return [];

  const topic = (groupTopic || 'everyday updates and casual chat').trim();
  const raw = (userMessage || '').trim();
  const cleanUser = raw.replace(/^🎤\s*\[?Voice[^\]]*\]?:?\s*/i, '').trim() || topic;
  const snippet = cleanUser.length > 48 ? `${cleanUser.slice(0, 45)}...` : cleanUser;
  const recentTexts = recentMessages.slice(-8).map((m) => m.text);

  const quotableMessages = recentMessages.filter(
    (m) => m.text && m.text.trim().length > 2 && m.sender !== 'system'
  );

  const shuffled = [...members].sort(() => Math.random() - 0.5);
  const replyCount = isBackground ? 1 : Math.min(shuffled.length, Math.random() > 0.35 ? 2 : 1);
  const picked = shuffled.slice(0, replyCount);
  const trading = isTradingTopic(topic);

  return picked.map((member, index) => {
    const first = member.name.split(' ')[0];
    const shouldVoice = Boolean(
      voiceNotesEnabled &&
        ((isBackground && Math.random() > 0.72) ||
          (!isBackground && (index === 1 || (replyCount === 1 && Math.random() > 0.48))))
    );

    // ~50% chance to reply directly to an existing message in the group
    let chosenReplyRef: ReplyReference | undefined;
    if (quotableMessages.length > 0 && (isBackground ? Math.random() > 0.42 : Math.random() > 0.45)) {
      const targetPool = index === 0 ? quotableMessages.slice(-3) : quotableMessages.slice(-4);
      const targetMsg = targetPool[Math.floor(Math.random() * targetPool.length)];
      if (targetMsg) {
        const senderLabel =
          targetMsg.sender === 'me'
            ? 'You'
            : targetMsg.senderName || targetMsg.sender || member.name;
        if (senderLabel !== member.name) {
          chosenReplyRef = {
            id: targetMsg.id,
            sender: senderLabel,
            text: cleanHumanChatText(targetMsg.text).slice(0, 90)
          };
        }
      }
    }

    let text: string;
    if (trading) {
      if (isBackground) {
        text = pickNonRepeating(
          [
            `Quick tip for anyone practicing this week, stick to a demo account until your win rate feels steady on 15m charts.`,
            `Wait are you guys marking support and resistance zones on the daily chart before dropping to the 1H for entries?`,
            `Honestly best rule I learned early in ${topic} is keeping risk around 1% per trade so a bad candle never wipes your mood.`,
            `Watch how price reacts around yesterday's high before jumping in, chasing green candles got me stopped out last week haha.`,
            `Anyone journaling their setups today? Writing down why you entered makes spotting mistakes way easier.`,
            `Always set your stop loss before hitting buy, waiting to place it manually usually hurts when volatility spikes.`
          ],
          recentTexts
        );
      } else if (index === 0) {
        text = pickNonRepeating(
          [
            `Yeah totally agree on "${snippet}", waiting for the candle to close above resistance saved me from a fakeout yesterday.`,
            `Good call mentioning "${snippet}"! When starting out in ${topic}, keeping position size small helps you stay calm.`,
            `For real, checking the higher timeframe trend first before looking at "${snippet}" makes setups way cleaner.`,
            `Hey ${first} here, I tested that exact approach on my demo account this morning and the risk to reward felt much safer.`
          ],
          recentTexts
        );
      } else {
        text = pickNonRepeating(
          [
            `Seconding that! Also never skip setting your stop loss, protecting your capital is rule number one.`,
            `Truth! I used to enter out of FOMO, now if I miss the zone I just wait for the next pullback.`,
            `Smart take. What timeframe are most of you watching today, 15m or 1H?`,
            `100%, small steady wins beat rushing a huge lot size every single time.`
          ],
          recentTexts
        );
      }
    } else if (isBackground) {
      text = pickNonRepeating(
        [
          `Hey everyone, any fresh thoughts on ${topic} before later today?`,
          `Just checking back in on ${topic}, honestly feeling pretty good about how things are shaping up.`,
          `Quick update from me on ${topic}, let's keep things simple and lock in a plan tonight.`,
          `Haha I was literally thinking about ${topic} earlier, curious what everyone else thinks too.`
        ],
        recentTexts
      );
    } else if (index === 0) {
      text = pickNonRepeating(
        [
          `Honestly I agree on "${snippet}", especially with how ${topic} has been going lately!`,
          `Good point about "${snippet}"! That ties straight into ${topic}, what do the rest of you think?`,
          `Yeah for real! Looking at ${topic}, "${snippet}" makes total sense from my side too.`,
          `Hey ${first} here, I was literally just thinking about "${snippet}" for ${topic} today.`
        ],
        recentTexts
      );
    } else {
      text = pickNonRepeating(
        [
          `Seconding that! If we stay on top of ${topic} this week we'll all be in a much better spot.`,
          `Quick thought on ${topic}, let's lock in the details tonight before everyone gets busy.`,
          `Real talk, glad someone brought up "${snippet}" in here because ${topic} needed an update.`,
          `Count me in too! Drop more thoughts on ${topic} whenever you're free.`
        ],
        recentTexts
      );
    }

    if (shouldVoice) {
      const secs = Math.floor(4 + Math.random() * 10);
      const voiceScript = trading
        ? pickNonRepeating(
            [
              `Hey guys, quick voice note on ${topic}, remember to wait for confirmation on your support zone and keep your stop loss tight before entering.`,
              `Yo team, just hopping on audio for a second, honestly demo practice and strict 1% risk per trade helped my consistency way more than rushing entries.`,
              `Quick audio from ${first}, don't chase big green candles today, let price come back to your level and stick to your trading plan.`
            ],
            recentTexts
          )
        : pickNonRepeating(
            [
              `Hey everyone, quick voice note on ${topic}, I completely back what was just said about ${snippet}, let's keep the momentum going!`,
              `Yo guys, hopping on a quick voice note here, regarding ${topic}, I'm totally down with "${snippet}".`,
              `Quick audio from ${first}, honestly love where ${topic} is heading right now, let's lock this in!`
            ],
            recentTexts
          );
      return {
        senderName: member.name,
        senderAvatar: member.avatar,
        text: cleanHumanChatText(voiceScript),
        isVoiceNote: true,
        duration: `0:${secs < 10 ? `0${secs}` : secs}`,
        replyTo: chosenReplyRef
      };
    }

    return {
      senderName: member.name,
      senderAvatar: member.avatar,
      text: cleanHumanChatText(text),
      isVoiceNote: false,
      replyTo: chosenReplyRef
    };
  });
}

export async function fetchGroupReplies(params: {
  authToken?: string | null;
  appType: AppType;
  groupName: string;
  groupTopic: string;
  members: Array<{ name: string; avatar?: string }>;
  userMessage: string;
  voiceNotesEnabled?: boolean;
  recentMessages: RecentMessageSnippet[];
  isBackground?: boolean;
}): Promise<GroupReplyItem[]> {
  const {
    authToken,
    appType,
    groupName,
    groupTopic,
    members,
    userMessage,
    voiceNotesEnabled,
    recentMessages,
    isBackground = false
  } = params;
  if (!members || members.length === 0) return [];

  if (authToken) {
    try {
      const resp = await fetch('/api/group-reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          appType,
          groupName,
          groupTopic,
          members: members.map((m) => ({ name: m.name })),
          message: userMessage,
          voiceNotesEnabled: Boolean(voiceNotesEnabled),
          isBackground: Boolean(isBackground),
          recentMessages: recentMessages.slice(-14)
        })
      });

      if (resp.ok) {
        const data = await parseApiJson<{
          replies?: Array<{
            senderName: string;
            text: string;
            isVoiceNote?: boolean;
            durationSeconds?: number;
            replyToIndex?: number | null;
          }> | null;
        }>(resp);
        if (Array.isArray(data?.replies) && data.replies.length > 0) {
          const slicedRecent = recentMessages.slice(-14);
          return data.replies
            .map((r) => {
              const matchedMember =
                members.find((m) => m.name.toLowerCase() === String(r.senderName || '').toLowerCase()) ||
                members[Math.floor(Math.random() * members.length)];
              const secs = Math.max(3, Math.min(24, Math.round(Number(r.durationSeconds || 5))));

              let replyRef: ReplyReference | undefined;
              if (typeof r.replyToIndex === 'number' && r.replyToIndex >= 0 && r.replyToIndex < slicedRecent.length) {
                const target = slicedRecent[r.replyToIndex];
                if (target && target.text && target.sender !== 'system') {
                  const senderLabel =
                    target.sender === 'me' ? 'You' : target.senderName || target.sender;
                  if (senderLabel !== matchedMember.name) {
                    replyRef = {
                      id: target.id,
                      sender: senderLabel,
                      text: cleanHumanChatText(target.text).slice(0, 90)
                    };
                  }
                }
              }

              return {
                senderName: matchedMember.name,
                senderAvatar: matchedMember.avatar,
                text: cleanHumanChatText(String(r.text || '')),
                isVoiceNote: Boolean(voiceNotesEnabled && r.isVoiceNote),
                duration: r.isVoiceNote ? `0:${secs < 10 ? `0${secs}` : secs}` : undefined,
                replyTo: replyRef
              };
            })
            .filter((item) => item.text.length > 0);
        }
      }
    } catch {
      // Seamless fallback to local realistic group engine
    }
  }

  return generateGroupReplies({
    groupName,
    groupTopic,
    members,
    userMessage,
    voiceNotesEnabled,
    recentMessages,
    isBackground
  });
}

export function generateLiveStreamComment(topic: string, viewerName: string): string {
  const first = viewerName.split(' ')[0] || 'Viewer';
  const trading = isTradingTopic(topic || '');
  const pool = trading
    ? [
        `Watching the support zone closely right now, appreciate the breakdown!`,
        `Are you looking at the 15m candle close or waiting for the 1H retest?`,
        `Just joined from mobile, clear explanation on stop loss placement 🙌`,
        `Risk management first! Needed that reminder before market open today.`,
        `How many confirmations do you wait for before taking an entry?`,
        `${first} here, been practicing on demo all week and this live session helps a ton!`,
        `Clean chart markup, zero clutter 🔥`
      ]
    : [
        `Just tuned in! Audio and video look super crisp 🙌`,
        `Love what you're covering on ${topic || 'this'} right now!`,
        `Hey everyone in the stream, glad I caught this live!`,
        `Great energy in this room, keep going 🔥`,
        `That point makes so much sense honestly, dropping a follow!`,
        `Hey ${first} checking in! Can you talk a bit more about what's next?`
      ];
  return cleanHumanChatText(pool[Math.floor(Math.random() * pool.length)]);
}

export interface GeneratedHistoryTurn {
  sender: 'me' | 'other';
  senderName?: string;
  text: string;
  time: string;
  dateDivider?: string;
  attachmentUrl?: string;
}

export interface WebImageResult {
  url: string;
  title: string;
  source: string;
}

export async function fetchInternetImageSearch(
  authToken: string | null | undefined,
  query: string
): Promise<WebImageResult[]> {
  if (!authToken || !query.trim()) return [];
  try {
    const resp = await fetch('/api/search-images', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({ query: query.trim() })
    });
    if (!resp.ok) return [];
    const data = await parseApiJson<{ images?: WebImageResult[] }>(resp);
    return Array.isArray(data?.images) ? data.images : [];
  } catch {
    return [];
  }
}

export async function fetchLiveStreamRandomComment(params: {
  authToken?: string | null;
  inviteCode?: string;
  topic: string;
  viewerName: string;
  recentComments?: Array<{ author: string; text: string }>;
}): Promise<string> {
  const { authToken, inviteCode, topic, viewerName, recentComments } = params;
  if (authToken && inviteCode) {
    try {
      const resp = await fetch(`/api/livestreams/${encodeURIComponent(inviteCode)}/random-comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          topic,
          viewerName,
          recentComments: (recentComments || []).slice(-8)
        })
      });
      if (resp.ok) {
        const data = await parseApiJson<{ comment?: { text?: string }; text?: string }>(resp);
        const text = cleanHumanChatText(data?.comment?.text || data?.text || '');
        if (text) return text;
      }
    } catch {
      // Fallback below
    }
  }
  return generateLiveStreamComment(topic, viewerName);
}

export interface GeneratedChatHistoryResult {
  turns: GeneratedHistoryTurn[];
  suggestedName?: string;
  suggestedTopic?: string;
}

const AUTO_GENERATED_NAMES = [
  'Maya Lin',
  'Jordan Brooks',
  'Elena Rostova',
  'Marcus Vance',
  'Sofia Alvarez',
  'Daniel Okafor',
  'Nadia Bennett',
  'Lucas Meyer',
  'Chloe Summers',
  'Devon Patel',
  'Hannah Kim',
  'Tariq Hassan'
];

function formatMinutes12h(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${m < 10 ? `0${m}` : m} ${ampm}`;
}

function parseClockMinutes(timeStr: string): number | null {
  const match = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!match) return null;
  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const mer = (match[3] || '').toLowerCase();
  if (!Number.isFinite(h) || !Number.isFinite(m) || m < 0 || m > 59) return null;
  if (mer === 'pm' && h < 12) h += 12;
  if (mer === 'am' && h === 12) h = 0;
  if (!mer && h > 23) return null;
  return h * 60 + m;
}

function normalizeTurnTimestamps(
  turns: GeneratedHistoryTurn[],
  startMinutes?: number
): GeneratedHistoryTurn[] {
  const now = new Date();
  const fallbackBase =
    typeof startMinutes === 'number'
      ? startMinutes
      : now.getHours() * 60 + now.getMinutes() - turns.length * 4 - 6;

  let prevMins: number | null = null;
  let sameMinuteRun = 0;

  return turns.map((turn, idx) => {
    if (turn.dateDivider && !turn.text && !turn.attachmentUrl) {
      return turn;
    }
    const parsed = parseClockMinutes(turn.time);
    if (parsed === null) {
      const nextMins = (prevMins ?? fallbackBase) + (idx === 0 ? 0 : 2 + (idx % 3));
      prevMins = nextMins;
      sameMinuteRun = 0;
      return { ...turn, time: formatMinutes12h(nextMins) };
    }

    if (prevMins !== null) {
      if (parsed === prevMins) {
        sameMinuteRun += 1;
        if (sameMinuteRun >= 2) {
          const bumped = prevMins + 2 + (idx % 3);
          prevMins = bumped;
          sameMinuteRun = 0;
          return { ...turn, time: formatMinutes12h(bumped) };
        }
      } else if (parsed < prevMins && prevMins - parsed < 720) {
        const bumped = prevMins + 1 + (idx % 4);
        prevMins = bumped;
        sameMinuteRun = 0;
        return { ...turn, time: formatMinutes12h(bumped) };
      } else {
        prevMins = parsed;
        sameMinuteRun = 0;
      }
    } else {
      prevMins = parsed;
    }

    return turn;
  });
}

function deduplicateGeneratedTurns(
  turns: GeneratedHistoryTurn[],
  existingMessages?: RecentMessageSnippet[]
): GeneratedHistoryTurn[] {
  const seen = new Set<string>(
    (existingMessages || [])
      .slice(-15)
      .map((m) => cleanHumanChatText(m.text || '').toLowerCase())
      .filter((t) => t.length > 6)
  );
  let lastDivider = '';
  const result: GeneratedHistoryTurn[] = [];

  for (const turn of turns) {
    if (turn.dateDivider && !turn.text && !turn.attachmentUrl) {
      const divKey = turn.dateDivider.trim().toLowerCase();
      if (divKey && divKey !== lastDivider) {
        lastDivider = divKey;
        result.push(turn);
      }
      continue;
    }
    const norm = cleanHumanChatText(turn.text || '').toLowerCase();
    if (norm && seen.has(norm) && !turn.attachmentUrl) {
      continue;
    }
    if (norm) seen.add(norm);
    result.push(turn);
  }
  return result;
}

export async function fetchGeneratedChatHistory(params: {
  authToken?: string | null;
  prompt: string;
  referenceMessage?: string;
  images?: string[];
  includeReferenceImages?: boolean;
  searchImages?: boolean;
  selectedWebImages?: string[];
  appType: AppType;
  contactName?: string;
  isGroup?: boolean;
  members?: string[];
  existingMessages?: RecentMessageSnippet[];
  existingContactNames?: string[];
  count?: number;
}): Promise<GeneratedChatHistoryResult> {
  const {
    authToken,
    prompt,
    referenceMessage = '',
    images = [],
    includeReferenceImages = false,
    searchImages = false,
    selectedWebImages = [],
    appType,
    contactName = '',
    isGroup,
    members,
    existingMessages = [],
    existingContactNames = [],
    count = 8
  } = params;
  const trimmedName = contactName.trim();
  const now = new Date();
  const clientMinutes = now.getHours() * 60 + now.getMinutes();

  if (authToken) {
    try {
      const resp = await fetch('/api/generate-chat-history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          prompt,
          referenceMessage,
          images,
          includeReferenceImages,
          searchImages,
          appType,
          contactName: trimmedName,
          isGroup: Boolean(isGroup),
          members: members || [],
          existingMessages: existingMessages.slice(-10),
          existingContactNames: existingContactNames.slice(0, 20),
          clientTimeMinutes: clientMinutes,
          requestNonce: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          count
        })
      });
      if (resp.ok) {
        const data = await parseApiJson<{
          turns?: GeneratedHistoryTurn[];
          suggestedName?: string;
          suggestedTopic?: string;
        }>(resp);
        if (Array.isArray(data?.turns) && data.turns.length > 0) {
          const rawTurns = data.turns
            .map((t) => ({
              sender: (t.sender === 'me' ? 'me' : 'other') as 'me' | 'other',
              senderName: t.senderName,
              text: cleanHumanChatText(String(t.text || '')),
              time: String(t.time || '').trim(),
              dateDivider: t.dateDivider ? String(t.dateDivider) : undefined,
              attachmentUrl: typeof t.attachmentUrl === 'string' && t.attachmentUrl ? t.attachmentUrl : undefined
            }))
            .filter((t) => t.text.length > 0 || Boolean(t.attachmentUrl) || Boolean(t.dateDivider));

          const deduped = deduplicateGeneratedTurns(rawTurns, existingMessages);
          const turns = normalizeTurnTimestamps(deduped);

          if (turns.length > 0) {
            if (selectedWebImages.length > 0) {
              selectedWebImages.forEach((imgUrl, idx) => {
                const slot = Math.min(turns.length - 1, idx * 2 + 1);
                if (!turns[slot].attachmentUrl) {
                  turns[slot].attachmentUrl = imgUrl;
                }
              });
            }

            return {
              suggestedName: trimmedName || data.suggestedName,
              suggestedTopic: data.suggestedTopic,
              turns
            };
          }
        }
      }
    } catch {
      // Fall back to rich non-repeating local engine below
    }
  }

  // Non-repeating realistic fallback when AI endpoint is unavailable
  const usedLowerNames = new Set(
    existingContactNames.map((n) => n.trim().toLowerCase()).filter(Boolean)
  );
  const availableNames = AUTO_GENERATED_NAMES.filter((n) => !usedLowerNames.has(n.toLowerCase()));
  const namePool = availableNames.length > 0 ? availableNames : AUTO_GENERATED_NAMES;
  const randomName = namePool[Math.floor(Math.random() * namePool.length)];

  const cleanPrompt = cleanHumanChatText(prompt || referenceMessage || 'catching up');
  const topicPhrase = extractTopicPhrase(cleanPrompt) || cleanPrompt.slice(0, 42);
  const snippet = cleanPrompt.length > 56 ? `${cleanPrompt.slice(0, 53)}...` : cleanPrompt;
  const promptLower = `${cleanPrompt} ${referenceMessage}`.toLowerCase();

  const fallbackName =
    trimmedName ||
    (isGroup
      ? prompt
        ? `${prompt.split(/\s+/).slice(0, 3).join(' ')} Group`
        : 'Weekend Crew'
      : randomName);

  const memberPool =
    members && members.length > 0
      ? members
      : isGroup
        ? [...AUTO_GENERATED_NAMES]
            .filter((n) => n !== fallbackName)
            .sort(() => Math.random() - 0.5)
            .slice(0, 4)
        : [fallbackName];

  const amounts = extractAmounts(`${prompt} ${referenceMessage}`);
  const mainAmount = amounts[0] || '';
  const timeRefs = extractTimeRefs(`${prompt} ${referenceMessage}`);
  const mainTimeRef = timeRefs[0] || 'this evening';
  const total = Math.max(4, Math.min(18, count));
  const isContinuing = existingMessages.length > 0;
  const firstName = fallbackName.split(' ')[0] || 'friend';

  const trading = isTradingTopic(promptLower);
  const isPayment =
    Boolean(mainAmount) ||
    /\b(deposit|withdraw|payment|paid|pay|transfer|refund|invoice|receipt|wallet|balance|fee|price|order|shipping|package|track)\b/i.test(
      promptLower
    );
  const isPlanning = /\b(meet|dinner|lunch|coffee|trip|flight|hotel|party|weekend|birthday|tonight|tomorrow|schedule|plan)\b/i.test(
    promptLower
  );

  const buildPool = (): Array<{ sender: 'me' | 'other'; text: string }> => {
    if (referenceMessage.trim()) {
      const refClean = cleanHumanChatText(referenceMessage.trim());
      const refChunks = refClean
        .split(/\n{2,}/)
        .map((c) => c.trim())
        .filter(Boolean);
      const firstBlock = refChunks.length >= 2 ? refClean : refClean;

      const script: Array<{ sender: 'me' | 'other'; text: string }> = [
        ...(isContinuing
          ? [{ sender: 'me' as const, text: `Wait quick follow up on what we were just talking about, did you get that update yet?` }]
          : []),
        { sender: 'other', text: firstBlock },
        { sender: 'me', text: `Just finished reading through everything you sent. Give me two minutes to double check my side.` },
        { sender: 'other', text: `No rush at all! Let me know right away if anything looks off or needs adjusting.` },
        { sender: 'me', text: `Honestly everything lines up cleanly so far${mainAmount ? ` including ${mainAmount}` : ''}. One quick question though, when does it finalize?` },
        { sender: 'other', text: `Once you confirm on your screen, it updates automatically within a few minutes.` },
        { sender: 'me', text: `Got it, just submitted the confirmation right now.` },
        { sender: 'other', text: `Awesome, I see it pending on my end already! I will send you the confirmation copy as soon as it clears.` },
        { sender: 'me', text: `Perfect, really appreciate how quick and smooth you made this.` },
        { sender: 'other', text: `Anytime ${firstName ? '' : ''}seriously! Always happy to make sure everything is sorted properly.` },
        { sender: 'me', text: `Just got the notification alert on my phone too, looks completely verified.` },
        { sender: 'other', text: `Love to hear it! Keep that summary handy just in case you need it later.` },
        { sender: 'me', text: `Already saved it. Are we all set for ${mainTimeRef} as well?` },
        { sender: 'other', text: `Yep, 100% locked in. Ping me whenever you want to review the next steps.` },
        { sender: 'me', text: `Sounds good, I'll check back in later today!` },
        { sender: 'other', text: `Deal, catch up soon!` },
        { sender: 'me', text: `Talk shortly 🙌` },
        { sender: 'other', text: `Take care!` }
      ];
      return script;
    }

    if (trading) {
      return [
        { sender: 'other', text: `Hey, did you see the move setting up around ${topicPhrase || 'the London open'}?` },
        { sender: 'me', text: `Yeah I pulled up the 1H chart a few minutes ago, waiting to see if support actually holds.` },
        { sender: 'other', text: `Smart move. Here is what I am watching right now:\n\n• Wait for a solid candle close above the zone\n• Keep risk capped around 1% with stop loss below the swing low\n\nNo reason to force an entry early.` },
        { sender: 'me', text: `Totally agree. Last time I chased a green candle without waiting for the retest it wicked right back out.` },
        { sender: 'other', text: `Haha we have all been there. Let price come to your level instead of guessing.` },
        { sender: 'me', text: `Looks like volume is picking up on the 15m now, still watching that retest carefully.` },
        { sender: 'other', text: `Nice catch! Notice how clean the higher timeframe bias looks compared to yesterday.` },
        { sender: 'me', text: `Yeah way cleaner structure today. Are you targeting the previous daily high or scaling out halfway?` },
        { sender: 'other', text: `I usually take half off at 1:2 R:R and move my stop to breakeven so the rest runs stress free.` },
        { sender: 'me', text: `That makes a lot of sense, way easier on the nerves too.` },
        { sender: 'other', text: `100%. Protecting capital keeps you in the game for the really clean days.` },
        { sender: 'me', text: `Just logged my levels in my journal too so I don't move my stops mid-trade.` },
        { sender: 'other', text: `Respect! Journaling every setup changed my consistency way faster than changing indicators.` },
        { sender: 'me', text: `Facts. Alright, candle closes in 3 minutes, let's see how it reacts.` },
        { sender: 'other', text: `Keep me posted once it confirms!` },
        { sender: 'me', text: `Will do, setting an alert at the zone now.` },
        { sender: 'other', text: `Sounds solid, stay patient.` },
        { sender: 'me', text: `Always 👍` }
      ];
    }

    if (isPayment) {
      const amt = mainAmount || 'the balance';
      return [
        { sender: 'other', text: `Hey! Quick update on ${snippet}, wanted to check in before the cutoff.` },
        { sender: 'me', text: `Oh hey, good timing! I was literally looking at ${amt} on my side right now.` },
        { sender: 'other', text: `Here is everything lined up on our checklist:\n\n• Confirm the exact amount (${amt})\n• Double check the reference matches before submitting\n\nLet me know once you've verified both.` },
        { sender: 'me', text: `Just checked both lines and everything matches word for word.` },
        { sender: 'other', text: `Perfect! Go ahead whenever you're ready and send over a quick confirmation once it goes through.` },
        { sender: 'me', text: `Submitted just now! Status says processing on my screen.` },
        { sender: 'other', text: `Nice, that usually clears in under a couple minutes. Keeping an eye on it right now.` },
        { sender: 'me', text: `Wait it just flipped to completed! Did it land on your side yet?` },
        { sender: 'other', text: `Yep just popped up! Total came through cleanly with zero holds.` },
        { sender: 'me', text: `Awesome, what a relief to have that wrapped up early.` },
        { sender: 'other', text: `Right? Way nicer than scrambling at the last minute.` },
        { sender: 'me', text: `Do you need anything else from me for the final receipt or are we completely done?` },
        { sender: 'other', text: `You're completely set! I already saved the confirmation under your name.` },
        { sender: 'me', text: `Appreciate how fast you handled that, seriously thank you!` },
        { sender: 'other', text: `Anytime! Ping me if any other questions come up later.` },
        { sender: 'me', text: `Will do, have a great rest of your day!` },
        { sender: 'other', text: `You too!` },
        { sender: 'me', text: `Talk soon 🙌` }
      ];
    }

    if (isPlanning) {
      return [
        { sender: 'other', text: `Yo are we still on for ${snippet}?` },
        { sender: 'me', text: `Yes!! I've been looking forward to this all week, what time works best for you?` },
        { sender: 'other', text: `I was thinking around ${mainTimeRef} so nobody feels rushed. Here's the rough plan:\n\n• Meet up first and grab a quick bite\n• Head straight over before it gets crowded\n\nWork for your schedule?` },
        { sender: 'me', text: `${mainTimeRef} works great for me! Should I bring anything or pick anything up on the way?` },
        { sender: 'other', text: `Just yourself honestly, maybe a light jacket because it cools down later.` },
        { sender: 'me', text: `Good call, I always forget that and freeze half the night haha.` },
        { sender: 'other', text: `Same 😂 Also parking is way easier on the side street two blocks down.` },
        { sender: 'me', text: `Bet, thanks for the heads up. Is everyone else coming too or just a small crew?` },
        { sender: 'other', text: `Should be a solid small group! Everyone confirmed earlier this morning.` },
        { sender: 'me', text: `Love that, honestly small hangs are way better anyway.` },
        { sender: 'other', text: `100% agree. Actually get to talk instead of yelling over music.` },
        { sender: 'me', text: `Exactly! I'll text you when I'm heading out so we link up at the same time.` },
        { sender: 'other', text: `Perfect, I'm only like 15 minutes away.` },
        { sender: 'me', text: `Oh nice, super convenient for once!` },
        { sender: 'other', text: `Right? See you soon then!` },
        { sender: 'me', text: `See you then 🙌` },
        { sender: 'other', text: `Don't be late haha` },
        { sender: 'me', text: `I promise I'm leaving early today 😅` }
      ];
    }

    return [
      { sender: 'other', text: `Hey! Just checking in about ${snippet}. Got a free minute?` },
      { sender: 'me', text: `Hey! Yeah I'm free right now, what's going on with ${topicPhrase || 'it'}?` },
      { sender: 'other', text: `Wanted to share a quick update so we're on the same page:\n\n• Reviewed everything we talked about earlier\n• Put together the next few steps for today\n\nTell me what you think once you look it over.` },
      { sender: 'me', text: `Wait that actually looks way better than I expected! Glad you took care of it.` },
      { sender: 'other', text: `Right? Once all the pieces came together it made way more sense.` },
      { sender: 'me', text: `Seriously huge weight off my shoulders. Did anything unexpected come up?` },
      { sender: 'other', text: `Nothing major at all, just had to double check one small detail earlier this afternoon.` },
      { sender: 'me', text: `Nice, always better checking early than fixing it later.` },
      { sender: 'other', text: `Facts. Plus now we actually have breathing room for ${mainTimeRef}.` },
      { sender: 'me', text: `True that! Should we finalize the rest tonight or wait till tomorrow morning?` },
      { sender: 'other', text: `Let's lock in the main part tonight so tomorrow stays chill.` },
      { sender: 'me', text: `Smart plan, I'm completely down with that.` },
      { sender: 'other', text: `Cool, I'll send over the final note right after I wrap up this call.` },
      { sender: 'me', text: `Take your time, I'll have my phone right next to me.` },
      { sender: 'other', text: `Appreciate it! Should only be like ten minutes.` },
      { sender: 'me', text: `Sounds good, talk in a bit!` },
      { sender: 'other', text: `Catch you shortly 👍` },
      { sender: 'me', text: `Bet 🙌` }
    ];
  };

  const rawPool = buildPool();
  const seenLocal = new Set<string>(
    existingMessages
      .slice(-25)
      .map((m) => cleanHumanChatText(m.text || '').toLowerCase())
      .filter((t) => t.length > 6)
  );
  const filteredPool = rawPool.filter((item) => {
    const k = cleanHumanChatText(item.text).toLowerCase();
    if (seenLocal.has(k)) return false;
    seenLocal.add(k);
    return true;
  });

  // Never revert to already-seen rawPool entries when continuing a chat;
  // instead generate fresh follow-up turns if more turns are requested.
  const continuationBank: Array<{ sender: 'me' | 'other'; text: string }> = [
    { sender: 'me', text: `Just checked one more thing about ${topicPhrase || 'this'} — looks all clear on my end.` },
    { sender: 'other', text: `Awesome, thanks for double-checking that right away!` },
    { sender: 'me', text: `Wait did anything else change for ${mainTimeRef} or are we locked in?` },
    { sender: 'other', text: `Nope, everything is still set right on schedule.` },
    { sender: 'me', text: `Perfect, I'll save a quick note so I don't forget later.` },
    { sender: 'other', text: `Smart move! Ping me anytime if something pops up.` },
    { sender: 'me', text: `Will do, appreciate the quick update!` },
    { sender: 'other', text: `Anytime at all 🙌` }
  ];
  const combinedPool = [...filteredPool];
  for (const extra of continuationBank) {
    if (combinedPool.length >= total) break;
    const k = cleanHumanChatText(extra.text).toLowerCase();
    if (!seenLocal.has(k)) {
      seenLocal.add(k);
      combinedPool.push(extra);
    }
  }
  const finalSlice = combinedPool.slice(0, total);
  const jitterOffset = Math.floor(Math.random() * 75);
  let cursorMinutes = clientMinutes - total * 4 - jitterOffset;

  const turns: GeneratedHistoryTurn[] = [];
  if (!isContinuing) {
    turns.push({
      sender: 'other',
      text: '',
      time: '',
      dateDivider: 'Today'
    });
  }

  for (let i = 0; i < finalSlice.length; i++) {
    const item = finalSlice[i];
    if (i > 0) {
      cursorMinutes += 1 + Math.floor(Math.random() * 5);
    }
    const time = formatMinutes12h(cursorMinutes);
    const attachFromRef = includeReferenceImages && images[i] ? images[i] : undefined;
    const attachFromWeb = !attachFromRef && selectedWebImages[i] ? selectedWebImages[i] : undefined;
    const prevMember = i > 0 ? memberPool[(i - 1) % memberPool.length] : '';
    const nextMember = memberPool[i % memberPool.length];
    const pickedMember =
      memberPool.length > 1 && nextMember === prevMember
        ? memberPool[(i + 1) % memberPool.length]
        : nextMember;

    turns.push({
      sender: item.sender,
      senderName: item.sender === 'other' && isGroup ? pickedMember : undefined,
      text: cleanHumanChatText(item.text),
      time,
      attachmentUrl: attachFromRef || attachFromWeb
    });
  }

  return {
    turns: deduplicateGeneratedTurns(turns, existingMessages),
    suggestedName: fallbackName,
    suggestedTopic: cleanPrompt.slice(0, 80)
  };
}

