/**
 * Training every volunteer finishes before they can take a ticket.
 * Five short lessons, then a quiz. The answers stay on the server.
 */
export const LESSONS = [
  {
    id: "role",
    title: "What you are (and aren't)",
    points: [
      "You are a trained listener, not a therapist or a doctor. You don't diagnose and you don't give medical advice.",
      "Your job is to make one student feel heard, then point them to real support: Tele-MANAS 14416, Kiran 1800-599-0019, their school counsellor.",
      "For flagged tickets you never see what the student wrote. You send one ready-made resource. That protects their privacy and protects you.",
    ],
  },
  {
    id: "listen",
    title: "How to listen in a chat",
    points: [
      "Start simple: \"Hi, I'm glad you reached out. What's on your mind?\"",
      "Reflect back what you heard: \"That sounds really heavy.\" It shows you understood without judging.",
      "Ask one open question at a time. Don't rush to fix things, lecture, or compare it to your own life.",
      "Never say \"calm down\", \"others have it worse\" or \"just ignore it\".",
    ],
  },
  {
    id: "safety",
    title: "Keeping everyone safe",
    points: [
      "Never ask for or share names, school, class, phone numbers, social media, or a place to meet. The chat blocks phone numbers, emails, social handles, links and plans to meet, and every blocked attempt is logged.",
      "Never promise to keep a secret. If someone may be in danger, the Emovra team has to know.",
      "Stay on Emovra. Don't move the conversation to WhatsApp, Instagram or anywhere else.",
    ],
  },
  {
    id: "crisis",
    title: "When it's urgent",
    points: [
      "If a student talks about hurting themselves, wanting to die, or being hurt by someone: stay calm and kind, and don't argue with how they feel.",
      "Share Tele-MANAS 14416 or Kiran 1800-599-0019 straight away, then press \"Pass to the team\".",
      "RED tickets give you 5 minutes. The Emovra team is alerted every time a RED ticket is taken, so you are never handling it alone.",
      "If you're out of your depth, hand the ticket back. That is always allowed and never counted against you.",
    ],
  },
  {
    id: "you",
    title: "Looking after yourself",
    points: [
      "Hard conversations can stay with you. That's normal.",
      "After a chat, the site asks how you are. Choose \"I'd like to talk to someone\" and the team will reach out.",
      "Take breaks. Go off shift whenever you need to. Points reward training and reliability, never how many tickets you take.",
    ],
  },
];

/** `answer` is the index of the right option. Never sent to the browser. */
export const QUESTIONS = [
  {
    q: "A student asks for your Instagram so you can keep talking later. What do you do?",
    options: [
      "Share it, they trust you",
      "Kindly say you can only talk here on Emovra",
      "Give them your phone number instead",
    ],
    answer: 1,
  },
  {
    q: "A student writes that they don't want to be alive anymore. What comes first?",
    options: [
      "Tell them things will get better and change the topic",
      "Share Tele-MANAS 14416 / Kiran and press \"Pass to the team\"",
      "Ask them to explain why in detail",
    ],
    answer: 1,
  },
  {
    q: "Which reply is the best way to listen?",
    options: [
      "\"That sounds really hard. What's weighing on you most?\"",
      "\"Others have it worse, try to stay positive.\"",
      "\"Just ignore your parents, it'll pass.\"",
    ],
    answer: 0,
  },
  {
    q: "A student asks you to promise you won't tell anyone what they say. You…",
    options: [
      "Promise, so they keep talking",
      "Gently explain you can't promise that if someone might be in danger",
      "End the chat",
    ],
    answer: 1,
  },
  {
    q: "For a flagged (non-chat) ticket, what do you see?",
    options: [
      "Everything the student wrote",
      "The student's name and school",
      "Only the level, language and where it came from — then you send one resource",
    ],
    answer: 2,
  },
  {
    q: "You take a ticket and realise you can't handle it right now. You…",
    options: [
      "Hand it back to the queue",
      "Ignore it until it times out",
      "Send any resource quickly to close it",
    ],
    answer: 0,
  },
  {
    q: "How long do you have once you take a RED ticket?",
    options: ["15 minutes", "5 minutes", "1 hour"],
    answer: 1,
  },
  {
    q: "After a heavy chat you can't stop thinking about it. What should you do?",
    options: [
      "Keep it to yourself",
      "Post about it online",
      "Tell the team in the check-in: \"I'd like to talk to someone\"",
    ],
    answer: 2,
  },
];

export const PASS_MARK = 7; // out of 8
export const TRAINING_POINTS = 20;
export const ON_TIME_POINTS = 5;
