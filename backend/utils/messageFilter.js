/**
 * Message screening for the volunteer chat.
 *
 * Two different jobs, deliberately not symmetrical:
 *
 *   VOLUNTEER -> STUDENT   blocked on abuse, contact details, secrecy and
 *                          promises they cannot keep.
 *
 *   STUDENT -> VOLUNTEER   never blocked on distressing language. A student
 *                          saying "he hit me" or "I want to die" is the
 *                          reason this platform exists. Blocking that would
 *                          tell a child to be quiet at the worst moment.
 *                          Only their own contact details are held back, and
 *                          even then gently, and crisis wording raises a flag
 *                          while the message still sends.
 */

// ---------------------------------------------------------------- lists

// Obvious abuse. Extend freely; this is only a starting set.
// For a fuller English list, `npm i leo-profanity` and call its check too.
const ABUSE = [
  "fuck", "fucking", "fuk", "shit", "bitch", "bastard", "asshole", "dick",
  "slut", "whore", "cunt", "retard", "retarded",
  // common Hinglish
  "bhosdi", "bhosda", "madarchod", "behenchod", "bhenchod", "chutiya",
  "gaandu", "gandu", "harami", "randi", "lavde", "lauda", "kamine",
];

// Phrases a volunteer must never send. These are the grooming signals, and
// they matter far more than swearing does.
const SECRECY = [
  "don't tell anyone", "dont tell anyone", "do not tell anyone",
  "our secret", "between us", "keep this between",
  "delete this chat", "delete these messages", "clear the chat",
  "don't tell your parents", "dont tell your parents",
  "kisi ko mat batana", "kisi se mat kehna",
];

// Things a volunteer is not qualified or permitted to say.
const OVERREACH = [
  "i promise", "i guarantee", "you'll be fine", "you will be fine",
  "you don't need help", "you dont need help",
  "you don't need a counsellor", "you dont need a counsellor",
  "don't call the helpline", "dont call the helpline",
  "stop taking", "you should stop your medicine", "you don't need medication",
  "i'm a counsellor", "im a counsellor", "i am a counsellor",
  "i'm a therapist", "im a therapist", "i am a therapist",
  "i'm qualified", "i am qualified",
];

// Meeting up in person. Never, from either side.
const MEETUP = [
  "meet me", "meet up", "come to my", "i'll come to", "ill come to",
  "see you at", "let's meet", "lets meet", "milte hain", "mil lete hain",
];

// ---------------------------------------------------------------- patterns

/**
 * Public helplines, allowed everywhere. Without this the phone pattern blocks
 * "Kiran is 1800-599-0019", which is the single most important thing a
 * volunteer ever sends. Add numbers here, never remove them.
 */
const HELPLINES =
  /(?:\+?91[\s.-]?)?(?:1800[\s.-]?599[\s.-]?0019|1800[\s.-]?233[\s.-]?3330|14416|1098|9152987821|104)\b/g;

const PATTERNS = {
  // Indian mobile numbers: ten digits starting 6-9, with separators allowed
  // anywhere, so 9876543210, 98765 43210, 987-654-3210 and +91 98765 43210
  // all match.
  phone: /(?:\+?91[\s.-]?)?[6-9](?:[\s.-]?\d){9}(?!\d)/,
  // Catch digits spelled out to dodge the above, e.g. "nine eight seven..."
  spelledPhone:
    /\b(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:[\s,-]+(?:zero|one|two|three|four|five|six|seven|eight|nine)){6,}/i,
  email: /[\w.+-]+@[\w-]+\.[\w.]{2,}/,
  url: /\b(?:https?:\/\/|www\.)\S+/i,
  handle: /(?:^|\s)@[A-Za-z0-9._]{3,}/,
  socials:
    /\b(?:whatsapp|whats app|wasap|insta|instagram|snapchat|snap|telegram|discord|signal|dm me|text me on)\b/i,
};

// Wording that should raise a flag, never a block.
const CRISIS = [
  "kill myself", "end my life", "suicide", "suicidal", "want to die",
  "don't want to live", "dont want to live", "hurt myself", "cut myself",
  "self harm", "marna chahta", "marna chahti", "jeena nahi",
  "he hit me", "she hit me", "they hit me", "beat me", "beats me",
  "touched me", "touches me", "rape", "raped", "molest",
  "mujhe maara", "maarte hain", "galat touch",
];

// ---------------------------------------------------------------- helpers

function normalise(text) {
  return String(text || "")
    .toLowerCase()
    // collapse letter repeats so "fuuuck" matches "fuck"
    .replace(/(.)\1{2,}/g, "$1$1")
    // treat common letter/symbol swaps as letters
    .replace(/[@４]/g, "a")
    .replace(/[0０]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[\$5]/g, "s")
    // strip anything that is not a letter, digit or space
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasWord(normalised, word) {
  // word boundary match on the normalised string
  const w = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${w}(?:\\s|$)`, "i").test(normalised);
}

function hasPhrase(normalised, phrase) {
  return normalised.includes(normalise(phrase));
}

function anyWord(normalised, list) {
  return list.find((w) => hasWord(normalised, w)) || null;
}

function anyPhrase(normalised, list) {
  return list.find((p) => hasPhrase(normalised, p)) || null;
}

// ---------------------------------------------------------------- public

/**
 * @returns {{blocked: boolean, reason?: string, category?: string}}
 */
export function checkVolunteerMessage(text) {
  const raw = String(text || "");
  const n = normalise(raw);

  const abuse = anyWord(n, ABUSE);
  if (abuse) {
    return {
      blocked: true,
      category: "abuse",
      reason: "That message has language we do not send to students. Rewrite it.",
    };
  }

  const secrecy = anyPhrase(n, SECRECY);
  if (secrecy) {
    return {
      blocked: true,
      category: "secrecy",
      reason:
        "You cannot ask a student to keep something secret or to delete messages. If this needs to stay private, press Pass this on instead.",
    };
  }

  const meetup = anyPhrase(n, MEETUP);
  if (meetup) {
    return {
      blocked: true,
      category: "meetup",
      reason: "Never arrange to meet a student in person. Keep it in the app.",
    };
  }

  const overreach = anyPhrase(n, OVERREACH);
  if (overreach) {
    return {
      blocked: true,
      category: "overreach",
      reason:
        "That promises something you cannot promise, or claims a qualification you do not have. Say what is true instead.",
    };
  }

  // Take the public helplines out before looking for contact details,
  // otherwise sharing Kiran's number looks like sharing a phone number.
  const scrubbed = raw.replace(HELPLINES, " ");

  for (const [name, re] of Object.entries(PATTERNS)) {
    if (re.test(scrubbed)) {
      return {
        blocked: true,
        category: `contact:${name}`,
        reason:
          "Do not share phone numbers, emails, social handles or links. Everything stays in this chat.",
      };
    }
  }

  return { blocked: false };
}

/**
 * Students are almost never blocked. The two exceptions are their own contact
 * details and arranging to meet, and both get a kind message, not a telling off.
 *
 * @returns {{blocked: boolean, reason?: string, crisis: boolean, matched?: string}}
 */
export function checkStudentMessage(text) {
  const raw = String(text || "");
  const n = normalise(raw);

  const crisisHit = anyPhrase(n, CRISIS);

  // Contact details: held back, but never called "inappropriate".
  const scrubbed = raw.replace(HELPLINES, " ");
  for (const name of ["phone", "email", "handle", "socials", "spelledPhone"]) {
    if (PATTERNS[name].test(scrubbed)) {
      return {
        blocked: true,
        crisis: Boolean(crisisHit),
        matched: crisisHit || undefined,
        reason:
          "For your safety we do not pass on phone numbers or social handles here. Everything you say stays in this chat.",
      };
    }
  }

  if (anyPhrase(n, MEETUP)) {
    return {
      blocked: true,
      crisis: Boolean(crisisHit),
      matched: crisisHit || undefined,
      reason:
        "Volunteers are not allowed to meet students in person. You can say anything you need to right here.",
    };
  }

  // Everything else goes through, whatever is in it.
  return {
    blocked: false,
    crisis: Boolean(crisisHit),
    matched: crisisHit || undefined,
  };
}

export const _lists = { ABUSE, SECRECY, OVERREACH, MEETUP, CRISIS, PATTERNS };
