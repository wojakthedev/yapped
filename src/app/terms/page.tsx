import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Terms", description: "The rules for using Yapped." };

export default function TermsPage() {
  const cfg = config();
  return (
    <LegalPage title="Terms of use" kicker="Be nice, have fun, share your yaps" updated="5 December 2026" theme="peach">
      <h2>The deal</h2>
      <p>Yapped makes a fun recap of your own year on X. It&apos;s free. To unlock it we ask you to follow @{cfg.ownerUsername} on X. By using the site you agree to these terms and to the <a href="/privacy">privacy page</a>.</p>

      <h2>Not affiliated with X</h2>
      <p>Yapped is an independent project. It is not affiliated with, endorsed by or sponsored by X Corp. &ldquo;X&rdquo; and the X logo are trademarks of X Corp, used here only to say which service you connect.</p>

      <h2>Your account, only</h2>
      <p>You can only make a wrap for the X account you sign in with. Don&apos;t try to get around that, scrape the site, overload it, or use it to collect data about other people.</p>

      <h2>The numbers are for fun</h2>
      <p>
        Stats are counted from what the X API returns for your posts from {cfg.year}, up to {cfg.maxPosts} posts. If you posted more than that, your wrap covers your most recent {cfg.maxPosts} and says so on the cards. Counts like views or likes can change after we read them, and some older or deleted posts may not be available. Personality results are jokes based on simple rules, not a judgement of you.
      </p>

      <h2>Sharing</h2>
      <p>The images you download are yours to share. They include your public profile details and the text of your top posts, so check them before you post them anywhere.</p>

      <h2>Availability</h2>
      <p>The site depends on the X API, which costs money per request. To keep it free we cap how many wraps can be made each day, so you may be asked to come back later. We can change or stop the service at any time.</p>

      <h2>No warranty</h2>
      <p>Yapped is provided as is, without warranties of any kind. To the extent the law allows, we aren&apos;t liable for any loss from using it.</p>

      <h2>Changes</h2>
      <p>If these terms change, the date at the top changes too. Using the site after that means you accept the new version.</p>
    </LegalPage>
  );
}
