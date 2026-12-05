export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function hourLabel(h: number): string {
  const suffix = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${suffix}`;
}

export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return new Intl.NumberFormat("en-US").format(n);
}

export const LOADING_LINES = [
  "Counting your midnight posts...",
  "Measuring your reply-guy energy...",
  "Untangling your threads...",
  "Calibrating the hot-take thermometer...",
  "Asking your drafts for comment...",
  "Finding the day you went viral...",
  "Weighing your hashtags...",
  "Checking how many times you said 'ship it'...",
];

export const CAPTIONS = {
  intro: "Ready to replay your year on the timeline?",
  numbers: "You were busy. The timeline noticed.",
  month: (m: string) => `${m} was your main character month.`,
  monthEmpty: "A quiet calendar this year. Peaceful.",
  rhythmNight: (h: string) => `Most posts landed around ${h}. Sleep is optional, apparently.`,
  rhythm: (h: string) => `Your posts peaked around ${h}.`,
  rhythmEmpty: "No posts, no clock. Living freely.",
  topPost: "This one hit different.",
  topPostEmpty: "No standalone posts this year. Mysterious.",
  words: "Words you couldn't stop saying.",
  wordsEmpty: "Few words. Big energy.",
  outro: "That's a wrap. Same time next year?",
};
