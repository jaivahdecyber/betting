import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronRight, CircleHelp, Flame, Search, ShieldCheck, Star, Trophy, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DepositDialog } from "@/components/aviator/DepositDialog";
import { formatTsh } from "@/lib/aviator";

type Match = {
  id: string;
  league: string;
  home_team: string;
  away_team: string;
  starts_at: string;
  status: string;
  home_odds: number;
  draw_odds: number;
  away_odds: number;
  featured: boolean;
};

type Selection = { matchId: string; matchLabel: string; market: string; odds: number };

const FALLBACK_MATCHES: Match[] = [
  { id: "fallback-1", league: "Premier League", home_team: "Arsenal", away_team: "Chelsea", starts_at: new Date(Date.now() + 2 * 3600000).toISOString(), status: "scheduled", home_odds: 1.82, draw_odds: 3.7, away_odds: 4.3, featured: true },
  { id: "fallback-2", league: "UEFA Champions League", home_team: "Barcelona", away_team: "Bayern Munich", starts_at: new Date(Date.now() + 5 * 3600000).toISOString(), status: "scheduled", home_odds: 2.15, draw_odds: 3.6, away_odds: 3.05, featured: true },
  { id: "fallback-3", league: "NBC Premier League", home_team: "Azam FC", away_team: "Simba SC", starts_at: new Date(Date.now() + 24 * 3600000).toISOString(), status: "scheduled", home_odds: 2.45, draw_odds: 2.85, away_odds: 2.6, featured: true },
  { id: "fallback-4", league: "LaLiga", home_team: "Real Madrid", away_team: "Atletico Madrid", starts_at: new Date(Date.now() + 28 * 3600000).toISOString(), status: "scheduled", home_odds: 1.95, draw_odds: 3.55, away_odds: 3.9, featured: false },
  { id: "fallback-5", league: "Serie A", home_team: "Inter Milan", away_team: "AC Milan", starts_at: new Date(Date.now() + 51 * 3600000).toISOString(), status: "scheduled", home_odds: 1.78, draw_odds: 3.8, away_odds: 4.2, featured: false },
];

export function Sportsbook({ signedIn, userId, phone, balance, onBalanceChange }: { signedIn: boolean; userId?: string; phone?: string; balance: number; onBalanceChange: () => void }) {
  const [matches, setMatches] = useState<Match[]>(FALLBACK_MATCHES);
  const [league, setLeague] = useState("All matches");
  const [search, setSearch] = useState("");
  const [selections, setSelections] = useState<Selection[]>([]);
  const [stake, setStake] = useState("500");

  useEffect(() => {
    let active = true;
    void supabase.from("sports_matches").select("id, league, home_team, away_team, starts_at, status, home_odds, draw_odds, away_odds, featured").eq("published", true).order("starts_at").then(({ data }) => {
      if (active && data?.length) setMatches(data.map((m) => ({ ...m, home_odds: Number(m.home_odds), draw_odds: Number(m.draw_odds), away_odds: Number(m.away_odds) })));
    });
    return () => { active = false; };
  }, []);

  const leagues = useMemo(() => ["All matches", ...Array.from(new Set(matches.map((match) => match.league)))], [matches]);
  const filtered = matches.filter((match) => {
    const text = `${match.home_team} ${match.away_team} ${match.league}`.toLowerCase();
    return (league === "All matches" || match.league === league) && text.includes(search.toLowerCase());
  });
  const totalOdds = selections.reduce((total, selection) => total * selection.odds, 1);
  const potentialWin = Number(stake || 0) * totalOdds;

  const toggleSelection = (match: Match, market: string, odds: number) => {
    setSelections((current) => {
      const remaining = current.filter((selection) => selection.matchId !== match.id);
      const existing = current.find((selection) => selection.matchId === match.id && selection.market === market);
      return existing ? remaining : [...remaining, { matchId: match.id, matchLabel: `${match.home_team} v ${match.away_team}`, market, odds }];
    });
  };

  const placeBet = () => {
    if (!signedIn) return toast.error("Sign in to place a bet");
    if (!selections.length || Number(stake) < 100) return toast.error("Choose an outcome and stake at least TSh 100");
    if (Number(stake) > balance) return toast.error("Your stake is higher than your available balance");
    toast.success("Bet slip submitted — settlement is coming in the next sportsbook release");
  };

  return (
    <main className="min-h-screen bg-[#eef2f5] text-[#1c2a37]">
      <div className="bg-[#82bd19] text-white shadow-sm">
        <div className="mx-auto flex max-w-[1480px] items-center gap-4 px-4 py-2.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2"><img src="/favicon.png" alt="Omuh bet" className="size-11 rounded-lg" /><span className="font-display text-2xl font-extrabold tracking-tight">Omuh<span className="text-[#193b85]"> bet</span></span></Link>
          <nav className="hidden items-center gap-1 text-sm font-bold lg:flex"><Link to="/" className="rounded-lg bg-[#5d8f0a] px-4 py-2.5">SPORTSBOOK</Link><span className="px-3 py-2.5 opacity-90">AVIATOR</span><span className="px-3 py-2.5 opacity-90">CASINO</span><span className="px-3 py-2.5 opacity-90">LIVE</span></nav>
          <div className="ml-auto flex items-center gap-2"><span className="hidden items-center gap-1.5 text-xs font-semibold md:flex"><ShieldCheck className="size-4" /> Secure play</span>{signedIn && userId ? <DepositDialog userId={userId} defaultPhone={phone} balance={balance} onBalanceChange={onBalanceChange} /> : <Link to="/auth" className="rounded-lg bg-[#193b85] px-4 py-2 text-xs font-extrabold uppercase">Sign in</Link>}</div>
        </div>
      </div>
      <div className="bg-[#193b85] text-white"><div className="mx-auto flex max-w-[1480px] items-center gap-5 overflow-x-auto px-4 py-2 text-xs font-bold sm:px-6"><span className="flex shrink-0 items-center gap-1.5 text-[#ffdb00]"><Flame className="size-4" /> Popular</span><span className="shrink-0">Football</span><span className="shrink-0">Today</span><span className="shrink-0">Tomorrow</span><span className="shrink-0">Live betting</span><span className="ml-auto hidden shrink-0 items-center gap-1 md:flex"><CircleHelp className="size-4" /> How to bet</span></div></div>
      <div className="mx-auto grid max-w-[1480px] gap-4 px-3 py-4 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
        <aside className="hidden rounded-xl bg-[#253442] p-3 text-white lg:block"><p className="mb-3 flex items-center gap-2 border-b border-white/10 pb-3 text-sm font-extrabold"><Trophy className="size-4 text-[#ffdb00]" /> Competitions</p>{leagues.slice(1).map((item) => <button key={item} onClick={() => setLeague(item)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-xs font-semibold ${league === item ? "bg-[#82bd19]" : "hover:bg-white/10"}`}><span>{item}</span><ChevronRight className="size-3.5" /></button>)}<button onClick={() => setLeague("All matches")} className="mt-2 w-full rounded-lg border border-white/15 px-3 py-2 text-left text-xs font-semibold">All matches</button><div className="mt-8 rounded-lg bg-[#314454] p-3 text-xs text-white/70"><p className="font-bold text-white">Play responsibly</p><p className="mt-1">18+ only. Set limits and take breaks.</p></div></aside>
        <section className="min-w-0"><div className="mb-4 overflow-hidden rounded-xl bg-gradient-to-r from-[#193b85] to-[#4e7b1c] p-5 text-white sm:p-7"><div className="max-w-xl"><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#ffdb00]">Sportsbook</p><h1 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">Your game.<br /><span className="text-[#ffdb00]">Your odds.</span></h1><p className="mt-3 max-w-md text-sm text-white/80">Bet on today&apos;s biggest football fixtures with clear odds and fast mobile-money deposits.</p></div></div><div className="mb-3 flex flex-wrap items-center gap-2"><div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><Search className="size-4 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teams or leagues" className="w-full bg-transparent outline-none" /></div>{leagues.map((item) => <button key={item} onClick={() => setLeague(item)} className={`rounded-lg px-3 py-2 text-xs font-bold ${league === item ? "bg-[#193b85] text-white" : "bg-white text-slate-600"}`}>{item}</button>)}</div><div className="space-y-3">{filtered.map((match) => <MatchCard key={match.id} match={match} selected={selections.find((selection) => selection.matchId === match.id)} onSelect={toggleSelection} />)}{filtered.length === 0 && <div className="rounded-xl bg-white p-10 text-center text-sm text-slate-500">No matches found for this search.</div>}</div></section>
        <aside className="h-fit rounded-xl bg-white shadow-sm lg:sticky lg:top-4"><div className="flex items-center justify-between rounded-t-xl bg-[#253442] px-4 py-3 text-white"><span className="font-display text-lg font-bold uppercase">Betslip</span><span className="rounded-full bg-[#ffdb00] px-2 py-0.5 text-xs font-extrabold text-[#253442]">{selections.length}</span></div>{selections.length ? <div className="p-4"><div className="space-y-2">{selections.map((selection) => <div key={selection.matchId} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><div className="flex justify-between gap-2"><p className="text-xs font-bold">{selection.matchLabel}</p><button onClick={() => setSelections((current) => current.filter((item) => item.matchId !== selection.matchId))}><X className="size-4 text-slate-400" /></button></div><p className="mt-1 text-xs text-slate-500">{selection.market} <span className="font-bold text-[#193b85]">{selection.odds.toFixed(2)}</span></p></div>)}</div><label className="mt-4 block text-xs font-bold text-slate-600">Stake (TSh)<input value={stake} onChange={(e) => setStake(e.target.value.replace(/\D/g, ""))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#82bd19]" /></label><div className="mt-4 flex justify-between text-xs text-slate-500"><span>Total odds</span><strong className="text-slate-900">{totalOdds.toFixed(2)}</strong></div><div className="mt-1 flex justify-between text-sm font-extrabold"><span>Potential win</span><span className="text-[#568b10]">{formatTsh(potentialWin)}</span></div><button onClick={placeBet} className="mt-4 w-full rounded-lg bg-[#82bd19] py-3 text-sm font-extrabold uppercase text-white hover:brightness-105">Place bet</button></div> : <div className="p-7 text-center text-sm text-slate-500"><CalendarDays className="mx-auto size-8 text-slate-300" /><p className="mt-2 font-semibold text-slate-700">Your betslip is empty</p><p className="mt-1">Select an odd to add it here.</p></div>}</aside>
      </div>
    </main>
  );
}

function MatchCard({ match, selected, onSelect }: { match: Match; selected?: Selection; onSelect: (match: Match, market: string, odds: number) => void }) {
  const time = new Date(match.starts_at);
  return <article className="overflow-hidden rounded-xl bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5"><div className="flex items-center gap-2 text-xs font-bold text-slate-500"><Trophy className="size-3.5 text-[#82bd19]" /> {match.league} {match.featured && <Star className="size-3.5 fill-[#ffbd00] text-[#ffbd00]" />}</div><span className="text-xs font-semibold text-slate-400">{time.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })} · {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div><div className="px-4 py-3"><div className="mb-3 flex items-center justify-between"><div><p className="text-sm font-extrabold text-slate-800">{match.home_team}</p><p className="mt-1 text-sm font-extrabold text-slate-800">{match.away_team}</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500">1X2</span></div><div className="grid grid-cols-3 gap-2"><OddButton label="1" value={match.home_odds} active={selected?.market === "Home"} onClick={() => onSelect(match, "Home", match.home_odds)} /><OddButton label="X" value={match.draw_odds} active={selected?.market === "Draw"} onClick={() => onSelect(match, "Draw", match.draw_odds)} /><OddButton label="2" value={match.away_odds} active={selected?.market === "Away"} onClick={() => onSelect(match, "Away", match.away_odds)} /></div></div></article>;
}

function OddButton({ label, value, active, onClick }: { label: string; value: number; active: boolean; onClick: () => void }) {
  return <button onClick={onClick} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition ${active ? "border-[#82bd19] bg-[#edf7dc] text-[#4d7d0c]" : "border-slate-200 bg-[#f6f8fa] text-slate-700 hover:border-[#82bd19]"}`}><span className="text-xs font-bold text-slate-400">{label}</span><strong>{value.toFixed(2)}</strong></button>;
}
