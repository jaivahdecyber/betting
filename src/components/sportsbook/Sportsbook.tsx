import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronDown, CircleHelp, Gift, Home, Menu, Search, ShieldCheck, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DepositDialog } from "@/components/aviator/DepositDialog";
import { formatTsh } from "@/lib/aviator";
import { useAviatorGame } from "@/hooks/use-aviator-game";
import { BetConsole } from "@/components/aviator/BetConsole";
import { BetsPanel } from "@/components/aviator/BetsPanel";
import { FlightBoard } from "@/components/aviator/FlightBoard";
import { HistoryStrip } from "@/components/aviator/HistoryStrip";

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
  { id: "fallback-1", league: "Premier League", home_team: "NOTTINGHAM", away_team: "CHELSEA", starts_at: new Date(Date.now() + 2 * 3600000).toISOString(), status: "scheduled", home_odds: 2.46, draw_odds: 3.5, away_odds: 3, featured: true },
  { id: "fallback-2", league: "Bundesliga", home_team: "BREMEN", away_team: "BORUSSIA (MG)", starts_at: new Date(Date.now() + 5 * 3600000).toISOString(), status: "scheduled", home_odds: 1.68, draw_odds: 4.5, away_odds: 4.7, featured: true },
  { id: "fallback-3", league: "International Clubs · CAF Confederations Cup", home_team: "AZAM", away_team: "AL-AHLI TRIPOLI", starts_at: new Date(Date.now() + 24 * 3600000).toISOString(), status: "scheduled", home_odds: 2.6, draw_odds: 2.8, away_odds: 2.85, featured: false },
  { id: "fallback-4", league: "LaLiga", home_team: "REAL MADRID", away_team: "ATLETICO MADRID", starts_at: new Date(Date.now() + 28 * 3600000).toISOString(), status: "scheduled", home_odds: 1.95, draw_odds: 3.55, away_odds: 3.9, featured: false },
  { id: "fallback-5", league: "Serie A", home_team: "INTER MILAN", away_team: "AC MILAN", starts_at: new Date(Date.now() + 51 * 3600000).toISOString(), status: "scheduled", home_odds: 1.78, draw_odds: 3.8, away_odds: 4.2, featured: false },
];

const NAV_ITEMS = ["NYUMBANI", "AVIATOR", "CRASH GAMES", "ROULETTE", "KASINO", "LIVE", "ZAIDI"] as const;
type Section = "sportsbook" | "aviator" | "crash" | "roulette" | "casino" | "live" | "more";
const LEAGUES = ["Extraliga", "SHL", "Erste Liga", "Ligue Magnus", "National League", "Liga Nyinginezo", "Austria", "Belarus", "Canada", "Czechia", "Denmark", "Finland", "France", "Germany", "International", "Kazakhstan"];

export function Sportsbook({ signedIn, userId, phone, balance, onBalanceChange }: { signedIn: boolean; userId?: string; phone?: string; balance: number; onBalanceChange: () => void }) {
  const [matches, setMatches] = useState<Match[]>(FALLBACK_MATCHES);
  const [league, setLeague] = useState("All matches");
  const [search, setSearch] = useState("");
  const [selections, setSelections] = useState<Selection[]>([]);
  const [stake, setStake] = useState("500");
  const [activeSection, setActiveSection] = useState<Section>("sportsbook");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const aviator = useAviatorGame(signedIn ? balance : null);
  useEffect(() => {
    let active = true;
    void supabase.from("sports_matches").select("id, league, home_team, away_team, starts_at, status, home_odds, draw_odds, away_odds, featured").eq("published", true).order("starts_at").then(({ data }) => {
      if (active && data?.length) setMatches(data.map((m) => ({ ...m, home_odds: Number(m.home_odds), draw_odds: Number(m.draw_odds), away_odds: Number(m.away_odds) })));
    });
    return () => { active = false; };
  }, []);
  const filtered = useMemo(() => matches.filter((match) => {
    const text = `${match.home_team} ${match.away_team} ${match.league}`.toLowerCase();
    return (league === "All matches" || match.league === league) && text.includes(search.toLowerCase());
  }), [league, matches, search]);
  const totalOdds = selections.reduce((total, selection) => total * selection.odds, 1);
  const potentialWin = Number(stake || 0) * totalOdds;
  const toggleSelection = (match: Match, market: string, odds: number) => setSelections((current) => {
    const remaining = current.filter((selection) => selection.matchId !== match.id);
    const existing = current.find((selection) => selection.matchId === match.id && selection.market === market);
    return existing ? remaining : [...remaining, { matchId: match.id, matchLabel: `${match.home_team} V ${match.away_team}`, market, odds }];
  });
  const placeBet = () => {
    if (!signedIn) return toast.error("Ingia ili kuweka bet");
    if (!selections.length || Number(stake) < 100) return toast.error("Chagua odds na stake ya angalau TSh 100");
    if (Number(stake) > balance) return toast.error("Stake yako ni kubwa kuliko salio lako");
    toast.success("Bet slip iko tayari — settlement itawezeshwa kwenye toleo lijalo");
  };

  return <div className="betika-page min-h-screen bg-[#e9edef] text-[#1d2b38]">
    <header className="betika-header sticky top-0 z-40 bg-[#78bd20] text-white shadow-md">
      <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-3 py-2 sm:px-5">
        <Link to="/" className="flex shrink-0 items-center gap-2"><img src="/favicon.png" alt="Omuh bet" className="size-12 rounded-md" /><span className="font-display text-2xl font-extrabold tracking-tight">Omuh<span className="text-[#173b82]"> bet</span></span></Link>
        <nav className="hidden flex-1 items-center gap-0.5 xl:flex">{NAV_ITEMS.map((item) => { const section = sectionForNav(item); return <button key={item} onClick={() => setActiveSection(section)} className={`whitespace-nowrap px-3 py-3 text-sm font-semibold ${activeSection === section ? "bg-[#4d790e]" : "hover:bg-[#5c930f]"}`}>{item === "AVIATOR" || item === "CRASH GAMES" ? <>{item} <b className="bg-red-600 px-1 text-[10px]">MPYA!</b></> : item === "LIVE" ? <>{item} <b className="bg-red-600 px-1 text-[10px]">90</b></> : item}</button>; })}</nav>
        <div className="ml-auto flex shrink-0 items-center gap-2"><button onClick={() => setMobileNavOpen((open) => !open)} className="rounded-md bg-[#5c930f] p-2 xl:hidden" aria-label="Open menu"><Menu className="size-5" /></button><button className="hidden rounded-md bg-[#152d55] px-3 py-2 text-xs font-extrabold uppercase sm:block">INGIA</button><Link to="/auth" className="rounded-md bg-[#152d55] px-3 py-2 text-xs font-extrabold uppercase">JIŠAJILI</Link></div>
      </div>
      {mobileNavOpen && <div className="border-t border-white/20 bg-[#4f8a0b] px-3 py-2 xl:hidden"><div className="grid grid-cols-2 gap-1 sm:grid-cols-4">{NAV_ITEMS.map((item) => { const section = sectionForNav(item); return <button key={item} onClick={() => { setActiveSection(section); setMobileNavOpen(false); }} className={`rounded px-2 py-2 text-left text-xs font-bold ${activeSection === section ? "bg-[#355f08]" : "hover:bg-[#5c930f]"}`}>{item}</button>; })}</div></div>}
      <div className="border-t border-white/20 bg-[#4f8a0b]"><div className="mx-auto flex max-w-[1440px] items-center gap-5 overflow-hidden px-3 py-2 text-xs font-semibold sm:px-5"><span className="shrink-0">Pata Nakala <span className="text-lg">▧</span></span><span className="shrink-0">Bashiri za Bure</span><span className="shrink-0 text-[#ffeb00]">Promosheni <Gift className="inline size-5" /></span><div className="ml-auto flex min-w-[190px] items-center gap-2 bg-white px-2 py-1 text-slate-400"><Search className="size-4" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tafuta mechi, Game IDs na Ligi" className="w-full text-xs text-slate-700 outline-none" /></div></div></div>
    </header>
    <div className="mx-auto grid max-w-[1440px] grid-cols-[48px_220px_minmax(0,1fr)_285px] gap-1 p-1 max-[1100px]:grid-cols-[44px_185px_minmax(0,1fr)] max-[800px]:grid-cols-1">
      <aside className="betika-icons hidden bg-[#202c37] text-white max-[800px]:hidden min-[801px]:block"><div className="flex flex-col items-center gap-5 py-4 text-white/80"><Home className="size-5 text-[#ffdb00]" /><span className="text-xl">⚽</span><span className="text-xl">◉</span><span className="text-xl">♞</span><span className="text-xl text-[#ffdb00]">⚒</span><span className="text-xl">◈</span><span className="text-xl">◌</span><span className="text-xl">◎</span><span className="text-xl">◍</span></div></aside>
      <aside className="betika-leagues bg-[#25323e] text-white max-[800px]:hidden"><div className="flex items-center gap-2 border-b border-white/10 px-3 py-3 text-xs font-extrabold uppercase"><Menu className="size-4" /> Ligi Kubwa</div>{LEAGUES.map((item, index) => <button key={item} onClick={() => setLeague(index === 5 ? "All matches" : item)} className={`flex w-full items-center justify-between px-3 py-2 text-xs hover:bg-white/10 ${item === "Liga Nyinginezo" ? "font-bold text-[#ffdb00]" : "text-white/90"}`}><span>{item}</span><span className="text-white/60">{index < 6 ? [6, 7, 4, 6, 5, 6][index] : ""}</span></button>)}<div className="mt-4 border-t border-white/10 px-3 py-3 text-[11px] font-bold uppercase tracking-wider text-white/60">Michezo yote</div></aside>
      <main className="min-w-0 bg-[#f6f7f8] px-1 sm:px-2">{activeSection === "sportsbook" ? <><div className="betika-hero relative overflow-hidden border border-slate-300 bg-[#0e3157] px-6 py-7 text-white sm:px-10"><div className="absolute right-8 top-4 text-5xl opacity-20">✈</div><div className="relative max-w-xl"><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffdf00]">Omuh bet Aviator</p><h1 className="mt-2 font-display text-4xl font-extrabold uppercase leading-none sm:text-6xl">CHANGAMKIA<br /><span className="text-[#ffdf00]">FREE BET</span></h1><p className="mt-2 text-lg font-bold text-white/90">Kwenye chat · Bofya hapa</p><div className="mt-4 flex gap-2"><span className="rounded bg-[#173b82] px-4 py-2 text-xs font-bold">BOFYA HAPA</span><span className="rounded bg-[#78bd20] px-4 py-2 text-xs font-bold">JIUNGE SASA</span></div></div></div><div className="flex flex-wrap items-center justify-between gap-2 border-x border-b border-slate-300 bg-[#dfe5e8] px-3 py-2 text-xs"><div className="flex gap-6 font-semibold"><button className="text-[#6da81c]">Leo</button><button>Jijazo</button><button>Kesho</button></div><div className="hidden items-center gap-2 text-slate-500 sm:flex">Chagua soko <b className="text-[#6da81c]">3 Way/2 Way</b><ChevronDown className="size-3" /> Chaguzi upendezazo <b className="text-[#6da81c]">Zote</b></div></div><div className="p-3 sm:p-4"><div className="rounded bg-[#ebedef] px-4 py-2 text-center text-sm text-slate-500">Una code? Ingiza hapa</div><button className="mt-2 w-full bg-[#ffda00] py-2 text-sm font-extrabold text-[#202c37] shadow-sm">PAKIA BETSLIP</button><div className="mt-4 space-y-2">{filtered.map((match, index) => <MatchCard key={match.id} match={match} index={index} selected={selections.find((selection) => selection.matchId === match.id)} onSelect={toggleSelection} />)}{filtered.length === 0 && <div className="bg-white p-8 text-center text-sm text-slate-500">Hakuna mechi zilizopatikana.</div>}</div></div></> : <SectionPage section={activeSection} aviator={aviator} signedIn={signedIn} onNavigate={setActiveSection} />}</main>
      <aside className="betika-right min-w-0 bg-[#f6f7f8] max-[1100px]:hidden"><div className="bg-[#202c37] px-3 py-3 text-sm font-bold text-white">Betslip</div><div className="p-3"><div className="betika-ad betika-ad-yellow"><p className="text-3xl font-black uppercase leading-none text-[#203b91]">PAKUA<br /><span className="text-[#62a923]">BETIKA</span><br />APP</p><p className="mt-4 text-xs font-bold text-[#203b91]">Shinda Ulipe Bila miayeyusho!</p><div className="mt-4 rounded bg-black px-2 py-1 text-center text-[10px] font-bold text-white">GET IT ON Google Play</div></div><div className="betika-ad betika-ad-orange mt-2"><p className="text-3xl font-black uppercase leading-none text-white">WEKA<br />PESA</p><p className="mt-3 text-sm font-bold text-[#1d3c83]">Namba ya malipo</p><p className="mt-1 text-xl font-black text-white">545454</p></div></div><Betslip selections={selections} stake={stake} setStake={setStake} totalOdds={totalOdds} potentialWin={potentialWin} onRemove={(id) => setSelections((current) => current.filter((selection) => selection.matchId !== id))} onPlace={placeBet} /></aside>
    </div>
    <div className="fixed bottom-3 right-3 z-30 flex size-12 items-center justify-center rounded-full bg-white text-[#159447] shadow-xl"><CircleHelp className="size-6" /></div>
  </div>;
}

function sectionForNav(item: (typeof NAV_ITEMS)[number]): Section {
  if (item === "NYUMBANI") return "sportsbook";
  if (item === "AVIATOR") return "aviator";
  if (item === "CRASH GAMES") return "crash";
  if (item === "ROULETTE") return "roulette";
  if (item === "KASINO") return "casino";
  if (item === "LIVE") return "live";
  return "more";
}

type AviatorGame = ReturnType<typeof useAviatorGame>;

function SectionPage({ section, aviator, signedIn, onNavigate }: { section: Exclude<Section, "sportsbook">; aviator: AviatorGame; signedIn: boolean; onNavigate: (section: Section) => void }) {
  if (section === "aviator") return <div className="space-y-3 p-3"><div className="rounded-lg bg-[#0e3157] p-5 text-white"><p className="text-xs font-bold uppercase tracking-widest text-[#ffda00]">Live game</p><h1 className="mt-1 font-display text-4xl font-extrabold uppercase">Aviator</h1><p className="mt-1 text-sm text-white/75">Bet before takeoff and cash out before the plane flies away.</p></div>{signedIn ? <><HistoryStrip history={aviator.history} /><div className="grid gap-3 lg:grid-cols-[260px_1fr]"><BetsPanel phase={aviator.phase} simBets={aviator.simBets} myBets={aviator.myBets} topWins={aviator.topWins} /><div className="space-y-3"><FlightBoard phase={aviator.phase} elapsed={aviator.elapsed} multiplier={aviator.multiplier} round={aviator.round} /><div className="grid gap-3 md:grid-cols-2">{([0, 1] as const).map((index) => <BetConsole key={index} index={index} slot={aviator.slots[index]} phase={aviator.phase} multiplier={aviator.multiplier} onPlace={() => aviator.placeBet(index)} onCancel={() => aviator.cancelBet(index)} onCashOut={() => aviator.cashOut(index)} onChange={(value) => aviator.updateSlot(index, value)} />)}</div></div></div></> : <ActionCard title="Ingia kucheza Aviator" text="Fungua akaunti au ingia ili uanze kuweka bet kwenye mchezo wa moja kwa moja." action="INGIA / JISAJILI" onClick={() => onNavigate("sportsbook")} />}</div>;
  const content = section === "crash" ? { title: "Crash Games", subtitle: "Michezo ya haraka yenye matokeo ya papo hapo.", items: ["Aviator", "JetX", "Spaceman", "Crash Royale"] } : section === "roulette" ? { title: "Roulette", subtitle: "Chagua jedwali lako na cheza kwa ujasiri.", items: ["European Roulette", "Classic Roulette", "Live Roulette", "Auto Roulette"] } : section === "casino" ? { title: "Kasino", subtitle: "Michezo maarufu ya kasino kwenye sehemu moja.", items: ["Blackjack", "Baccarat", "Slots", "Keno Games"] } : section === "live" ? { title: "Live Betting", subtitle: "Fuata matukio yanayoendelea na odds zinazobadilika.", items: ["Live Football", "Live Basketball", "Live Tennis", "Live Casino"] } : { title: "Zaidi", subtitle: "Pata huduma zote za Omuh bet.", items: ["Promosheni", "Bashiri za Bure", "Matokeo", "Msaada"] };
  return <div className="p-3 sm:p-5"><div className="rounded-lg bg-gradient-to-r from-[#193b85] to-[#5f9514] p-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-[#ffda00]">Omuh bet</p><h1 className="mt-2 font-display text-5xl font-extrabold uppercase">{content.title}</h1><p className="mt-2 max-w-lg text-sm text-white/80">{content.subtitle}</p></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{content.items.map((item, index) => <button key={item} onClick={() => index === 0 && section === "crash" ? onNavigate("aviator") : undefined} className="group rounded-lg border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#78bd20]"><div className="flex items-center justify-between"><span className="font-display text-2xl font-bold text-[#193b85]">{item}</span><span className="rounded bg-[#ffda00] px-2 py-1 text-[10px] font-extrabold uppercase">MPYA!</span></div><p className="mt-2 text-xs text-slate-500">Bofya hapa kuona michezo na kuanza kucheza.</p><span className="mt-4 inline-block text-xs font-bold text-[#5c930f] group-hover:underline">ANGALIA SASA →</span></button>)}</div></div>;
}

function ActionCard({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) { return <div className="rounded-lg bg-white p-8 text-center shadow-sm"><h2 className="font-display text-3xl font-extrabold uppercase text-[#193b85]">{title}</h2><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{text}</p><button onClick={onClick} className="mt-5 rounded bg-[#ffda00] px-6 py-3 text-xs font-extrabold">{action}</button></div>; }

function MatchCard({ match, index, selected, onSelect }: { match: Match; index: number; selected?: Selection; onSelect: (match: Match, market: string, odds: number) => void }) {
  const time = new Date(match.starts_at);
  return <article className="border-b border-slate-200 bg-white px-3 py-3"><div className="flex items-center justify-between text-[11px] text-slate-500"><span><b className="text-slate-700">Game ID {24504 + index * 3324}</b> · {match.league}</span><span>{time.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" })}, {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div><p className="mt-2 text-sm font-medium text-[#203b50]">{match.home_team} V {match.away_team}</p><div className="mt-2 grid grid-cols-[1fr_1fr_1fr_85px] gap-1 max-[520px]:grid-cols-2"><OddButton label={match.home_team} value={match.home_odds} active={selected?.market === "Home"} onClick={() => onSelect(match, "Home", match.home_odds)} /><OddButton label="DRAW" value={match.draw_odds} active={selected?.market === "Draw"} onClick={() => onSelect(match, "Draw", match.draw_odds)} /><OddButton label={match.away_team} value={match.away_odds} active={selected?.market === "Away"} onClick={() => onSelect(match, "Away", match.away_odds)} /><button className="rounded border border-slate-300 bg-[#e1e7ea] px-2 py-2 text-xs font-extrabold text-slate-700">+85</button></div></article>;
}

function OddButton({ label, value, active, onClick }: { label: string; value: number; active: boolean; onClick: () => void }) { return <button onClick={onClick} className={`flex min-w-0 items-center justify-between gap-1 rounded border px-2 py-2 text-left text-xs transition ${active ? "border-[#77bd20] bg-[#e8f4d7] text-[#477b08]" : "border-slate-300 bg-[#e1e7ea] text-slate-800 hover:border-[#77bd20]"}`}><span className="truncate">{label}</span><b>{value.toFixed(2)}</b></button>; }

function Betslip({ selections, stake, setStake, totalOdds, potentialWin, onRemove, onPlace }: { selections: Selection[]; stake: string; setStake: (value: string) => void; totalOdds: number; potentialWin: number; onRemove: (id: string) => void; onPlace: () => void }) { return <div className="border-t border-slate-300 bg-white p-3"><div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-700"><span>Chaguo zako ({selections.length})</span><ShieldCheck className="size-4 text-[#77bd20]" /></div>{selections.length === 0 ? <div className="py-5 text-center text-xs text-slate-500"><CalendarDays className="mx-auto size-7 text-slate-300" /><p className="mt-2 font-semibold">Betslip yako iko wazi</p><p>Chagua odds kuanza.</p></div> : <><div className="space-y-1">{selections.map((selection) => <div key={selection.matchId} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2 text-xs"><span><b>{selection.market}</b> · {selection.matchLabel}<br /><strong className="text-[#4e8b0b]">{selection.odds.toFixed(2)}</strong></span><button onClick={() => onRemove(selection.matchId)}><X className="size-4 text-slate-400" /></button></div>)}</div><label className="mt-3 block text-xs font-bold">Stake (TSh)<input value={stake} onChange={(e) => setStake(e.target.value.replace(/\D/g, ""))} className="mt-1 w-full border border-slate-300 px-2 py-2 text-sm outline-none focus:border-[#77bd20]" /></label><div className="mt-2 flex justify-between text-xs"><span>Total odds</span><b>{totalOdds.toFixed(2)}</b></div><div className="mt-1 flex justify-between text-xs"><span>Potential win</span><b className="text-[#4e8b0b]">{formatTsh(potentialWin)}</b></div><button onClick={onPlace} className="mt-3 w-full bg-[#ffda00] py-2.5 text-xs font-extrabold text-[#202c37]">PLACE BET</button></>}</div>; }
