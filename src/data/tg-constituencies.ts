/**
 * Complete Certified ECI Telangana Constituencies Dataset:
 *  - All 119 Telangana Legislative Assembly Constituencies (2023 ECI: INC 64 · BRS 39 · BJP 8 · AIMIM 7 · CPI 1)
 *  - All 17 Telangana Lok Sabha Constituencies (2024 ECI: INC 8 · BJP 8 · AIMIM 1 · BRS 0)
 *  - Regional classification for all 33 Telangana Districts
 */
import type { PartyCode } from "@/types/election";

export type TgRegion =
  | "Greater Hyderabad"
  | "North Telangana"
  | "Central Telangana"
  | "South Telangana";

export const TG_DISTRICT_REGION: Record<string, TgRegion> = {
  hyderabad: "Greater Hyderabad",
  rangareddy: "Greater Hyderabad",
  "medchal-malkajgiri": "Greater Hyderabad",
  sangareddy: "Greater Hyderabad",
  vikarabad: "Greater Hyderabad",

  adilabad: "North Telangana",
  "kumuram-bheem": "North Telangana",
  mancherial: "North Telangana",
  nirmal: "North Telangana",
  nizamabad: "North Telangana",
  kamareddy: "North Telangana",
  jagtial: "North Telangana",
  peddapalli: "North Telangana",
  karimnagar: "North Telangana",
  "rajanna-sircilla": "North Telangana",

  siddipet: "Central Telangana",
  medak: "Central Telangana",
  hanumakonda: "Central Telangana",
  warangal: "Central Telangana",
  jangaon: "Central Telangana",
  mahabubabad: "Central Telangana",
  "jayashankar-bhupalpally": "Central Telangana",
  mulugu: "Central Telangana",

  nalgonda: "South Telangana",
  suryapet: "South Telangana",
  "yadadri-bhuvanagiri": "South Telangana",
  khammam: "South Telangana",
  "bhadradri-kothagudem": "South Telangana",
  mahabubnagar: "South Telangana",
  narayanpet: "South Telangana",
  nagarkurnool: "South Telangana",
  wanaparthy: "South Telangana",
  "jogulamba-gadwal": "South Telangana",
};

export interface TgAssemblySeat {
  acNo: number;
  districtSlug: string;
  nameEn: string;
  nameTe: string;
  winnerEn: string;
  party: PartyCode;
  reserved?: "SC" | "ST";
}

export interface TgLokSabhaSeat {
  lsNo: number;
  nameEn: string;
  nameTe: string;
  winnerEn: string;
  party: PartyCode;
  margin: number;
  reserved?: "SC" | "ST";
}

export const TG_ASSEMBLY_119: TgAssemblySeat[] = [
  { acNo: 1, districtSlug: "kumuram-bheem", nameEn: "Sirpur", nameTe: "సిర్పూర్", winnerEn: "Palvai Harish Babu", party: "BJP" },
  { acNo: 2, districtSlug: "mancherial", nameEn: "Chennur", nameTe: "చెన్నూరు", winnerEn: "Gaddam Vivekanand", party: "INC", reserved: "SC" },
  { acNo: 3, districtSlug: "mancherial", nameEn: "Bellampalli", nameTe: "బెల్లంపల్లి", winnerEn: "Gaddam Vinod", party: "INC", reserved: "SC" },
  { acNo: 4, districtSlug: "mancherial", nameEn: "Mancherial", nameTe: "మంచిర్యాల", winnerEn: "Kokkirala Premsagar Rao", party: "INC" },
  { acNo: 5, districtSlug: "kumuram-bheem", nameEn: "Asifabad", nameTe: "ఆసిఫాబాద్", winnerEn: "Kova Laxmi", party: "BRS", reserved: "ST" },
  { acNo: 6, districtSlug: "nirmal", nameEn: "Khanapur", nameTe: "ఖానాపూర్", winnerEn: "Vedma Bhojju", party: "INC", reserved: "ST" },
  { acNo: 7, districtSlug: "adilabad", nameEn: "Adilabad", nameTe: "ఆదిలాబాద్", winnerEn: "Payal Shanker", party: "BJP" },
  { acNo: 8, districtSlug: "adilabad", nameEn: "Boath", nameTe: "బోథ్", winnerEn: "Anil Jadhav", party: "BRS", reserved: "ST" },
  { acNo: 9, districtSlug: "nirmal", nameEn: "Nirmal", nameTe: "నిర్మల్", winnerEn: "Alleti Maheshwar Reddy", party: "BJP" },
  { acNo: 10, districtSlug: "nirmal", nameEn: "Mudhole", nameTe: "ముధోల్", winnerEn: "Rama Rao Pawar", party: "BJP" },
  { acNo: 11, districtSlug: "nizamabad", nameEn: "Armur", nameTe: "ఆర్మూర్", winnerEn: "Paidi Rakesh Reddy", party: "BJP" },
  { acNo: 12, districtSlug: "nizamabad", nameEn: "Bodhan", nameTe: "బోధన్", winnerEn: "P. Sudarshan Reddy", party: "INC" },
  { acNo: 13, districtSlug: "kamareddy", nameEn: "Jukkal", nameTe: "జుక్కల్", winnerEn: "Thota Laxmi Kantha Rao", party: "INC", reserved: "SC" },
  { acNo: 14, districtSlug: "kamareddy", nameEn: "Banswada", nameTe: "బాన్సువాడ", winnerEn: "Pocharam Srinivas Reddy", party: "BRS" },
  { acNo: 15, districtSlug: "kamareddy", nameEn: "Yellareddy", nameTe: "ఎల్లారెడ్డి", winnerEn: "K. Madan Mohan Rao", party: "INC" },
  { acNo: 16, districtSlug: "kamareddy", nameEn: "Kamareddy", nameTe: "కామారెడ్డి", winnerEn: "Katipally Venkata Ramana Reddy", party: "BJP" },
  { acNo: 17, districtSlug: "nizamabad", nameEn: "Nizamabad Urban", nameTe: "నిజామాబాద్ అర్బన్", winnerEn: "Dhanpal Suryanarayana Gupta", party: "BJP" },
  { acNo: 18, districtSlug: "nizamabad", nameEn: "Nizamabad Rural", nameTe: "నిజామాబాద్ రూరల్", winnerEn: "Rekulapally Bhoopathi Reddy", party: "INC" },
  { acNo: 19, districtSlug: "nizamabad", nameEn: "Balkonda", nameTe: "బాల్కొండ", winnerEn: "Vemula Prashanth Reddy", party: "BRS" },
  { acNo: 20, districtSlug: "jagtial", nameEn: "Koratla", nameTe: "కోరుట్ల", winnerEn: "Kalvakuntla Sanjay", party: "BRS" },
  { acNo: 21, districtSlug: "jagtial", nameEn: "Jagtial", nameTe: "జగిత్యాల", winnerEn: "M. Sanjay Kumar", party: "BRS" },
  { acNo: 22, districtSlug: "jagtial", nameEn: "Dharmapuri", nameTe: "ధర్మపురి", winnerEn: "Adluri Laxman Kumar", party: "INC", reserved: "SC" },
  { acNo: 23, districtSlug: "peddapalli", nameEn: "Ramagundam", nameTe: "రామగుండం", winnerEn: "Makkan Singh Raj Thakur", party: "INC" },
  { acNo: 24, districtSlug: "peddapalli", nameEn: "Manthani", nameTe: "మంథని", winnerEn: "Duddilla Sridhar Babu", party: "INC" },
  { acNo: 25, districtSlug: "peddapalli", nameEn: "Peddapalle", nameTe: "పెద్దపల్లి", winnerEn: "Chinthakunta Vijaya Ramana Rao", party: "INC" },
  { acNo: 26, districtSlug: "karimnagar", nameEn: "Karimnagar", nameTe: "కరీంనగర్", winnerEn: "Gangula Kamalakar", party: "BRS" },
  { acNo: 27, districtSlug: "karimnagar", nameEn: "Choppadandi", nameTe: "చొప్పదండి", winnerEn: "Medipally Sathyam", party: "INC", reserved: "SC" },
  { acNo: 28, districtSlug: "rajanna-sircilla", nameEn: "Vemulawada", nameTe: "వేములవాడ", winnerEn: "Aadi Srinivas", party: "INC" },
  { acNo: 29, districtSlug: "rajanna-sircilla", nameEn: "Sircilla", nameTe: "సిరిసిల్ల", winnerEn: "K. T. Rama Rao (KTR)", party: "BRS" },
  { acNo: 30, districtSlug: "karimnagar", nameEn: "Manakondur", nameTe: "మానకొండూరు", winnerEn: "Kavvampally Satyanarayana", party: "INC", reserved: "SC" },
  { acNo: 31, districtSlug: "karimnagar", nameEn: "Huzurabad", nameTe: "హుజురాబాద్", winnerEn: "Padi Kaushik Reddy", party: "BRS" },
  { acNo: 32, districtSlug: "siddipet", nameEn: "Husnabad", nameTe: "హుస్నాబాద్", winnerEn: "Ponnam Prabhakar", party: "INC" },
  { acNo: 33, districtSlug: "siddipet", nameEn: "Siddipet", nameTe: "సిద్దిపేట", winnerEn: "T. Harish Rao", party: "BRS" },
  { acNo: 34, districtSlug: "medak", nameEn: "Medak", nameTe: "మెదక్", winnerEn: "Mynampally Rohith", party: "INC" },
  { acNo: 35, districtSlug: "sangareddy", nameEn: "Narayankhed", nameTe: "నారాయణఖేడ్", winnerEn: "Patlolla Sanjeeva Reddy", party: "INC" },
  { acNo: 36, districtSlug: "sangareddy", nameEn: "Andole", nameTe: "ఆందోల్", winnerEn: "C. Damodar Rajanarsimha", party: "INC", reserved: "SC" },
  { acNo: 37, districtSlug: "medak", nameEn: "Narsapur", nameTe: "నర్సాపూర్", winnerEn: "V. Sunitha Laxma Reddy", party: "BRS" },
  { acNo: 38, districtSlug: "sangareddy", nameEn: "Zahirabad", nameTe: "జహీరాబాద్", winnerEn: "Koninty Manik Rao", party: "BRS", reserved: "SC" },
  { acNo: 39, districtSlug: "sangareddy", nameEn: "Sangareddy", nameTe: "సంగారెడ్డి", winnerEn: "Chinta Prabhakar", party: "BRS" },
  { acNo: 40, districtSlug: "sangareddy", nameEn: "Patancheru", nameTe: "పటాన్‌చెరు", winnerEn: "Gudem Mahipal Reddy", party: "BRS" },
  { acNo: 41, districtSlug: "siddipet", nameEn: "Dubbak", nameTe: "దుబ్బాక", winnerEn: "Kotha Prabhakar Reddy", party: "BRS" },
  { acNo: 42, districtSlug: "siddipet", nameEn: "Gajwel", nameTe: "గజ్వేల్", winnerEn: "K. Chandrashekar Rao (KCR)", party: "BRS" },
  { acNo: 43, districtSlug: "medchal-malkajgiri", nameEn: "Medchal", nameTe: "మేడ్చల్", winnerEn: "Ch. Malla Reddy", party: "BRS" },
  { acNo: 44, districtSlug: "medchal-malkajgiri", nameEn: "Malkajgiri", nameTe: "మల్కాజ్‌గిరి", winnerEn: "Marri Rajashekar Reddy", party: "BRS" },
  { acNo: 45, districtSlug: "medchal-malkajgiri", nameEn: "Quthbullapur", nameTe: "కుత్బుల్లాపూర్", winnerEn: "K. P. Vivekanand", party: "BRS" },
  { acNo: 46, districtSlug: "medchal-malkajgiri", nameEn: "Kukatpally", nameTe: "కూకట్‌పల్లి", winnerEn: "Madhavaram Krishna Rao", party: "BRS" },
  { acNo: 47, districtSlug: "medchal-malkajgiri", nameEn: "Uppal", nameTe: "ఉప్పల్", winnerEn: "Bandari Lakshma Reddy", party: "BRS" },
  { acNo: 48, districtSlug: "rangareddy", nameEn: "Ibrahimpatnam", nameTe: "ఇబ్రహీంపట్నం", winnerEn: "Malreddy Ranga Reddy", party: "INC" },
  { acNo: 49, districtSlug: "rangareddy", nameEn: "Lal Bahadur Nagar", nameTe: "ఎల్‌బీ నగర్", winnerEn: "Devireddy Sudheer Reddy", party: "BRS" },
  { acNo: 50, districtSlug: "rangareddy", nameEn: "Maheshwaram", nameTe: "మహేశ్వరం", winnerEn: "Sabitha Indra Reddy", party: "BRS" },
  { acNo: 51, districtSlug: "rangareddy", nameEn: "Rajendranagar", nameTe: "రాజేంద్రనగర్", winnerEn: "T. Prakash Goud", party: "BRS" },
  { acNo: 52, districtSlug: "rangareddy", nameEn: "Serilingampally", nameTe: "శేరిలింగంపల్లి", winnerEn: "Arekapudi Gandhi", party: "BRS" },
  { acNo: 53, districtSlug: "rangareddy", nameEn: "Chevella", nameTe: "చేవెళ్ల", winnerEn: "Kale Yadaiah", party: "BRS", reserved: "SC" },
  { acNo: 54, districtSlug: "vikarabad", nameEn: "Pargi", nameTe: "పరిగి", winnerEn: "T. Ram Mohan Reddy", party: "INC" },
  { acNo: 55, districtSlug: "vikarabad", nameEn: "Vikarabad", nameTe: "వికారాబాద్", winnerEn: "Gaddam Prasad Kumar", party: "INC", reserved: "SC" },
  { acNo: 56, districtSlug: "vikarabad", nameEn: "Tandur", nameTe: "తాండూరు", winnerEn: "Buyyani Manohar Reddy", party: "INC" },
  { acNo: 57, districtSlug: "hyderabad", nameEn: "Musheerabad", nameTe: "ముషీరాబాద్", winnerEn: "Muta Gopal", party: "BRS" },
  { acNo: 58, districtSlug: "hyderabad", nameEn: "Malakpet", nameTe: "మలక్‌పేట", winnerEn: "Ahmed Bin Abdullah Balala", party: "AIMIM" },
  { acNo: 59, districtSlug: "hyderabad", nameEn: "Amberpet", nameTe: "అంబర్‌పేట", winnerEn: "Kaleru Venkatesh", party: "BRS" },
  { acNo: 60, districtSlug: "hyderabad", nameEn: "Khairatabad", nameTe: "ఖైరతాబాద్", winnerEn: "Danam Nagender", party: "BRS" },
  { acNo: 61, districtSlug: "hyderabad", nameEn: "Jubilee Hills", nameTe: "జూబ్లీహిల్స్", winnerEn: "Maganti Gopinath", party: "BRS" },
  { acNo: 62, districtSlug: "hyderabad", nameEn: "Sanathnagar", nameTe: "సనత్‌నగర్", winnerEn: "Talasani Srinivas Yadav", party: "BRS" },
  { acNo: 63, districtSlug: "hyderabad", nameEn: "Nampally", nameTe: "నాంపల్లి", winnerEn: "Mohammad Majid Hussain", party: "AIMIM" },
  { acNo: 64, districtSlug: "hyderabad", nameEn: "Karwan", nameTe: "కార్వాన్", winnerEn: "Kausar Mohiuddin", party: "AIMIM" },
  { acNo: 65, districtSlug: "hyderabad", nameEn: "Goshamahal", nameTe: "గోషామహల్", winnerEn: "T. Raja Singh", party: "BJP" },
  { acNo: 66, districtSlug: "hyderabad", nameEn: "Charminar", nameTe: "చార్మినార్", winnerEn: "Mir Zulfeqar Ali", party: "AIMIM" },
  { acNo: 67, districtSlug: "hyderabad", nameEn: "Chandrayangutta", nameTe: "చాంద్రాయణగుట్ట", winnerEn: "Akbaruddin Owaisi", party: "AIMIM" },
  { acNo: 68, districtSlug: "hyderabad", nameEn: "Yakutpura", nameTe: "యాకుత్‌పురా", winnerEn: "Jaffer Hussain", party: "AIMIM" },
  { acNo: 69, districtSlug: "hyderabad", nameEn: "Bahadurpura", nameTe: "బహదూర్‌పురా", winnerEn: "Mohammed Mubeen", party: "AIMIM" },
  { acNo: 70, districtSlug: "hyderabad", nameEn: "Secunderabad", nameTe: "సికింద్రాబాద్", winnerEn: "T. Padma Rao Goud", party: "BRS" },
  { acNo: 71, districtSlug: "hyderabad", nameEn: "Secunderabad Cantonment", nameTe: "సికింద్రాబాద్ కంటోన్మెంట్", winnerEn: "G. Lasya Nanditha", party: "BRS", reserved: "SC" },
  { acNo: 72, districtSlug: "vikarabad", nameEn: "Kodangal", nameTe: "కొడంగల్", winnerEn: "A. Revanth Reddy", party: "INC" },
  { acNo: 73, districtSlug: "narayanpet", nameEn: "Narayanpet", nameTe: "నారాయణపేట", winnerEn: "Chittem Parnika Reddy", party: "INC" },
  { acNo: 74, districtSlug: "mahabubnagar", nameEn: "Mahbubnagar", nameTe: "మహబూబ్‌నగర్", winnerEn: "Yennam Srinivas Reddy", party: "INC" },
  { acNo: 75, districtSlug: "mahabubnagar", nameEn: "Jadcherla", nameTe: "జడ్చర్ల", winnerEn: "Janampalli Anirudh Reddy", party: "INC" },
  { acNo: 76, districtSlug: "mahabubnagar", nameEn: "Devarkadra", nameTe: "దేవరకద్ర", winnerEn: "Gavinolla Madhusudan Reddy", party: "INC" },
  { acNo: 77, districtSlug: "narayanpet", nameEn: "Makthal", nameTe: "మక్తల్", winnerEn: "Vakiti Srihari", party: "INC" },
  { acNo: 78, districtSlug: "wanaparthy", nameEn: "Wanaparthy", nameTe: "వనపర్తి", winnerEn: "Tudi Megha Reddy", party: "INC" },
  { acNo: 79, districtSlug: "jogulamba-gadwal", nameEn: "Gadwal", nameTe: "గద్వాల", winnerEn: "Bandla Krishna Mohan Reddy", party: "BRS" },
  { acNo: 80, districtSlug: "jogulamba-gadwal", nameEn: "Alampur", nameTe: "అలంపూర్", winnerEn: "Vijayudu", party: "BRS", reserved: "SC" },
  { acNo: 81, districtSlug: "nagarkurnool", nameEn: "Nagarkurnool", nameTe: "నాగర్‌కర్నూల్", winnerEn: "Dr. Kuchkulla Rajesh Reddy", party: "INC" },
  { acNo: 82, districtSlug: "nagarkurnool", nameEn: "Achampet", nameTe: "అచ్చంపేట", winnerEn: "Chikkudu Vamshi Krishna", party: "INC", reserved: "SC" },
  { acNo: 83, districtSlug: "nagarkurnool", nameEn: "Kalwakurthy", nameTe: "కల్వకుర్తి", winnerEn: "Kasireddy Narayan Reddy", party: "INC" },
  { acNo: 84, districtSlug: "rangareddy", nameEn: "Shadnagar", nameTe: "షాద్‌నగర్", winnerEn: "K. Shankaraiah", party: "INC" },
  { acNo: 85, districtSlug: "nagarkurnool", nameEn: "Kollapur", nameTe: "కొల్లాపూర్", winnerEn: "Jupally Krishna Rao", party: "INC" },
  { acNo: 86, districtSlug: "nalgonda", nameEn: "Devarakonda", nameTe: "దేవరకొండ", winnerEn: "Balu Naik Nenavath", party: "INC", reserved: "ST" },
  { acNo: 87, districtSlug: "nalgonda", nameEn: "Nagarjuna Sagar", nameTe: "నాగార్జున సాగర్", winnerEn: "Kunduru Jayaveer", party: "INC" },
  { acNo: 88, districtSlug: "nalgonda", nameEn: "Miryalaguda", nameTe: "మిర్యాలగూడ", winnerEn: "Bathula Laxma Reddy", party: "INC" },
  { acNo: 89, districtSlug: "suryapet", nameEn: "Huzurnagar", nameTe: "హుజూర్‌నగర్", winnerEn: "N. Uttam Kumar Reddy", party: "INC" },
  { acNo: 90, districtSlug: "suryapet", nameEn: "Kodad", nameTe: "కోదాడ", winnerEn: "N. Padmavathi Reddy", party: "INC" },
  { acNo: 91, districtSlug: "suryapet", nameEn: "Suryapet", nameTe: "సూర్యాపేట", winnerEn: "Guntakandla Jagadish Reddy", party: "BRS" },
  { acNo: 92, districtSlug: "nalgonda", nameEn: "Nalgonda", nameTe: "నల్గొండ", winnerEn: "Komatireddy Venkat Reddy", party: "INC" },
  { acNo: 93, districtSlug: "nalgonda", nameEn: "Munugode", nameTe: "మునుగోడు", winnerEn: "Komatireddy Raj Gopal Reddy", party: "INC" },
  { acNo: 94, districtSlug: "yadadri-bhuvanagiri", nameEn: "Bhongir", nameTe: "భువనగిరి", winnerEn: "Kumbham Anil Kumar Reddy", party: "INC" },
  { acNo: 95, districtSlug: "nalgonda", nameEn: "Nakrekal", nameTe: "నకిరేకల్", winnerEn: "Vemula Veeresham", party: "INC", reserved: "SC" },
  { acNo: 96, districtSlug: "suryapet", nameEn: "Thungathurthi", nameTe: "తుంగతుర్తి", winnerEn: "Mandula Samel", party: "INC", reserved: "SC" },
  { acNo: 97, districtSlug: "yadadri-bhuvanagiri", nameEn: "Alair", nameTe: "ఆలేరు", winnerEn: "Beerla Ilaiah", party: "INC" },
  { acNo: 98, districtSlug: "jangaon", nameEn: "Jangaon", nameTe: "జనగామ", winnerEn: "Palla Rajeshwar Reddy", party: "BRS" },
  { acNo: 99, districtSlug: "jangaon", nameEn: "Station Ghanpur", nameTe: "స్టేషన్ ఘన్‌పూర్", winnerEn: "Kadiyam Srihari", party: "BRS", reserved: "SC" },
  { acNo: 100, districtSlug: "jangaon", nameEn: "Palakurthi", nameTe: "పాలకుర్తి", winnerEn: "Mamidala Yashaswini Reddy", party: "INC" },
  { acNo: 101, districtSlug: "mahabubabad", nameEn: "Dornakal", nameTe: "డోర్నకల్", winnerEn: "Jatoth Ram Chander Naik", party: "INC", reserved: "ST" },
  { acNo: 102, districtSlug: "mahabubabad", nameEn: "Mahabubabad", nameTe: "మహబూబాబాద్", winnerEn: "Dr. Murali Naik Bhukya", party: "INC", reserved: "ST" },
  { acNo: 103, districtSlug: "warangal", nameEn: "Narsampet", nameTe: "నర్సంపేట", winnerEn: "Donthi Madhava Reddy", party: "INC" },
  { acNo: 104, districtSlug: "hanumakonda", nameEn: "Parkal", nameTe: "పరకాల", winnerEn: "Revuri Prakash Reddy", party: "INC" },
  { acNo: 105, districtSlug: "hanumakonda", nameEn: "Warangal West", nameTe: "వరంగల్ వెస్ట్", winnerEn: "Naini Rajender Reddy", party: "INC" },
  { acNo: 106, districtSlug: "warangal", nameEn: "Warangal East", nameTe: "వరంగల్ ఈస్ట్", winnerEn: "Konda Surekha", party: "INC" },
  { acNo: 107, districtSlug: "warangal", nameEn: "Wardhannapet", nameTe: "వర్ధన్నపేట", winnerEn: "K. R. Nagaraj", party: "INC", reserved: "SC" },
  { acNo: 108, districtSlug: "jayashankar-bhupalpally", nameEn: "Bhupalpalle", nameTe: "భూపాలపల్లి", winnerEn: "Gandra Satyanarayana Rao", party: "INC" },
  { acNo: 109, districtSlug: "mulugu", nameEn: "Mulug", nameTe: "ములుగు", winnerEn: "Dansari Anasuya (Seethakka)", party: "INC", reserved: "ST" },
  { acNo: 110, districtSlug: "bhadradri-kothagudem", nameEn: "Pinapaka", nameTe: "పినపాక", winnerEn: "Payam Venkateswarlu", party: "INC", reserved: "ST" },
  { acNo: 111, districtSlug: "bhadradri-kothagudem", nameEn: "Yellandu", nameTe: "ఇల్లందు", winnerEn: "Koram Kanakaiah", party: "INC", reserved: "ST" },
  { acNo: 112, districtSlug: "khammam", nameEn: "Khammam", nameTe: "ఖమ్మం", winnerEn: "Tummala Nageswara Rao", party: "INC" },
  { acNo: 113, districtSlug: "khammam", nameEn: "Palair", nameTe: "పాలేరు", winnerEn: "Ponguleti Srinivasa Reddy", party: "INC" },
  { acNo: 114, districtSlug: "khammam", nameEn: "Madhira", nameTe: "మధిర", winnerEn: "Mallu Bhatti Vikramarka", party: "INC", reserved: "SC" },
  { acNo: 115, districtSlug: "khammam", nameEn: "Wyra", nameTe: "వైరా", winnerEn: "Ramdas Maloth", party: "INC", reserved: "ST" },
  { acNo: 116, districtSlug: "khammam", nameEn: "Sathupalle", nameTe: "సత్తుపల్లి", winnerEn: "Matta Ragamayee", party: "INC", reserved: "SC" },
  { acNo: 117, districtSlug: "bhadradri-kothagudem", nameEn: "Kothagudem", nameTe: "కొత్తగూడెం", winnerEn: "Kunamneni Sambasiva Rao", party: "CPI" },
  { acNo: 118, districtSlug: "bhadradri-kothagudem", nameEn: "Aswaraopeta", nameTe: "అశ్వారావుపేట", winnerEn: "Jare Adinarayana", party: "INC", reserved: "ST" },
  { acNo: 119, districtSlug: "bhadradri-kothagudem", nameEn: "Bhadrachalam", nameTe: "భద్రాచలం", winnerEn: "Tellam Venkata Rao", party: "BRS", reserved: "ST" },
];

export const TG_LOKSABHA_17: TgLokSabhaSeat[] = [
  { lsNo: 1, nameEn: "Adilabad", nameTe: "ఆదిలాబాద్", winnerEn: "Godam Nagesh", party: "BJP", margin: 90652, reserved: "ST" },
  { lsNo: 2, nameEn: "Peddapalli", nameTe: "పెద్దపల్లి", winnerEn: "Vamsi Krishna Gaddam", party: "INC", margin: 131364, reserved: "SC" },
  { lsNo: 3, nameEn: "Karimnagar", nameTe: "కరీంనగర్", winnerEn: "Bandi Sanjay Kumar", party: "BJP", margin: 225209 },
  { lsNo: 4, nameEn: "Nizamabad", nameTe: "నిజామాబాద్", winnerEn: "Arvind Dharmapuri", party: "BJP", margin: 109241 },
  { lsNo: 5, nameEn: "Zahirabad", nameTe: "జహీరాబాద్", winnerEn: "Suresh Kumar Shetkar", party: "INC", margin: 46188 },
  { lsNo: 6, nameEn: "Medak", nameTe: "మెదక్", winnerEn: "M. Raghunandan Rao", party: "BJP", margin: 39139 },
  { lsNo: 7, nameEn: "Malkajgiri", nameTe: "మల్కాజ్‌గిరి", winnerEn: "Eatala Rajender", party: "BJP", margin: 391475 },
  { lsNo: 8, nameEn: "Secunderabad", nameTe: "సికింద్రాబాద్", winnerEn: "G. Kishan Reddy", party: "BJP", margin: 49944 },
  { lsNo: 9, nameEn: "Hyderabad", nameTe: "హైదరాబాద్", winnerEn: "Asaduddin Owaisi", party: "AIMIM", margin: 338087 },
  { lsNo: 10, nameEn: "Chevella", nameTe: "చేవెళ్ల", winnerEn: "Konda Vishweshwar Reddy", party: "BJP", margin: 172897 },
  { lsNo: 11, nameEn: "Mahabubnagar", nameTe: "మహబూబ్‌నగర్", winnerEn: "D. K. Aruna", party: "BJP", margin: 4500 },
  { lsNo: 12, nameEn: "Nagarkurnool", nameTe: "నాగర్‌కర్నూల్", winnerEn: "Mallu Ravi", party: "INC", margin: 94414, reserved: "SC" },
  { lsNo: 13, nameEn: "Nalgonda", nameTe: "నల్గొండ", winnerEn: "Kunduru Raghuveer", party: "INC", margin: 559905 },
  { lsNo: 14, nameEn: "Bhongir", nameTe: "భువనగిరి", winnerEn: "Chamala Kiran Kumar Reddy", party: "INC", margin: 222170 },
  { lsNo: 15, nameEn: "Warangal", nameTe: "వరంగల్", winnerEn: "Kadiyam Kavya", party: "INC", margin: 220339, reserved: "SC" },
  { lsNo: 16, nameEn: "Mahabubabad", nameTe: "మహబూబాబాద్", winnerEn: "Balram Naik Porika", party: "INC", margin: 349165, reserved: "ST" },
  { lsNo: 17, nameEn: "Khammam", nameTe: "ఖమ్మం", winnerEn: "Ramasahayam Raghuram Reddy", party: "INC", margin: 467847 },
];
