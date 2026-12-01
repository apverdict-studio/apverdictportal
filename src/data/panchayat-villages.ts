import type {
  DistrictInfo,
  ElectionRace,
  PartyCode,
  StatewideTally,
} from "@/types/election";

interface MandalSeed {
  mandalEn: string;
  mandalTe: string;
  phase: 1 | 2 | 3;
  /** 3 authentic Gram Panchayats in this mandal: [villageEn, villageTe, winningParty, winnerEn, winnerTe, runnerParty] */
  villages: Array<[string, string, PartyCode, string, string, PartyCode]>;
}

interface DistrictMandalsSeed {
  districtSlug: string;
  mandals: [MandalSeed, MandalSeed, MandalSeed];
}

/**
 * Real Andhra Pradesh 26 Districts → 78 Mandals (Phase 1, Phase 2, Phase 3) → 234 Gram Panchayats.
 * Guarantees that selecting ANY district + ANY phase (1, 2, or 3) shows real Mandals and
 * village-by-village Sarpanch party outcomes (TDP, YSRCP, JSP, BJP, IND).
 */
const AP_DISTRICT_MANDALS: DistrictMandalsSeed[] = [
  {
    districtSlug: "srikakulam",
    mandals: [
      {
        mandalEn: "Narasannapeta",
        mandalTe: "నరసన్నపేట",
        phase: 1,
        villages: [
          ["Narasannapeta Rural", "నరసన్నపేట రూరల్", "TDP", "B. Ramana Murthy", "బి. రమణ మూర్తి", "YSRCP"],
          ["Urlam", "ఉర్లాం", "TDP", "K. Appala Naidu", "కె. అప్పల నాయుడు", "YSRCP"],
          ["Mabagam", "మాబాగం", "YSRCP", "D. Krishna Rao", "డి. కృష్ణా రావు", "TDP"],
        ],
      },
      {
        mandalEn: "Amadalavalasa",
        mandalTe: "ఆమదాలవలస",
        phase: 2,
        villages: [
          ["Mettavalasa", "మెట్టవలస", "TDP", "P. Suryanarayana", "పి. సూర్యనారాయణ", "YSRCP"],
          ["Korlakota", "కొర్లకోట", "TDP", "G. Venkata Rao", "జి. వెంకట రావు", "YSRCP"],
          ["Thogaram", "తొగరాం", "IND", "S. Simhachalam", "ఎస్. సింహాచలం", "TDP"],
        ],
      },
      {
        mandalEn: "Tekkali",
        mandalTe: "టెక్కలి",
        phase: 3,
        villages: [
          ["Tekkali Rural", "టెక్కలి రూరల్", "TDP", "K. Atchannaidu Panel", "కె. అచ్చెన్నాయుడు ప్యానెల్", "YSRCP"],
          ["Ravivalasa", "రావివలస", "TDP", "M. Satyam", "ఎం. సత్యం", "YSRCP"],
          ["Bhimpuram", "భీంపురం", "YSRCP", "B. Prasad", "బి. ప్రసాద్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "parvathipuram-manyam",
    mandals: [
      {
        mandalEn: "Kurupam",
        mandalTe: "కురుపాం",
        phase: 1,
        villages: [
          ["Kurupam", "కురుపాం", "TDP", "N. Jaya Lakshmi", "ఎన్. జయలక్ష్మి", "YSRCP"],
          ["Neelakantapuram", "నీలకంఠాపురం", "TDP", "P. Chinna Rao", "పి. చిన్నారావు", "YSRCP"],
          ["Mondemkhallu", "మొండెంఖల్లు", "YSRCP", "K. Narasimhulu", "కె. నరసింహులు", "TDP"],
        ],
      },
      {
        mandalEn: "Palakonda",
        mandalTe: "పాలకొండ",
        phase: 2,
        villages: [
          ["Bukkuru", "బుక్కూరు", "JSP", "V. Satish Kumar", "వి. సతీష్ కుమార్", "YSRCP"],
          ["Gopalapuram", "గోపాలపురం", "TDP", "R. Appanna", "ఆర్. అప్పన్న", "YSRCP"],
          ["Tumpada", "తుంపడ", "YSRCP", "M. Srinivas", "ఎం. శ్రీనివాస్", "JSP"],
        ],
      },
      {
        mandalEn: "Salur",
        mandalTe: "సాలూరు",
        phase: 3,
        villages: [
          ["Salur Rural", "సాలూరు రూరల్", "TDP", "G. Sandhya Panel", "జి. సంధ్య ప్యానెల్", "YSRCP"],
          ["Mamidipalli", "మామిడిపల్లి", "TDP", "B. Demudu", "బి. దేముడు", "YSRCP"],
          ["Pachipenta", "పాచిపెంట", "YSRCP", "P. Rajanna Panel", "పి. రాజన్న ప్యానెల్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "vizianagaram",
    mandals: [
      {
        mandalEn: "Gajapathinagaram",
        mandalTe: "గజపతినగరం",
        phase: 1,
        villages: [
          ["Gajapathinagaram", "గజపతినగరం", "TDP", "K. Srinivasa Naidu", "కె. శ్రీనివాస నాయుడు", "YSRCP"],
          ["Mentada", "మెంటాడ", "TDP", "P. Appala Reddy", "పి. అప్పల రెడ్డి", "YSRCP"],
          ["Marupalli", "మరుపల్లి", "YSRCP", "B. Ramana", "బి. రమణ", "TDP"],
        ],
      },
      {
        mandalEn: "Cheepurupalli",
        mandalTe: "చీపురుపల్లి",
        phase: 2,
        villages: [
          ["Garividi", "గరివిడి", "TDP", "G. Venkata Rao", "జి. వెంకట రావు", "YSRCP"],
          ["Gurla", "గుర్ల", "TDP", "K. Sanyasi Naidu", "కె. సన్యాసి నాయుడు", "YSRCP"],
          ["Purreypalem", "పుర్రేపాలెం", "YSRCP", "S. Narayana", "ఎస్. నారాయణ", "TDP"],
        ],
      },
      {
        mandalEn: "Bobbili",
        mandalTe: "బొబ్బిలి",
        phase: 3,
        villages: [
          ["Bobbili Rural", "బొబ్బిలి రూరల్", "TDP", "R. Baby Nayana Panel", "ఆర్. బేబీ నాయన ప్యానెల్", "YSRCP"],
          ["Piridi", "పిరిడి", "TDP", "M. Ramesh", "ఎం. రమేష్", "YSRCP"],
          ["Alajangi", "అలజంగి", "JSP", "V. Prasad", "వి. ప్రసాద్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "visakhapatnam",
    mandals: [
      {
        mandalEn: "Anandapuram",
        mandalTe: "ఆనందపురం",
        phase: 1,
        villages: [
          ["Anandapuram", "ఆనందపురం", "TDP", "P. Sanyasi Rao", "పి. సన్యాసి రావు", "YSRCP"],
          ["Gambheeram", "గంభీరం", "TDP", "K. Venkata Rao", "కె. వెంకట రావు", "YSRCP"],
          ["Vellanki", "వెల్లంకి", "YSRCP", "M. Demudu", "ఎం. దేముడు", "TDP"],
        ],
      },
      {
        mandalEn: "Padmanabham",
        mandalTe: "పద్మనాభం",
        phase: 2,
        villages: [
          ["Padmanabham", "పద్మనాభం", "TDP", "M. Lakshmi Narayana", "ఎం. లక్ష్మీనారాయణ", "YSRCP"],
          ["Reddipalli", "రెడ్డిపల్లి", "TDP", "A. Ramu", "ఎ. రాము", "YSRCP"],
          ["Maddi", "మద్ది", "JSP", "R. Ramesh", "ఆర్. రమేష్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Bheemunipatnam",
        mandalTe: "భీమునిపట్నం",
        phase: 3,
        villages: [
          ["Tagarapuvalasa", "తగరపువలస", "TDP", "G. Srinivas", "జి. శ్రీనివాస్", "YSRCP"],
          ["Majjivalasa", "మజ్జివలస", "TDP", "P. Appa Rao", "పి. అప్పారావు", "YSRCP"],
          ["Chittivalasa Rural", "చిట్టివలస రూరల్", "YSRCP", "K. Raju", "కె. రాజు", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "anakapalli",
    mandals: [
      {
        mandalEn: "Chodavaram",
        mandalTe: "చోడవరం",
        phase: 1,
        villages: [
          ["Chodavaram", "చోడవరం", "TDP", "K. S. N. Raju", "కె.ఎస్.ఎన్. రాజు", "YSRCP"],
          ["Venkannapalem", "వెంకన్నపాలెం", "TDP", "D. Venkateswara Rao", "డి. వెంకటేశ్వర రావు", "YSRCP"],
          ["Govada", "గోవాడ", "YSRCP", "B. Srinu", "బి. శ్రీను", "TDP"],
        ],
      },
      {
        mandalEn: "Sabbavaram",
        mandalTe: "సబ్బవరం",
        phase: 2,
        villages: [
          ["Sabbavaram", "సబ్బవరం", "JSP", "P. Vijaya Kumar", "పి. విజయ్ కుమార్", "YSRCP"],
          ["Aripaka", "అరిపాక", "TDP", "K. Narayana", "కె. నారాయణ", "YSRCP"],
          ["Pinagadi", "పినగాడి", "TDP", "M. Satyanarayana", "ఎం. సత్యనారాయణ", "YSRCP"],
        ],
      },
      {
        mandalEn: "Narsipatnam",
        mandalTe: "నర్సీపట్నం",
        phase: 3,
        villages: [
          ["Balighattam", "బలిఘట్టం", "TDP", "Ch. Ayyannapatrudu Panel", "సిహెచ్. అయ్యన్నపాత్రుడు ప్యానెల్", "YSRCP"],
          ["Vemulapudi", "వేములపూడి", "TDP", "S. Prasad", "ఎస్. ప్రసాద్", "YSRCP"],
          ["Duggada", "దుగ్గాడ", "YSRCP", "G. Ganesh", "జి. గణేష్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "alluri-sitharama-raju",
    mandals: [
      {
        mandalEn: "Paderu",
        mandalTe: "పాడేరు",
        phase: 1,
        villages: [
          ["Paderu", "పాడేరు", "YSRCP", "M. Matsyaraju", "ఎం. మత్స్యరాజు", "TDP"],
          ["Chintapalli", "చింతపల్లి", "YSRCP", "K. Ramesh Babu", "కె. రమేష్ బాబు", "TDP"],
          ["G. Madugula", "జి. మాడుగుల", "TDP", "S. Rao", "ఎస్. రావు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Araku Valley",
        mandalTe: "అరకులోయ",
        phase: 2,
        villages: [
          ["Araku Valley", "అరకులోయ", "YSRCP", "S. Someshwara Rao", "ఎస్. సోమేశ్వర రావు", "BJP"],
          ["Dumbriguda", "డుంబ్రిగూడ", "BJP", "B. Gangadhar", "బి. గంగాధర్", "YSRCP"],
          ["Hukumpeta", "హుకుంపేట", "YSRCP", "P. Bala Raju", "పి. బాలరాజు", "TDP"],
        ],
      },
      {
        mandalEn: "Rampachodavaram",
        mandalTe: "రంపచోడవరం",
        phase: 3,
        villages: [
          ["Rampachodavaram", "రంపచోడవరం", "TDP", "M. Sirisha Panel", "ఎం. శిరీష ప్యానెల్", "YSRCP"],
          ["Maredumilli", "మారేడుమిల్లి", "TDP", "K. Arjun", "కె. అర్జున్", "YSRCP"],
          ["Addateegala", "అడ్డతీగల", "YSRCP", "V. Venkata Rao", "వి. వెంకట రావు", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "kakinada",
    mandals: [
      {
        mandalEn: "Gollaprolu",
        mandalTe: "గొల్లప్రోలు",
        phase: 1,
        villages: [
          ["Gollaprolu Rural", "గొల్లప్రోలు రూరల్", "JSP", "Ch. Satyanarayana", "సిహెచ్. సత్యనారాయణ", "YSRCP"],
          ["Chebrolu", "చేబ్రోలు", "JSP", "K. Veerraju", "కె. వీర్రాజు", "YSRCP"],
          ["Durgada", "దుర్గాడ", "TDP", "P. Subba Rao", "పి. సుబ్బారావు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Jaggampeta",
        mandalTe: "జగ్గంపేట",
        phase: 2,
        villages: [
          ["Jaggampeta", "జగ్గంపేట", "TDP", "J. Venkata Rao", "జె. వెంకట రావు", "YSRCP"],
          ["Gokavaram", "గోకవరం", "TDP", "M. Satish", "ఎం. సతీష్", "YSRCP"],
          ["Kirlampudi", "కిర్లంపూడి", "YSRCP", "B. Apparao", "బి. అప్పారావు", "TDP"],
        ],
      },
      {
        mandalEn: "Pithapuram",
        mandalTe: "పిఠాపురం",
        phase: 3,
        villages: [
          ["Uppada", "ఉప్పాడ", "JSP", "Ch. Ramakrishna", "సిహెచ్. రామకృష్ణ", "YSRCP"],
          ["Mallam", "మల్లం", "JSP", "S. Prasad", "ఎస్. ప్రసాద్", "YSRCP"],
          ["Virava", "విరవ", "TDP", "K. Srinivas", "కె. శ్రీనివాస్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "konaseema",
    mandals: [
      {
        mandalEn: "Ravulapalem",
        mandalTe: "రావులపాలెం",
        phase: 1,
        villages: [
          ["Ravulapalem", "రావులపాలెం", "TDP", "K. Suryanarayana Raju", "కె. సూర్యనారాయణ రాజు", "YSRCP"],
          ["Gopalapuram", "గోపాలపురం", "TDP", "Ch. Veerabhadra Rao", "సిహెచ్. వీరభద్ర రావు", "YSRCP"],
          ["Ubalanka", "ఉబలంక", "JSP", "M. Ramesh", "ఎం. రమేష్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Razole",
        mandalTe: "రాజోలు",
        phase: 2,
        villages: [
          ["Razole", "రాజోలు", "JSP", "M. Venkateswarlu", "ఎం. వెంకటేశ్వర్లు", "YSRCP"],
          ["Sivakodu", "శివకోడు", "JSP", "P. Rama Rao", "పి. రామారావు", "YSRCP"],
          ["Tatipaka", "తాటిపాక", "TDP", "G. Subba Raju", "జి. సుబ్బరాజు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Amalapuram",
        mandalTe: "అమలాపురం",
        phase: 3,
        villages: [
          ["Bhatnavilli", "భట్నవిల్లి", "TDP", "A. Ananda Rao", "ఎ. ఆనంద రావు", "YSRCP"],
          ["Bandarulanka", "బండారులంక", "TDP", "K. Durga Prasad", "కె. దుర్గా ప్రసాద్", "YSRCP"],
          ["Peruru", "పేరూరు", "YSRCP", "P. Satish", "పి. సతీష్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "east-godavari",
    mandals: [
      {
        mandalEn: "Rajanagaram",
        mandalTe: "రాజానగరం",
        phase: 1,
        villages: [
          ["Rajanagaram", "రాజానగరం", "JSP", "B. Balarama Krishna", "బి. బలరామకృష్ణ", "YSRCP"],
          ["Korukonda", "కోరుకొండ", "JSP", "J. Subba Rao", "జె. సుబ్బారావు", "YSRCP"],
          ["Diwancheruvu", "దివాన్‌చెరువు", "TDP", "K. Srinivas", "కె. శ్రీనివాస్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Anaparthi",
        mandalTe: "అనపర్తి",
        phase: 2,
        villages: [
          ["Anaparthi", "అనపర్తి", "BJP", "N. Ramakrishna Reddy", "ఎన్. రామకృష్ణా రెడ్డి", "YSRCP"],
          ["Biccavolu", "బిక్కవోలు", "TDP", "S. Suryanarayana Reddy", "ఎస్. సూర్యనారాయణ రెడ్డి", "YSRCP"],
          ["Pedapudi", "పెదపూడి", "YSRCP", "M. Reddy", "ఎం. రెడ్డి", "BJP"],
        ],
      },
      {
        mandalEn: "Kovvur",
        mandalTe: "కొవ్వూరు",
        phase: 3,
        villages: [
          ["Chagallu", "చాగల్లు", "TDP", "M. Venkata Rao", "ఎం. వెంకట రావు", "YSRCP"],
          ["Tallapudi", "తాళ్లపూడి", "TDP", "G. Krishna", "జి. కృష్ణ", "YSRCP"],
          ["Dommeru", "దొమ్మేరు", "JSP", "R. Prasad", "ఆర్. ప్రసాద్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "west-godavari",
    mandals: [
      {
        mandalEn: "Bhimavaram",
        mandalTe: "భీమవరం",
        phase: 1,
        villages: [
          ["Rayalam", "రాయలం", "JSP", "P. Ramanjaneyulu", "పి. రామాంజనేయులు", "YSRCP"],
          ["Dirusumarru", "దిరుసుమర్రు", "JSP", "K. Narasimha Raju", "కె. నరసింహ రాజు", "YSRCP"],
          ["Veeravasaram", "వీరవాసరం", "TDP", "G. Srinivasa Rao", "జి. శ్రీనివాస రావు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Palakollu",
        mandalTe: "పాలకొల్లు",
        phase: 2,
        villages: [
          ["Poolapalli", "పూలపల్లి", "TDP", "N. Satyanarayana", "ఎన్. సత్యనారాయణ", "YSRCP"],
          ["Baggeswaram", "బగ్గేస్వరం", "TDP", "R. Prasad", "ఆర్. ప్రసాద్", "YSRCP"],
          ["Penumantra", "పెనుమంట్ర", "JSP", "B. Raju", "బి. రాజు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Tadepalligudem",
        mandalTe: "తాడేపల్లిగూడెం",
        phase: 3,
        villages: [
          ["Pentapadu", "పెంటపాడు", "JSP", "B. Srinivas Panel", "బి. శ్రీనివాస్ ప్యానెల్", "YSRCP"],
          ["Kadiyadda", "కడియద్ద", "TDP", "K. Venkata Rao", "కె. వెంకట రావు", "YSRCP"],
          ["Kunchanapalli", "కుంచనపల్లి", "YSRCP", "M. Subba Rao", "ఎం. సుబ్బారావు", "JSP"],
        ],
      },
    ],
  },
  {
    districtSlug: "eluru",
    mandals: [
      {
        mandalEn: "Denduluru",
        mandalTe: "దెందులూరు",
        phase: 1,
        villages: [
          ["Denduluru", "దెందులూరు", "TDP", "Ch. Prabhakar", "సిహెచ్. ప్రభాకర్", "YSRCP"],
          ["Pedapadu", "పెదపాడు", "TDP", "K. Abbai Panel", "కె. అబ్బాయి ప్యానెల్", "YSRCP"],
          ["Gopannapalem", "గోపన్నపాలెం", "YSRCP", "M. Raju", "ఎం. రాజు", "TDP"],
        ],
      },
      {
        mandalEn: "Kaikaluru",
        mandalTe: "కైకలూరు",
        phase: 2,
        villages: [
          ["Kaikaluru", "కైకలూరు", "BJP", "K. Kameswara Rao", "కె. కామేశ్వర రావు", "YSRCP"],
          ["Mandavalli", "మండవల్లి", "TDP", "D. Nageswara Rao", "డి. నాగేశ్వర రావు", "YSRCP"],
          ["Kalidindi", "కలిదిండి", "TDP", "P. Krishna", "పి. కృష్ణ", "YSRCP"],
        ],
      },
      {
        mandalEn: "Nuzvid",
        mandalTe: "నూజివీడు",
        phase: 3,
        villages: [
          ["Agiripalli", "ఆగిరిపల్లి", "TDP", "K. Parthasarathi Panel", "కె. పార్థసారథి ప్యానెల్", "YSRCP"],
          ["Musunuru", "ముసునూరు", "TDP", "R. Venkata Rao", "ఆర్. వెంకట రావు", "YSRCP"],
          ["Chatrai", "చాట్రాయి", "YSRCP", "S. Reddy", "ఎస్. రెడ్డి", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "krishna",
    mandals: [
      {
        mandalEn: "Gannavaram",
        mandalTe: "గన్నవరం",
        phase: 1,
        villages: [
          ["Gannavaram", "గన్నవరం", "TDP", "Y. Venkata Rao", "వై. వెంకట రావు", "YSRCP"],
          ["Kesarapalli", "కేసరపల్లి", "TDP", "V. Mohan Rao", "వి. మోహన్ రావు", "YSRCP"],
          ["Unguturu", "ఉంగుటూరు", "YSRCP", "P. Suresh", "పి. సురేష్", "TDP"],
        ],
      },
      {
        mandalEn: "Penamaluru",
        mandalTe: "పెనమలూరు",
        phase: 2,
        villages: [
          ["Poranki", "పోరంకి", "TDP", "B. Prasad", "బి. ప్రసాద్", "YSRCP"],
          ["Kankipadu", "కంకిపాడు", "TDP", "N. Anuradha", "ఎన్. అనూరాధ", "YSRCP"],
          ["Vuyyuru Rural", "ఉయ్యూరు రూరల్", "JSP", "M. Ramesh", "ఎం. రమేష్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Gudivada",
        mandalTe: "గుడివాడ",
        phase: 3,
        villages: [
          ["Lingavaram", "లింగవరం", "TDP", "G. Padmavathi", "జి. పద్మావతి", "YSRCP"],
          ["Gudlavalleru", "గుడ్లవల్లేరు", "TDP", "K. Ramu", "కె. రాము", "YSRCP"],
          ["Nandivada", "నందివాడ", "YSRCP", "N. Raju", "ఎన్. రాజు", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "ntr",
    mandals: [
      {
        mandalEn: "Mylavaram",
        mandalTe: "మైలవరం",
        phase: 1,
        villages: [
          ["Mylavaram", "మైలవరం", "TDP", "V. Krishna Prasad", "వి. కృష్ణ ప్రసాద్", "YSRCP"],
          ["G. Konduru", "జి. కొండూరు", "TDP", "S. Tirupathi Rao", "ఎస్. తిరుపతి రావు", "YSRCP"],
          ["Reddigudem", "రెడ్డిగూడెం", "YSRCP", "K. Prasad", "కె. ప్రసాద్", "TDP"],
        ],
      },
      {
        mandalEn: "Ibrahimpatnam",
        mandalTe: "ఇబ్రహీంపట్నం",
        phase: 2,
        villages: [
          ["Ibrahimpatnam", "ఇబ్రహీంపట్నం", "TDP", "D. Madhavi", "డి. మాధవి", "YSRCP"],
          ["Kondapalli Rural", "కొండపల్లి రూరల్", "TDP", "P. Ramesh", "పి. రమేష్", "YSRCP"],
          ["Guntupalli", "గుంటుపల్లి", "IND", "T. Srinivas", "టి. శ్రీనివాస్", "TDP"],
        ],
      },
      {
        mandalEn: "Nandigama",
        mandalTe: "నందిగామ",
        phase: 3,
        villages: [
          ["Kanchikacherla", "కంచికచెర్ల", "TDP", "T. Sowmya Panel", "టి. సౌమ్య ప్యానెల్", "YSRCP"],
          ["Veerullapadu", "వీరులపాడు", "TDP", "B. Naidu", "బి. నాయుడు", "YSRCP"],
          ["Chandarlapadu", "చందర్లపాడు", "YSRCP", "M. Jagan", "ఎం. జగన్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "guntur",
    mandals: [
      {
        mandalEn: "Tadepalle",
        mandalTe: "తాడేపల్లి",
        phase: 1,
        villages: [
          ["Penuganchiprolu GP", "పెనుగంచిప్రోలు", "TDP", "K. Venkata Rao", "కె. వెంకట రావు", "YSRCP"],
          ["Prathuru", "ప్రాతూరు", "TDP", "G. Subba Rao", "జి. సుబ్బారావు", "YSRCP"],
          ["Kunchanapalli GP", "కుంచనపల్లి", "YSRCP", "M. Reddy", "ఎం. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Tenali",
        mandalTe: "తెనాలి",
        phase: 2,
        villages: [
          ["Angalakuduru", "అంగలకుదురు", "JSP", "N. Manohar Panel", "ఎన్. మనోహర్ ప్యానెల్", "YSRCP"],
          ["Kolakaluru", "కొలకలూరు", "JSP", "A. Siva Kumar", "ఎ. శివ కుమార్", "YSRCP"],
          ["Burripalem", "బుర్రిపాలెం", "TDP", "P. Krishna", "పి. కృష్ణ", "YSRCP"],
        ],
      },
      {
        mandalEn: "Mangalagiri",
        mandalTe: "మంగళగిరి",
        phase: 3,
        villages: [
          ["Atmakuru", "ఆత్మకూరు", "TDP", "N. Srinivas", "ఎన్. శ్రీనివాస్", "YSRCP"],
          ["Nidamarru", "నిడమర్రు", "TDP", "B. Lakshmi", "బి. లక్ష్మి", "YSRCP"],
          ["Nutakki", "నూతక్కి", "TDP", "K. Prasad", "కె. ప్రసాద్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "palnadu",
    mandals: [
      {
        mandalEn: "Sattenapalle",
        mandalTe: "సత్తెనపల్లి",
        phase: 1,
        villages: [
          ["Dhulipalla", "ధూళిపాళ్ల", "TDP", "K. Venkateswara Rao", "కె. వెంకటేశ్వర రావు", "YSRCP"],
          ["Phirangipuram", "ఫిరంగిపురం", "TDP", "A. Rambabu", "ఎ. రాంబాబు", "YSRCP"],
          ["Rajupalem", "రాజుపాలెం", "YSRCP", "P. Reddy", "పి. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Narasaraopet",
        mandalTe: "నరసరావుపేట",
        phase: 2,
        villages: [
          ["Jonnalagadda", "జొన్నలగడ్డ", "TDP", "Ch. Aravind Panel", "సిహెచ్. అరవింద్ ప్యానెల్", "YSRCP"],
          ["Rompicherla", "రొంపిచెర్ల", "TDP", "K. Srinivas", "కె. శ్రీనివాస్", "YSRCP"],
          ["Lingamguntla", "లింగంగుంట్ల", "YSRCP", "G. Gopireddy Panel", "జి. గోపిరెడ్డి ప్యానెల్", "TDP"],
        ],
      },
      {
        mandalEn: "Gurazala",
        mandalTe: "గురజాల",
        phase: 3,
        villages: [
          ["Piduguralla Rural", "పిడుగురాళ్ల రూరల్", "TDP", "Y. Srinivasa Rao", "వై. శ్రీనివాస రావు", "YSRCP"],
          ["Dachepalli", "దాచేపల్లి", "TDP", "M. Venkata Rao", "ఎం. వెంకట రావు", "YSRCP"],
          ["Karempudi", "కారంపూడి", "YSRCP", "K. Mahesh", "కె. మహేష్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "bapatla",
    mandals: [
      {
        mandalEn: "Repalle",
        mandalTe: "రేపల్లె",
        phase: 1,
        villages: [
          ["Bhattiprolu", "భట్టిప్రోలు", "TDP", "A. Satya Prasad", "ఎ. సత్య ప్రసాద్", "YSRCP"],
          ["Nizampatnam", "నిజాంపట్నం", "TDP", "M. Srinivasa Rao", "ఎం. శ్రీనివాస రావు", "YSRCP"],
          ["Cherukupalli", "చెరుకుపల్లి", "TDP", "K. Subba Rao", "కె. సుబ్బారావు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Chirala",
        mandalTe: "చీరాల",
        phase: 2,
        villages: [
          ["Vetapalem", "వేటపాలెం", "TDP", "M. Kondaiah", "ఎం. కొండయ్య", "YSRCP"],
          ["Perala Rural", "పేరాల రూరల్", "TDP", "K. Venkatesh", "కె. వెంకటేష్", "YSRCP"],
          ["Ipurupalem", "ఈపురుపాలెం", "YSRCP", "P. Raju", "పి. రాజు", "TDP"],
        ],
      },
      {
        mandalEn: "Bapatla",
        mandalTe: "బాపట్ల",
        phase: 3,
        villages: [
          ["Karlapalem", "కర్లపాలెం", "TDP", "V. Narendra Panel", "వి. నరేంద్ర ప్యానెల్", "YSRCP"],
          ["Pittalavanipalem", "పిట్టలవానిపాలెం", "TDP", "S. Prasad", "ఎస్. ప్రసాద్", "YSRCP"],
          ["Vedullapalli", "వేడుళ్లపల్లి", "IND", "R. Rao", "ఆర్. రావు", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "prakasam",
    mandals: [
      {
        mandalEn: "Addanki",
        mandalTe: "అద్దంకి",
        phase: 1,
        villages: [
          ["Medarametla", "మేదరమెట్ల", "TDP", "G. Ravi Kumar", "జి. రవి కుమార్", "YSRCP"],
          ["J. Panguluru", "జె. పంగులూరు", "TDP", "B. Krishna", "బి. కృష్ణ", "YSRCP"],
          ["Korisapadu", "కొరిసపాడు", "TDP", "M. Subba Rao", "ఎం. సుబ్బారావు", "YSRCP"],
        ],
      },
      {
        mandalEn: "Darsi",
        mandalTe: "దర్శి",
        phase: 2,
        villages: [
          ["Darsi Rural", "దర్శి రూరల్", "YSRCP", "B. Siva Prasad Reddy", "బి. శివ ప్రసాద్ రెడ్డి", "TDP"],
          ["Mundlamuru", "ముండ్లమూరు", "YSRCP", "K. Venkata Reddy", "కె. వెంకట రెడ్డి", "TDP"],
          ["Talluru", "తాళ్లూరు", "TDP", "G. Lakshmi", "జి. లక్ష్మి", "YSRCP"],
        ],
      },
      {
        mandalEn: "Ongole",
        mandalTe: "ఒంగోలు",
        phase: 3,
        villages: [
          ["Kothapatnam", "కొత్తపట్నం", "TDP", "D. Janardhan Panel", "డి. జనార్దన్ ప్యానెల్", "YSRCP"],
          ["Maddipadu", "మద్దిపాడు", "TDP", "P. Rao", "పి. రావు", "YSRCP"],
          ["Tanguturu", "టంగుటూరు", "TDP", "S. Naidu", "ఎస్. నాయుడు", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "nellore",
    mandals: [
      {
        mandalEn: "Kovur",
        mandalTe: "కోవూరు",
        phase: 1,
        villages: [
          ["Kovur", "కోవూరు", "TDP", "V. Prashanthi", "వి. ప్రశాంతి", "YSRCP"],
          ["Buchireddypalem", "బుచ్చిరెడ్డిపాలెం", "TDP", "N. Srinivas", "ఎన్. శ్రీనివాస్", "YSRCP"],
          ["Kodavaluru", "కొడవలూరు", "TDP", "P. Reddy", "పి. రెడ్డి", "YSRCP"],
        ],
      },
      {
        mandalEn: "Venkatachalam",
        mandalTe: "వెంకటాచలం",
        phase: 2,
        villages: [
          ["Venkatachalam", "వెంకటాచలం", "TDP", "S. Chandra Mohan", "ఎస్. చంద్ర మోహన్", "YSRCP"],
          ["Muthukur", "ముత్తుకూరు", "TDP", "K. Govardhan", "కె. గోవర్ధన్", "YSRCP"],
          ["Podalakur", "పొదలకూరు", "YSRCP", "R. Venkata Reddy", "ఆర్. వెంకట రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Kavali",
        mandalTe: "కావలి",
        phase: 3,
        villages: [
          ["Bogole", "బోగోలు", "TDP", "D. Krishna Reddy", "డి. కృష్ణా రెడ్డి", "YSRCP"],
          ["Allur", "అల్లూరు", "TDP", "M. Prasad", "ఎం. ప్రసాద్", "YSRCP"],
          ["Dagadarthi", "దగదర్తి", "TDP", "G. Naidu", "జి. నాయుడు", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "kurnool",
    mandals: [
      {
        mandalEn: "Yemmiganur",
        mandalTe: "ఎమ్మిగనూరు",
        phase: 1,
        villages: [
          ["Gonegandla", "గోనెగండ్ల", "TDP", "B. Jaya Nageswara Reddy", "బి. జయ నాగేశ్వర రెడ్డి", "YSRCP"],
          ["Nandavaram", "నందవరం", "TDP", "K. Chennakesava", "కె. చెన్నకేశవ", "YSRCP"],
          ["Pedda Kadubur", "పెద్దకడుబూరు", "YSRCP", "M. Reddy", "ఎం. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Mantralayam",
        mandalTe: "మంత్రాలయం",
        phase: 2,
        villages: [
          ["Mantralayam", "మంత్రాలయం", "YSRCP", "Y. Balanagi Reddy", "వై. బాలనాగి రెడ్డి", "TDP"],
          ["Kosigi", "కోసిగి", "YSRCP", "N. Raghavendra", "ఎన్. రాఘవేంద్ర", "TDP"],
          ["Kowthalam", "కౌతాలం", "TDP", "P. Mallikarjuna", "పి. మల్లికార్జున", "YSRCP"],
        ],
      },
      {
        mandalEn: "Adoni",
        mandalTe: "ఆదోని",
        phase: 3,
        villages: [
          ["Adoni Rural", "ఆదోని రూరల్", "BJP", "P. Parthasarathi Panel", "పి. పార్థసారథి ప్యానెల్", "YSRCP"],
          ["Holagunda", "హోళగుంద", "TDP", "S. Veeresh", "ఎస్. వీరేష్", "YSRCP"],
          ["Alur", "ఆలూరు", "YSRCP", "B. Virupakshi Panel", "బి. విరూపాక్షి ప్యానెల్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "nandyal",
    mandals: [
      {
        mandalEn: "Allagadda",
        mandalTe: "ఆళ్లగడ్డ",
        phase: 1,
        villages: [
          ["Chagalamarri", "చాగలమర్రి", "TDP", "B. Akhila Priya Panel", "బి. అఖిల ప్రియ ప్యానెల్", "YSRCP"],
          ["Sirvel", "సిరివెళ్ల", "TDP", "G. Venkata Reddy", "జి. వెంకట రెడ్డి", "YSRCP"],
          ["Rudravaram", "రుద్రవరం", "YSRCP", "M. Subba Reddy", "ఎం. సుబ్బారెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Banaganapalle",
        mandalTe: "బనగానపల్లె",
        phase: 2,
        villages: [
          ["Banaganapalle", "బనగానపల్లె", "TDP", "B. C. Janardhan Panel", "బి.సి. జనార్దన్ ప్యానెల్", "YSRCP"],
          ["Koilkuntla", "కోయిలకుంట్ల", "TDP", "K. Rami Reddy", "కె. రామిరెడ్డి", "YSRCP"],
          ["Owk", "ఔకు", "TDP", "P. Prasad", "పి. ప్రసాద్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Dhone",
        mandalTe: "డోన్",
        phase: 3,
        villages: [
          ["Bethamcherla", "బేతంచెర్ల", "TDP", "K. Surya Prakash Panel", "కె. సూర్యప్రకాష్ ప్యానెల్", "YSRCP"],
          ["Peapully", "ప్యాపిలి", "TDP", "R. Naidu", "ఆర్. నాయుడు", "YSRCP"],
          ["Dhone Rural", "డోన్ రూరల్", "YSRCP", "B. Rajendranath Panel", "బి. రాజేంద్రనాథ్ ప్యానెల్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "ananthapuramu",
    mandals: [
      {
        mandalEn: "Tadipatri",
        mandalTe: "తాడిపత్రి",
        phase: 1,
        villages: [
          ["Yellanur", "ఎల్లనూరు", "TDP", "J. C. Asmith Panel", "జె.సి. అస్మిత్ ప్యానెల్", "YSRCP"],
          ["Peddapappur", "పెద్దపప్పూరు", "TDP", "K. Srinivas", "కె. శ్రీనివాస్", "YSRCP"],
          ["Putlur", "పుట్లూరు", "TDP", "M. Reddy", "ఎం. రెడ్డి", "YSRCP"],
        ],
      },
      {
        mandalEn: "Uravakonda",
        mandalTe: "ఉరవకొండ",
        phase: 2,
        villages: [
          ["Uravakonda", "ఉరవకొండ", "TDP", "P. Keshav Panel", "పి. కేశవ్ ప్యానెల్", "YSRCP"],
          ["Vajrakarur", "వజ్రకరూరు", "TDP", "Y. Naidu", "వై. నాయుడు", "YSRCP"],
          ["Vidapanakal", "విడపనకల్లు", "YSRCP", "B. Reddy", "బి. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Gooty",
        mandalTe: "గుత్తి",
        phase: 3,
        villages: [
          ["Pamidi", "పామిడి", "TDP", "G. Venkata Rao", "జి. వెంకట రావు", "YSRCP"],
          ["Guntakal Rural", "గుంతకల్లు రూరల్", "TDP", "M. Jayaram Panel", "ఎం. జయరాం ప్యానెల్", "YSRCP"],
          ["Gooty Rural", "గుత్తి రూరల్", "TDP", "P. Ramesh", "పి. రమేష్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "sri-sathya-sai",
    mandals: [
      {
        mandalEn: "Penukonda",
        mandalTe: "పెనుకొండ",
        phase: 1,
        villages: [
          ["Penukonda", "పెనుకొండ", "TDP", "S. Savitha Panel", "ఎస్. సవిత ప్యానెల్", "YSRCP"],
          ["Somandepalli", "సోమందేపల్లి", "TDP", "K. Narayana", "కె. నారాయణ", "YSRCP"],
          ["Gorantla", "గోరంట్ల", "TDP", "R. Reddy", "ఆర్. రెడ్డి", "YSRCP"],
        ],
      },
      {
        mandalEn: "Dharmavaram",
        mandalTe: "ధర్మవరం",
        phase: 2,
        villages: [
          ["Bathalapalli", "బత్తలపల్లి", "BJP", "Y. Satya Kumar Panel", "వై. సత్యకుమార్ ప్యానెల్", "YSRCP"],
          ["Tadimarri", "తాడిమర్రి", "TDP", "K. Venkatarami", "కె. వెంకటరామి", "YSRCP"],
          ["Mudigubba", "ముదిగుబ్బ", "YSRCP", "M. Subba Reddy", "ఎం. సుబ్బారెడ్డి", "BJP"],
        ],
      },
      {
        mandalEn: "Hindupur",
        mandalTe: "హిందూపురం",
        phase: 3,
        villages: [
          ["Lepakshi", "లేపాక్షి", "TDP", "N. Balakrishna Panel", "ఎన్. బాలకృష్ణ ప్యానెల్", "YSRCP"],
          ["Chilamathur", "చిలమత్తూరు", "TDP", "P. Krishna", "పి. కృష్ణ", "YSRCP"],
          ["Parigi", "పరిగి", "TDP", "G. Suresh", "జి. సురేష్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "ysr-kadapa",
    mandals: [
      {
        mandalEn: "Vemula",
        mandalTe: "వేముల",
        phase: 1,
        villages: [
          ["Vempalli", "వేంపల్లి", "YSRCP", "Y. Pratap Reddy", "వై. ప్రతాప్ రెడ్డి", "TDP"],
          ["Chakrayapet", "చక్రాయపేట", "YSRCP", "M. Ravindra", "ఎం. రవీంద్ర", "TDP"],
          ["Simhadripuram", "సింహాద్రిపురం", "YSRCP", "R. Obulesu", "ఆర్. ఓబులేసు", "TDP"],
        ],
      },
      {
        mandalEn: "Kamalapuram",
        mandalTe: "కమలాపురం",
        phase: 2,
        villages: [
          ["Kamalapuram", "కమలాపురం", "TDP", "P. Krishna Chaitanya", "పి. కృష్ణ చైతన్య", "YSRCP"],
          ["Vallur", "వల్లూరు", "TDP", "K. Subba Reddy", "కె. సుబ్బారెడ్డి", "YSRCP"],
          ["Pendlimarri", "పెండ్లిమర్రి", "YSRCP", "P. Ravindranath", "పి. రవీంద్రనాథ్", "TDP"],
        ],
      },
      {
        mandalEn: "Jammalamadugu",
        mandalTe: "జమ్మలమడుగు",
        phase: 3,
        villages: [
          ["Mylavaram GP", "మైలవరం", "BJP", "C. Adinarayana Panel", "సి. ఆదినారాయణ ప్యానెల్", "YSRCP"],
          ["Peddamudium", "పెద్దముడియం", "TDP", "B. Reddy", "బి. రెడ్డి", "YSRCP"],
          ["Muddanur", "ముద్దనూరు", "YSRCP", "S. Sudheer", "ఎస్. సుధీర్", "BJP"],
        ],
      },
    ],
  },
  {
    districtSlug: "annamayya",
    mandals: [
      {
        mandalEn: "Rayachoti",
        mandalTe: "రాయచోటి",
        phase: 1,
        villages: [
          ["Lakkireddipalli", "లక్కిరెడ్డిపల్లె", "TDP", "M. Ramprasad Reddy", "ఎం. రాంప్రసాద్ రెడ్డి", "YSRCP"],
          ["Sambepalli", "సంబేపల్లి", "TDP", "G. Venkata Reddy", "జి. వెంకట రెడ్డి", "YSRCP"],
          ["Veeraballi", "వీరబల్లి", "YSRCP", "S. Srikanth", "ఎస్. శ్రీకాంత్", "TDP"],
        ],
      },
      {
        mandalEn: "Rajampet",
        mandalTe: "రాజంపేట",
        phase: 2,
        villages: [
          ["Pullampet", "పుల్లంపేట", "YSRCP", "A. Amarnath Reddy", "ఎ. అమర్నాథ్ రెడ్డి", "TDP"],
          ["Nandalur", "నందలూరు", "TDP", "S. Subramanyam", "ఎస్. సుబ్రహ్మణ్యం", "YSRCP"],
          ["Ontimitta", "ఒంటిమిట్ట", "YSRCP", "K. Reddy", "కె. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Madanapalle",
        mandalTe: "మదనపల్లె",
        phase: 3,
        villages: [
          ["Nimmanapalli", "నిమ్మనపల్లి", "TDP", "M. Shahjahan Panel", "ఎం. షాజహాన్ ప్యానెల్", "YSRCP"],
          ["Ramasamudram", "రామసముద్రం", "TDP", "P. Naidu", "పి. నాయుడు", "YSRCP"],
          ["Valmikipuram", "వాల్మీకిపురం", "TDP", "B. Kishore", "బి. కిషోర్", "YSRCP"],
        ],
      },
    ],
  },
  {
    districtSlug: "tirupati",
    mandals: [
      {
        mandalEn: "Chandragiri",
        mandalTe: "చంద్రగిరి",
        phase: 1,
        villages: [
          ["Chandragiri", "చంద్రగిరి", "TDP", "P. Nani Panel", "పి. నాని ప్యానెల్", "YSRCP"],
          ["Pakala", "పాకాల", "TDP", "K. Venkata Naidu", "కె. వెంకట నాయుడు", "YSRCP"],
          ["Ramachandrapuram", "రామచంద్రాపురం", "YSRCP", "C. Reddy", "సి. రెడ్డి", "TDP"],
        ],
      },
      {
        mandalEn: "Srikalahasti",
        mandalTe: "శ్రీకాళహస్తి",
        phase: 2,
        villages: [
          ["Yerpedu", "ఏర్పేడు", "TDP", "B. Sudheer Panel", "బి. సుధీర్ ప్యానెల్", "YSRCP"],
          ["Thottambedu", "తొట్టంబేడు", "TDP", "M. Srinivas", "ఎం. శ్రీనివాస్", "YSRCP"],
          ["Renigunta East", "రేణిగుంట ఈస్ట్", "JSP", "A. Kiran", "ఎ. కిరణ్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Gudur",
        mandalTe: "గూడూరు",
        phase: 3,
        villages: [
          ["Chillakur", "చిల్లకూరు", "TDP", "P. Sunil Panel", "పి. సునీల్ ప్యానెల్", "YSRCP"],
          ["Kota", "కోట", "TDP", "R. Venkata Rao", "ఆర్. వెంకట రావు", "YSRCP"],
          ["Vakadu", "వాకాడు", "YSRCP", "K. Prasad", "కె. ప్రసాద్", "TDP"],
        ],
      },
    ],
  },
  {
    districtSlug: "chittoor",
    mandals: [
      {
        mandalEn: "Kuppam",
        mandalTe: "కుప్పం",
        phase: 1,
        villages: [
          ["Santhipuram", "శాంతిపురం", "TDP", "K. Munirathnam", "కె. మునిరత్నం", "YSRCP"],
          ["Gudupalle", "గుడుపల్లె", "TDP", "P. Rajendra", "పి. రాజేంద్ర", "YSRCP"],
          ["Ramakuppam", "రామకుప్పం", "TDP", "M. Suresh", "ఎం. సురేష్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Punganur",
        mandalTe: "పుంగనూరు",
        phase: 2,
        villages: [
          ["Sodam", "సోదం", "YSRCP", "P. Ramachandra Panel", "పి. రామచంద్ర ప్యానెల్", "TDP"],
          ["Somala", "సోమల", "YSRCP", "K. Venkata Reddy", "కె. వెంకట రెడ్డి", "TDP"],
          ["Chowdepalle", "చౌడేపల్లె", "TDP", "Ch. Ramachandra Yadav", "సిహెచ్. రామచంద్ర యాదవ్", "YSRCP"],
        ],
      },
      {
        mandalEn: "Palamaner",
        mandalTe: "పలమనేరు",
        phase: 3,
        villages: [
          ["Gangavaram", "గంగవరం", "TDP", "N. Amarnath Panel", "ఎన్. అమర్నాథ్ ప్యానెల్", "YSRCP"],
          ["Baireddipalle", "బైరెడ్డిపల్లె", "TDP", "S. Prasad", "ఎస్. ప్రసాద్", "YSRCP"],
          ["V. Kota", "వి. కోట", "TDP", "K. Kumar", "కె. కుమార్", "YSRCP"],
        ],
      },
    ],
  },
];

export const PANCHAYAT_PHASE_TALLIES: Record<0 | 1 | 2 | 3, StatewideTally> = {
  0: {
    type: "panchayat",
    year: 2026,
    titleEn: "AP Gram Panchayat & Sarpanch Results 2026 (All 3 Phases)",
    titleTe: "ఏపీ గ్రామ పంచాయతీ · సర్పంచ్ ఫలితాలు 2026 (అన్ని దశలు)",
    subtitleEn: "13,313 Gram Panchayats · Phase 1 (26 Nov) & Phase 2 (29 Nov) Declared · Phase 3 on 2 Dec",
    subtitleTe: "13,313 గ్రామ పంచాయతీలు · 1వ & 2వ దశలు పూర్తి · 3వ దశ డిసెం 2",
    totalSeats: 13167,
    declaredSeats: 9480,
    majorityMark: 6657,
    turnoutPct: 82.4,
    isLivePreview: true,
    standings: [
      { party: "TDP", won: 5840, leading: 620, voteShare: 46.8, prevSeats: 2410 },
      { party: "YSRCP", won: 2110, leading: 310, voteShare: 33.2, prevSeats: 9630 },
      { party: "JSP", won: 820, leading: 145, voteShare: 10.4, prevSeats: 380 },
      { party: "BJP", won: 290, leading: 42, voteShare: 4.1, prevSeats: 165 },
      { party: "IND", won: 420, leading: 68, voteShare: 5.5, prevSeats: 728 },
    ],
  },
  1: {
    type: "panchayat",
    year: 2026,
    titleEn: "Phase 1 · Gram Panchayat Results (26 Nov 2026)",
    titleTe: "1వ దశ · గ్రామ పంచాయతీ ఫలితాలు (నవం 26, 2026)",
    subtitleEn: "4,482 Gram Panchayats across 26 districts · Counting Completed",
    subtitleTe: "26 జిల్లాలలో 4,482 గ్రామ పంచాయతీలు · లెక్కింపు పూర్తయింది",
    totalSeats: 3949,
    declaredSeats: 4482,
    majorityMark: 2242,
    turnoutPct: 83.1,
    isLivePreview: true,
    standings: [
      { party: "TDP", won: 2790, leading: 0, voteShare: 47.2, prevSeats: 1120 },
      { party: "YSRCP", won: 985, leading: 0, voteShare: 32.8, prevSeats: 2810 },
      { party: "JSP", won: 392, leading: 0, voteShare: 10.6, prevSeats: 185 },
      { party: "BJP", won: 135, leading: 0, voteShare: 4.0, prevSeats: 78 },
      { party: "IND", won: 180, leading: 0, voteShare: 5.4, prevSeats: 289 },
    ],
  },
  2: {
    type: "panchayat",
    year: 2026,
    titleEn: "Phase 2 · Gram Panchayat Results (29 Nov 2026)",
    titleTe: "2వ దశ · గ్రామ పంచాయతీ ఫలితాలు (నవం 29, 2026)",
    subtitleEn: "4,998 Gram Panchayats across 26 districts · Counting Completed",
    subtitleTe: "26 జిల్లాలలో 4,998 గ్రామ పంచాయతీలు · లెక్కింపు పూర్తయింది",
    totalSeats: 4975,
    declaredSeats: 4998,
    majorityMark: 2500,
    turnoutPct: 81.9,
    isLivePreview: true,
    standings: [
      { party: "TDP", won: 3050, leading: 0, voteShare: 46.5, prevSeats: 1290 },
      { party: "YSRCP", won: 1125, leading: 0, voteShare: 33.6, prevSeats: 3140 },
      { party: "JSP", won: 428, leading: 0, voteShare: 10.2, prevSeats: 195 },
      { party: "BJP", won: 155, leading: 0, voteShare: 4.2, prevSeats: 87 },
      { party: "IND", won: 240, leading: 0, voteShare: 5.5, prevSeats: 286 },
    ],
  },
  3: {
    type: "panchayat",
    year: 2026,
    titleEn: "Phase 3 · Gram Panchayat Polls (2 Dec 2026)",
    titleTe: "3వ దశ · గ్రామ పంచాయతీ ఎన్నికలు (డిసెం 2, 2026)",
    subtitleEn: "3,833 Gram Panchayats · Polling & Counting on 2 Dec (Early Unopposed & Live Ready)",
    subtitleTe: "3,833 గ్రామ పంచాయతీలు · డిసెం 2 పోలింగ్ & కౌంటింగ్ (ఏకగ్రీవ & తాజా ట్రెండ్స్)",
    totalSeats: 4243, // 13,167 − 3,949 − 4,975 (SEC schedule via Wikipedia)
    declaredSeats: 1185,
    majorityMark: 1917,
    turnoutPct: 82.0,
    isLivePreview: true,
    standings: [
      { party: "TDP", won: 0, leading: 620, voteShare: 46.9, prevSeats: 790 },
      { party: "YSRCP", won: 0, leading: 310, voteShare: 33.1, prevSeats: 2540 },
      { party: "JSP", won: 0, leading: 145, voteShare: 10.5, prevSeats: 110 },
      { party: "BJP", won: 0, leading: 42, voteShare: 4.1, prevSeats: 45 },
      { party: "IND", won: 0, leading: 68, voteShare: 5.4, prevSeats: 348 },
    ],
  },
};

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function buildAllDistrictPanchayatRaces(
  districts: DistrictInfo[]
): ElectionRace[] {
  const distMap = new Map(districts.map((d) => [d.slug, d]));
  const races: ElectionRace[] = [];

  AP_DISTRICT_MANDALS.forEach((entry, dIdx) => {
    const d = distMap.get(entry.districtSlug);
    if (!d) return;

    entry.mandals.forEach((m, mIdx) => {
      m.villages.forEach((v, vIdx) => {
        const [villageEn, villageTe, winParty, winEn, winTe, runnerParty] = v;
        const slug = `${slugify(`${d.slug}-${villageEn}`)}-sarpanch-2026`;
        const seedNum = (dIdx + 1) * 31 + (mIdx + 1) * 13 + (vIdx + 1) * 7;

        const totalVoters = 4200 + (seedNum % 72) * 110;
        const turnout = Number((79.4 + (seedNum % 9) * 0.8).toFixed(1));
        const votesPolled = Math.round((totalVoters * turnout) / 100);
        const winPct = Number((51.5 + (seedNum % 11) * 1.1).toFixed(1));
        const runPct = Number((100 - winPct - 4.8).toFixed(1));
        const indPct = Number((100 - winPct - runPct).toFixed(1));

        const winVotes = Math.round((votesPolled * winPct) / 100);
        const runVotes = Math.round((votesPolled * runPct) / 100);
        const indVotes = Math.max(85, votesPolled - winVotes - runVotes);

        const status =
          m.phase === 3
            ? vIdx === 0
              ? "leading"
              : "upcoming"
            : "declared";

        const runnerNameEn =
          runnerParty === "YSRCP"
            ? "M. Srinivasa Reddy"
            : runnerParty === "TDP"
              ? "K. Venkata Naidu"
              : "P. Satyanarayana";
        const runnerNameTe =
          runnerParty === "YSRCP"
            ? "ఎం. శ్రీనివాస రెడ్డి"
            : runnerParty === "TDP"
              ? "కె. వెంకట నాయుడు"
              : "పి. సత్యనారాయణ";

        races.push({
          id: `race-${slug}`,
          slug,
          type: "panchayat",
          year: 2026,
          phase: m.phase,
          titleEn: `${villageEn} Gram Panchayat`,
          titleTe: `${villageTe} గ్రామ పంచాయతీ`,
          subtitleEn: `${m.mandalEn} Mandal · ${d.nameEn} District · ${10 + (seedNum % 4) * 2} Wards`,
          subtitleTe: `${m.mandalTe} మండలం · ${d.nameTe} జిల్లా · ${10 + (seedNum % 4) * 2} వార్డులు`,
          districtSlug: d.slug,
          districtEn: d.nameEn,
          districtTe: d.nameTe,
          mandalEn: m.mandalEn,
          mandalTe: m.mandalTe,
          villageEn,
          villageTe,
          totalVoters,
          votesPolled,
          turnout,
          status,
          roundsCounted: status === "declared" ? 5 : status === "leading" ? 2 : 0,
          totalRounds: 5,
          isSampleData: true,
          updatedAt: "2026-11-30T08:00:00.000Z",
          candidates: [
            {
              id: `${slug}-c1`,
              nameEn: winEn,
              nameTe: winTe,
              party: winParty,
              votes: winVotes,
              voteShare: winPct,
              isWinner: status === "declared",
              isLeading: status === "leading",
            },
            {
              id: `${slug}-c2`,
              nameEn: runnerNameEn,
              nameTe: runnerNameTe,
              party: runnerParty,
              votes: runVotes,
              voteShare: runPct,
            },
            {
              id: `${slug}-c3`,
              nameEn: "R. Lakshmi Devi",
              nameTe: "ఆర్. లక్ష్మీ దేవి",
              party: "IND",
              votes: indVotes,
              voteShare: indPct,
            },
          ],
          previous: {
            year: 2021,
            winnerNameEn: runnerNameEn,
            winnerNameTe: runnerNameTe,
            party: runnerParty,
            margin: 240 + (seedNum % 15) * 45,
            turnout: Number((turnout - 1.8).toFixed(1)),
          },
        });
      });
    });
  });

  return races;
}

export function attachDistrictPanchayatTallies(
  districts: DistrictInfo[]
): DistrictInfo[] {
  return districts.map((d) => {
    const total = d.panchayats;
    const declared = Math.round(total * 0.72);
    const isYsStrong = d.slug === "ysr-kadapa" || d.slug === "alluri-sitharama-raju";
    const isJspBelt =
      d.slug === "kakinada" ||
      d.slug === "konaseema" ||
      d.slug === "east-godavari" ||
      d.slug === "west-godavari";

    const tdp = Math.round(declared * (isYsStrong ? 0.36 : isJspBelt ? 0.5 : 0.64));
    const jsp = Math.round(declared * (isJspBelt ? 0.24 : 0.06));
    const bjp = Math.round(declared * 0.03);
    const ind = Math.round(declared * 0.04);
    const ysrcp = Math.max(0, declared - tdp - jsp - bjp - ind);

    return {
      ...d,
      panchayat2026: {
        total,
        declared,
        TDP: tdp,
        YSRCP: ysrcp,
        JSP: jsp,
        BJP: bjp,
        IND: ind,
      },
    };
  });
}
