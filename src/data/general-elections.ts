/**
 * Real AP Assembly (175) & Lok Sabha (25) constituency results for 2014, 2019 and 2024,
 * built from the generated, build-verified dataset in general-elections.data.ts.
 *
 * What is NOT here on purpose: electorate size and per-seat turnout for Assembly seats (the
 * source tables don't carry them, so they show as "—" rather than being estimated), and
 * Telugu spellings of candidate names (no reliable source — shown in English).
 */
import type { DistrictInfo, ElectionRace, PartyCode } from "@/types/election";
import { AC_META, GE_RESULTS, PC_META, type GeRow } from "@/data/general-elections.data";

const RESULT_DATE: Record<number, string> = {
  2014: "2014-05-16T00:00:00+05:30",
  2019: "2019-05-23T00:00:00+05:30",
  2024: "2024-06-04T00:00:00+05:30",
};

const PREVIOUS_YEAR: Record<number, number | undefined> = { 2014: undefined, 2019: 2014, 2024: 2019 };

const KNOWN_PARTIES = new Set<PartyCode>(["TDP", "YSRCP", "JSP", "BJP", "INC", "CPM", "IND", "OTH"]);
const asParty = (p: string): PartyCode => (KNOWN_PARTIES.has(p as PartyCode) ? (p as PartyCode) : "OTH");

function slugify(str: string) {
  return str
    .replace(/\(.*?\)/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function generalElectionSlug(type: "assembly" | "loksabha", nameEn: string, year: number) {
  return `${slugify(nameEn)}-${type}-${year}`;
}

export function buildGeneralElectionRaces(districts: DistrictInfo[]): ElectionRace[] {
  const districtBySlug = new Map(districts.map((d) => [d.slug, d]));
  const races: ElectionRace[] = [];

  for (const type of ["assembly", "loksabha"] as const) {
    const meta = new Map((type === "assembly" ? AC_META : PC_META).map((m) => [m[0], m]));

    for (const year of [2014, 2019, 2024]) {
      const rows: GeRow[] = GE_RESULTS[`${type}:${year}`] ?? [];
      const prevYear = PREVIOUS_YEAR[year];
      const prevRows = new Map((prevYear ? GE_RESULTS[`${type}:${prevYear}`] ?? [] : []).map((r) => [r[0], r]));

      for (const r of rows) {
        const [no, winner, wParty, wVotes, wPct, runner, rParty, rVotes, rPct, poll] = r;
        const m = meta.get(no);
        if (!m) continue;
        const [, nameEn, nameTe, districtSlug] = m;
        const d = districtBySlug.get(districtSlug);
        const slug = generalElectionSlug(type, nameEn, year);
        const isAc = type === "assembly";
        const prev = prevRows.get(no);

        races.push({
          id: slug,
          slug,
          type,
          year,
          titleEn: `${nameEn} ${isAc ? "Assembly" : "Lok Sabha"} (${year})`,
          titleTe: `${nameTe} ${isAc ? "అసెంబ్లీ" : "లోక్‌సభ"} (${year})`,
          subtitleEn: isAc
            ? `Constituency #${no} · ${d?.nameEn ?? districtSlug} District · ${year} Assembly Election · ECI result`
            : `Lok Sabha Seat #${no} · ${year} General Election · ECI result`,
          subtitleTe: isAc
            ? `నియోజకవర్గం #${no} · ${d?.nameTe ?? districtSlug} జిల్లా · ${year} అసెంబ్లీ ఎన్నికలు · ఈసీఐ ఫలితం`
            : `లోక్‌సభ స్థానం #${no} · ${year} సార్వత్రిక ఎన్నికలు · ఈసీఐ ఫలితం`,
          districtSlug,
          districtEn: d?.nameEn ?? districtSlug,
          districtTe: d?.nameTe ?? districtSlug,
          // Electorate is not in the source tables; turnout is known for Lok Sabha seats only.
          totalVoters: 0,
          votesPolled: 0,
          turnout: typeof poll === "number" ? poll : 0,
          status: "declared",
          isSampleData: false,
          source: {
            kind: "official",
            label: `ECI ${year} results (via Wikipedia, CC BY-SA)`,
            url: `https://en.wikipedia.org/wiki/${year}_${isAc ? "Andhra_Pradesh_Legislative_Assembly_election" : "Indian_general_election_in_Andhra_Pradesh"}`,
          },
          updatedAt: RESULT_DATE[year],
          candidates: [
            {
              id: `${slug}-w`,
              nameEn: winner,
              nameTe: winner,
              party: asParty(wParty),
              votes: wVotes,
              voteShare: wPct ?? 0,
              isWinner: true,
            },
            {
              id: `${slug}-r`,
              nameEn: runner,
              nameTe: runner,
              party: asParty(rParty),
              votes: rVotes,
              voteShare: rPct ?? 0,
            },
          ],
          previous: prev && prevYear
            ? {
                year: prevYear,
                winnerNameEn: prev[1],
                winnerNameTe: prev[1],
                party: asParty(prev[2]),
                margin: prev[3] - prev[7],
                turnout: typeof prev[9] === "number" ? prev[9] : 0,
              }
            : undefined,
          highlightsEn: ["Official ECI result (constituency-wise figures via Wikipedia, verified against ECI party totals)."],
          highlightsTe: ["అధికారిక ఈసీఐ ఫలితం (వికీపీడియా ద్వారా నియోజకవర్గాల వారీ సంఖ్యలు, ఈసీఐ పార్టీ మొత్తాలతో సరిచూడబడింది)."],
        });
      }
    }
  }
  return races;
}
