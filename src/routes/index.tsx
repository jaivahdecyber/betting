import { createFileRoute } from "@tanstack/react-router";
import { Sportsbook } from "@/components/sportsbook/Sportsbook";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Omuh bet — Sportsbook" },
      { name: "description", content: "Bet on today's football fixtures with Omuh bet." },
      { property: "og:title", content: "Omuh bet — Sportsbook" },
      { property: "og:description", content: "Choose your match, set your stake, and place your bet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const session = useSession();
  return <Sportsbook signedIn={Boolean(session.user)} userId={session.user?.id} phone={session.profile?.phone} balance={session.profile?.balance ?? 0} onBalanceChange={() => void session.refresh()} />;
}
