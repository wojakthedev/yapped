// The person whose follow unlocks the site. Avatar is served from /public.
export const OWNER = {
  name: process.env.NEXT_PUBLIC_OWNER_NAME ?? "Wojak",
  username: (process.env.NEXT_PUBLIC_OWNER_X_USERNAME ?? "WojakTheDev").replace(/^@/, ""),
  bio: process.env.NEXT_PUBLIC_OWNER_BIO ?? "Content Creator | AI & Tech | VibeCoder",
  avatar: "/owner-avatar.jpg",
  verified: true,
};

export const followIntent = (username: string) => `https://x.com/intent/follow?screen_name=${encodeURIComponent(username)}`;
