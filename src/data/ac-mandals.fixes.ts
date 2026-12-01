/**
 * Corrections on top of ac-mandals.data.ts (which is generated from Wikipedia and matched by name).
 *
 * 1. AC_DISTRICT_2025 — constituencies whose district changed in the 2025 reorganisation, as used by the
 *    2026 local-body results data (28 districts). Our map still has 26 districts, so these are only used
 *    to resolve mandal-name clashes below until the 28-district update.
 * 2. AC_MANDALS_EXTRA — mandals the name matching missed (spelling, or mandals created after 2008), each
 *    checked against that constituency's English Wikipedia article (2 Dec 2026). Keys use the results-feed
 *    "district/mandal" form.
 */
export const AC_DISTRICT_2025: Record<number, string> = {
  48: "east-godavari", // Mandapeta
  53: "polavaram", // Rampachodavaram (ST)
  102: "markapuram", // Yerragondapalem (SC)
  105: "prakasam", // Addanki
  109: "prakasam", // Kandukur
  111: "markapuram", // Markapuram
  112: "markapuram", // Giddalur
  113: "markapuram", // Kanigiri
  120: "nellore", // Gudur (SC)
  122: "nellore", // Venkatagiri
  125: "ysr-kadapa", // Rajampet
  127: "tirupati", // Kodur (SC)
  138: "kurnool", // Panyam
  165: "annamayya", // Punganur
};

export const AC_MANDALS_EXTRA: Record<number, string[]> = {
  12: ["parvathipuram-manyam/seethanagaram"], // Parvathipuram (SC)
  16: ["vizianagaram/gajapathinagaram"], // Gajapathinagaram
  18: ["vizianagaram/vizianagaram"], // Vizianagaram
  27: ["anakapalli/devarapalle"], // Madugula ("Devarapalli")
  32: ["anakapalli/yelamanchili"], // Elamanchili (its own mandal; the generated table had West Godavari's)
  37: ["kakinada/u-kothapalli"], // Pithapuram ("Kothapalle")
  49: ["east-godavari/rajanagaram", "east-godavari/seethanagaram"], // Rajanagaram
  // Polavaram district has a single constituency (Rampachodavaram), so its newer mandals belong to it.
  53: ["polavaram/gurthedu", "polavaram/yetapaka"],
  57: ["west-godavari/elamanchili"], // Palakollu ("Yelamanchili" mandal of West Godavari)
  74: ["krishna/guduru"], // Pedana ("Gudur")
  75: ["krishna/machilipatnam-north", "krishna/machilipatnam-south"], // Machilipatnam
  83: ["ntr/nandigama"], // Nandigama (SC)
  86: ["guntur/tadikonda", "guntur/thullur"], // Tadikonda (SC)
  87: ["guntur/mangalagiri", "guntur/tadepalli"], // Mangalagiri
  90: ["bapatla/nagaram"], // Repalle
  99: ["palnadu/vinukonda"], // Vinukonda
  101: ["palnadu/veldurthy"], // Macherla ("Veldurthi")
  111: ["markapuram/markapur"], // Markapuram
  170: ["chittoor/nagari"], // Nagari
  171: ["chittoor/karvetinagar"], // Gangadhara Nellore (SC)
};

/** Wrong links in the generated table (same-named mandals swapped between districts). */
export const AC_MANDALS_REMOVE: Record<number, string[]> = {
  32: ["west-godavari/elamanchili"], // Elamanchili had West Godavari's Yelamanchili mandal
  57: ["anakapalli/yelamanchili"], // Palakollu had Anakapalli's Elamanchili mandal
};

/**
 * Single mandals that belong to a constituency of a neighbouring district (checked on each constituency's
 * Wikipedia article). The drop-downs list a constituency under another district only when it has 2+ mandals
 * there or the mandal is listed here — a lone cross-district match is otherwise usually a name clash.
 */
export const AC_CROSS_DISTRICT: Record<number, string[]> = {
  13: ["vizianagaram/mentada"], // Salur (ST)
  31: ["visakhapatnam/pendurthi"], // Pendurthi
  40: ["kakinada/pedapudi"], // Anaparthy
  42: ["kakinada/kajuluru"], // Ramachandrapuram
  43: ["kakinada/tallarevu"], // Mummidivaram ("Thallarevu")
  52: ["east-godavari/gokavaram"], // Jaggampeta
  63: ["west-godavari/ganapavaram"], // Unguturu
  66: ["eluru/dwarakatirumala"], // Gopalapuram (SC) ("Dwaraka Tirumala")
};
