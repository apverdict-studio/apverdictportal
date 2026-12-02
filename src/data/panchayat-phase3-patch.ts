/**
 * Verified Phase 3 (Dec 2, 2026) Sarpanch winners keyed by exact "districtSlug|mandalSlug|normVillageTe"
 * so identically named villages in different mandals never collide.
 * NOT CURRENTLY DISPLAYED: these were overlaid on the apelectionresults.com gp.json feed, which was dropped
 * (2026-12-02). Kept as data for whichever village source replaces it.
 * Optional 3rd element is the status to apply; omitted = "unopposed".
 * Entries with "won" were added from the ETV Bharat Phase 3 results list (latest list: 1,082 villages, as of 2026-12-02);
 * those winner names are in English as ETV published them.
 */
import type { PartyCode } from "@/types/election";

export const PHASE3_UNANIMOUS_PATCH: Record<string, [PartyCode, string, ("won" | "unopposed")?]> = {
  "palnadu|macherla|లచ్చమ్మబావి": [
    "TDP",
    "రమావత్ దేవ్లా నాయక్"
  ],
  "palnadu|durgi|ముటుకూరు": [
    "TDP",
    "లింగ సాంబశివరావు"
  ],
  "palnadu|piduguralla|వీరాపురం": [
    "TDP",
    "పర్వతనేని శ్రీలక్ష్మి"
  ],
  "palnadu|piduguralla|తుమ్మలచెరువు": [
    "TDP",
    "షేక్ ఇమాంబీ"
  ],
  "palnadu|piduguralla|పెదఅగ్రహారం": [
    "TDP",
    "బచ్చనబోయిన ఏడుకొండలు"
  ],
  "palnadu|piduguralla|పాతగనేశునిపాడు": [
    "TDP",
    "ముద్దా అశోక్"
  ],
  "palnadu|piduguralla|పందిటివారిపాలెం": [
    "TDP",
    "ముత్యం మంగమ్మ"
  ],
  "palnadu|piduguralla|కొత్తవెల్లంపల్లి": [
    "TDP",
    "యర్రమాల మరియమ్మ"
  ],
  "palnadu|piduguralla|కోణంకి": [
    "TDP",
    "బాణావత్ సంధ్యా భాయ్"
  ],
  "palnadu|piduguralla|కరాలపాడు": [
    "TDP",
    "మద్దసాని కోటేశ్వరి"
  ],
  "palnadu|piduguralla|కామేపల్లి": [
    "TDP",
    "కొరముట్ల ఆంజనేయులు"
  ],
  "palnadu|piduguralla|జూలకల్లు": [
    "TDP",
    "నంద్యాల వెంకటేశ్వర రెడ్డి"
  ],
  "palnadu|piduguralla|జానపాడు": [
    "TDP",
    "ఉన్నం అపర్ణ"
  ],
  "palnadu|piduguralla|గుత్తికొండ": [
    "TDP",
    "ఒర్సు శివ తులసి"
  ],
  "palnadu|piduguralla|చినఅగ్రహారం": [
    "TDP",
    "మేకల రాంబాబు"
  ],
  "palnadu|piduguralla|బ్రాహ్మణపల్లి": [
    "TDP",
    "అనిల్ నాయుడు మామిళ్ళ"
  ],
  "palnadu|piduguralla|అయ్యప్పనగర్": [
    "TDP",
    "వంగా నరసింహారెడ్డి"
  ],
  "anakapalli|makavarapalem|భీమబోయినపాలెం": [
    "TDP",
    "రుత్తల వీరరత్నం"
  ],
  "anakapalli|makavarapalem|శెట్టిపాలెం": [
    "TDP",
    "అల్లు వెంకటవేణి"
  ],
  "nellore|rapur|గోనుపల్లి": [
    "TDP",
    "అశోక్ నాయుడు"
  ],
  "anakapalli|madugula|గాదిరాయి": [
    "TDP",
    "పెంటకోట భవాని"
  ],
  "bapatla|pittalavanipalem|కోడూరు": [
    "TDP",
    "షేక్ గౌసేయా కరీం"
  ],
  "bapatla|karlapalem|దామన్నవారిపాలెం": [
    "TDP",
    "మన్నెం పోతురాజు"
  ],
  "anakapalli|narsipatnam|వేములపూడి": [
    "TDP",
    "బోళెం గోపాత్రుడు"
  ],
  "vizianagaram|gurla|తెట్టంగి": [
    "TDP",
    "లక్ష్మునాయుడు"
  ],
  "anakapalli|narsipatnam|గుర్మడోరపాలెం": [
    "TDP",
    "శివ లక్ష్మి కుమారి"
  ],
  "anakapalli|narsipatnam|దుగ్గాడ": [
    "TDP",
    "నల్లబెల్లి చిట్టెమ్మ"
  ],
  "krishna|mopidevi|మోపిదేవిలంక": [
    "TDP",
    "బి. ముని కుమారి"
  ],
  "chittoor|vedurukuppam|టీకేఎంపురం": [
    "TDP",
    "విజయలక్ష్మి"
  ],
  "visakhapatnam|bheemunipatnam|లక్ష్మీపురం": [
    "TDP",
    "బోని పైడిరాజు"
  ],
  "annamayya|peddamandyam|మందలవాండ్లపల్లె": [
    "BJP",
    "మల్లయ్య"
  ],
  "annamayya|peddamandyam|కలిచెర్ల": [
    "YSRCP",
    "రాధమ్మ"
  ],
  "prakasam|voletivari-palem|వోలేటివారిపాలెం": [
    "TDP",
    "బత్తుల నాగేంద్రమ్మ"
  ],
  "krishna|guduru|తారకటూరు": [
    "JSP",
    "వెంకట నరసింహారావు"
  ],
  "krishna|guduru|లేళ్లగరువు": [
    "JSP",
    "కుంభం నాగబాబు"
  ],
  "visakhapatnam|pendurthi|సౌభాగ్యరాయపురం": [
    "JSP",
    "గొల్లవిల్లి దివాకర్"
  ],
  "chittoor|vedurukuppam|యనమమలమంద": [
    "OTH",
    "హరీష్"
  ],
  "chittoor|vedurukuppam|పెరుమాళ్లపల్లె": [
    "TDP",
    "జ్యోతమ్మ"
  ],
  "chittoor|vedurukuppam|సంతబయలు": [
    "TDP",
    "అమల"
  ],
  "chittoor|penumuru|రామకృష్ణాపురం": [
    "YSRCP",
    "మౌనిక"
  ],
  "chittoor|penumuru|మోపిరెడ్డిపల్లె": [
    "YSRCP",
    "నారాయణమ్మ"
  ],
  "chittoor|penumuru|కత్తిరెడ్డిపల్లె": [
    "TDP",
    "సుబ్రహ్మణ్యంనాయుడు"
  ],
  "chittoor|penumuru|గుంటిపల్లె": [
    "TDP",
    "శ్రీదేవి"
  ],
  "chittoor|penumuru|గుడుయానంపల్లె": [
    "TDP",
    "సురేంద్ర రెడ్డి"
  ],
  "nellore|kodavalur|బొడ్డువారిపాలెం": [
    "TDP",
    "పి.మల్లికార్జున"
  ],
  "west-godavari|bhimavaram|గొల్లవానితిప్ప": [
    "JSP",
    "కొప్పర్తి రామలక్ష్మి"
  ],
  "west-godavari|bhimavaram|గుట్లపాడు": [
    "TDP",
    "జవ్వాది గణేష్"
  ],
  "east-godavari|seethanagaram|మిర్తిపాడు": [
    "TDP",
    "వేంకటేశ్వరరావు"
  ],
  "east-godavari|seethanagaram|హండేశ్వపురం": [
    "TDP",
    "సూర్య ప్రభావతి"
  ],
  "krishna|koduru|వికొత్తపాలెం": [
    "YSRCP",
    "యలవర్తి వీర కుమారి"
  ],
  "eluru|eluru|మొండికోడు": [
    "TDP",
    "కలిదిండి రాజేశ్వరి"
  ],
  "ysr-kadapa|khajipet|తుడుమాలదిన్నె": [
    "TDP",
    "సుబ్బరత్నమ్మ"
  ],
  "ysr-kadapa|khajipet|త్రిపురవరం": [
    "TDP",
    "పాశం లక్ష్మీదేవి"
  ],
  "ysr-kadapa|khajipet|తవ్వారిపల్లి": [
    "TDP",
    "తిప్పిరెడ్డి సావిత్రమ్మ"
  ],
  "ysr-kadapa|khajipet|సన్నుపల్లి": [
    "TDP",
    "సుబ్బారెడ్డి"
  ],
  "ysr-kadapa|khajipet|రావులపల్లి": [
    "TDP",
    "దాసరి లక్ష్మీప్రసన్న"
  ],
  "ysr-kadapa|khajipet|పుల్లూరు": [
    "TDP",
    "విజయలక్ష్మి"
  ],
  "ysr-kadapa|khajipet|పాతుర్": [
    "TDP",
    "జరుగు కృష్ణయ్య"
  ],
  "ysr-kadapa|khajipet|నాగసానిపల్లి": [
    "TDP",
    "వెంకటసుబ్బయ్య"
  ],
  "ysr-kadapa|khajipet|మిడుతూరు": [
    "TDP",
    "చిత్రాల ఏసుపాదం"
  ],
  "ysr-kadapa|khajipet|కూనవారిపల్లి": [
    "TDP",
    "మొయిలకల్వ లక్ష్మీదేవి"
  ],
  "ysr-kadapa|khajipet|కొత్తపేట": [
    "TDP",
    "పోకల శ్రీనివాసులరెడ్డి"
  ],
  "ysr-kadapa|khajipet|కొమ్మలూరు": [
    "TDP",
    "రావులపల్లె శ్రీనివాసులు"
  ],
  "ysr-kadapa|khajipet|ఖాజీపేట": [
    "TDP",
    "యజ్ఞం పద్మ"
  ],
  "srikakulam|nandigam|రాధజనబొడ్డపాడు": [
    "TDP",
    "అంబల్ రమేష్"
  ],
  "srikakulam|nandigam|తెంబూరు": [
    "TDP",
    "కొల్లి వినీల"
  ],
  "srikakulam|nandigam|ఖల్లాడ": [
    "TDP",
    "నందిగాం సుజాత"
  ],
  "srikakulam|nandigam|సుభద్రపురం": [
    "TDP",
    "చంద్రశేఖరరావు"
  ],
  "srikakulam|nandigam|పెద్దతామరాపల్లి": [
    "TDP",
    "పోలాకి ఢిల్లేశ్వరరావు"
  ],
  "srikakulam|nandigam|బెజ్జిపల్లి": [
    "TDP",
    "తమిరె శ్రీలత"
  ],
  "srikakulam|nandigam|మొండ్రాయివలస": [
    "TDP",
    "పి.ఉమాపతి"
  ],
  "srikakulam|nandigam|పెద్దలవునిపల్లి": [
    "TDP",
    "పిలక విజయకుమారి"
  ],
  "srikakulam|nandigam|మర్లపాడు": [
    "TDP",
    "మద్దిలి కాంతమ్మ"
  ],
  "srikakulam|nandigam|రాంపురం": [
    "TDP",
    "పినకాన లలిత"
  ],
  "visakhapatnam|anandapuram|శిర్లపాలెం": [
    "TDP",
    "కోరాడ చిలకమ్మ"
  ],
  "srikakulam|nandigam|దేవాలభద్ర": [
    "TDP",
    "పొందల ప్రసాద్"
  ],
  "palnadu|rentachintala|తుమ్రుకోట": [
    "TDP",
    "సభగాని కోటమ్మ"
  ],
  "palnadu|rentachintala|రెంటాల": [
    "TDP",
    "చేరెడ్డి రామ లక్ష్మమ్మ"
  ],
  "palnadu|rentachintala|రెంటచింతల": [
    "TDP",
    "సుమంత్ కుమార్ రెడ్డి"
  ],
  "palnadu|rentachintala|పసర్లపాడు": [
    "TDP",
    "నల్ల బిరుదు లక్ష్మి"
  ],
  "palnadu|rentachintala|పాలవాయిగేట్": [
    "TDP",
    "కత్తి మరియమ్మ"
  ],
  "ysr-kadapa|yerraguntla|వలసపల్లి": [
    "TDP",
    "గరిశపాటి రాధ"
  ],
  "palnadu|rentachintala|మిట్టగుడిపాడు": [
    "TDP",
    "మాచవరపు సంసోన్"
  ],
  "palnadu|rentachintala|మంచికల్లు": [
    "TDP",
    "తిరుపతమ్మ"
  ],
  "ysr-kadapa|yerraguntla|తుమ్మలపల్లి": [
    "BJP",
    "బూచుపల్లి రాజేశ్వరి"
  ],
  "palnadu|rentachintala|జెట్టిపాలెం": [
    "TDP",
    "మున్నా లింగయ్య"
  ],
  "palnadu|rentachintala|గోలి": [
    "TDP",
    "కోరే నాగేశ్వరరావు"
  ],
  "ysr-kadapa|yerraguntla|తిప్పలూరు": [
    "BJP",
    "చిన్న శేషమ్మ"
  ],
  "ysr-kadapa|yerraguntla|పివెంకటాపురం": [
    "TDP",
    "బోపెం జయమ్మ"
  ],
  "ysr-kadapa|yerraguntla|పొట్లదుర్తి": [
    "TDP",
    "యాతం మల్లికార్జున"
  ],
  "ysr-kadapa|yerraguntla|పెద్దన్నపాడు": [
    "TDP",
    "వెంకటశివారెడ్డి"
  ],
  "ysr-kadapa|yerraguntla|నిడుజువ్వి": [
    "YSRCP",
    "జయారెడ్డి మూలె"
  ],
  "west-godavari|kalla|కాళ్లకూరి": [
    "TDP",
    "వెంకట రామరాజు"
  ],
  "west-godavari|kalla|పెదఅమిరం": [
    "TDP",
    "వేగేశ్న శ్రీలక్ష్మి"
  ],
  "west-godavari|kalla|కోమటిిగుంట": [
    "TDP",
    "యేసు రాజు"
  ],
  "west-godavari|kalla|కోపల్లె": [
    "TDP",
    "పి.విశ్వనాథరాజు"
  ],
  "west-godavari|kalla|జువ్వలపాలెం": [
    "TDP",
    "గోకరాజు శివ బాబు"
  ],
  "ysr-kadapa|yerraguntla|మలేపాడు": [
    "TDP",
    "చంద్రమోహన్"
  ],
  "west-godavari|kalla|ప్రాతాళ్లమెరక": [
    "TDP",
    "నెలబాలుడు"
  ],
  "west-godavari|kalla|కలవపూడి": [
    "TDP",
    "మంతెన సత్యవతి"
  ],
  "visakhapatnam|anandapuram|పందలపాక": [
    "TDP",
    "కనక మహాలక్ష్మి"
  ],
  "ysr-kadapa|yerraguntla|కలమళ్ల": [
    "TDP",
    "దంతం అరుణ"
  ],
  "ysr-kadapa|yerraguntla|కదిరివారిపల్లి": [
    "BJP",
    "కదిరి జయచంద్రారెడ్డి"
  ],
  "ysr-kadapa|yerraguntla|హనుమానగుట్టి": [
    "TDP",
    "వెంకట చంద్రమోహన్‌రెడ్డి"
  ],
  "ysr-kadapa|yerraguntla|చిన్నదండ్లూరు": [
    "BJP",
    "ఎద్దుల రమాదేవి"
  ],
  "ysr-kadapa|yerraguntla|చిర్రరాజుపల్లి": [
    "BJP",
    "కేతు సరస్వతి"
  ],
  "sri-sathya-sai|gudibanda|కరికేర": [
    "TDP",
    "చిత్తయ్య"
  ],
  "nandyal|midthur|జలకనూరు": [
    "TDP",
    "జి. శివరామిరెడ్డి"
  ],
  "nandyal|midthur|మిడుతూరు": [
    "TDP",
    "షేక్షావలి"
  ],
  "nandyal|midthur|బైరాపురం": [
    "YSRCP",
    "ముర్తుజా వలి"
  ],
  "visakhapatnam|anandapuram|ముకుందపురం": [
    "TDP",
    "దొంతల సన్యాసమ్మ"
  ],
  "visakhapatnam|anandapuram|కుసులువాడ": [
    "YSRCP",
    "దామోదరరావు"
  ],
  "kurnool|kurnool|శివరామపురం": [
    "TDP",
    "భాస్కర్"
  ],
  "kurnool|kurnool|సుంకేసుల": [
    "TDP",
    "శ్రీదేవి"
  ],
  "kurnool|kurnool|ఆర్కొంతలపాడు": [
    "TDP",
    "మహేశ్వరి"
  ],
  "kurnool|kurnool|నిడ్జూరు": [
    "TDP",
    "సుధాకర్ రెడ్డి"
  ],
  "kurnool|kurnool|ఎడురుర్": [
    "TDP",
    "శివకుమార్"
  ],
  "visakhapatnam|anandapuram|గొట్టిపల్లి": [
    "JSP",
    "తాడివాడ రమాదేవి"
  ],
  "kurnool|kurnool|బసవాపురం": [
    "TDP",
    "రాములమ్మ"
  ],
  "kurnool|c-belagal|సింగవరం": [
    "TDP",
    "చిట్టెమ్మ"
  ],
  "kurnool|c-belagal|గొల్లలదొడ్డి": [
    "TDP",
    "సుశీలమ్మ"
  ],
  "nandyal|kothapalle|వీరాపురం": [
    "YSRCP",
    "కదిరి భాగ్యమ్మ"
  ],
  "visakhapatnam|anandapuram|గంభీరం": [
    "TDP",
    "వానపల్లి ముత్యాలరావు"
  ],
  "visakhapatnam|anandapuram|బోని": [
    "TDP",
    "సురాల సత్య వరప్రసాద్"
  ],
  "vizianagaram|pusapatirega|పూసపాటిపాలెం": [
    "TDP",
    "రౌతు సరస్వతి"
  ],
  "nellore|indukurpet|రాముడుపాలెం": [
    "YSRCP",
    "ఈగ కృష్ణవేణి"
  ],
  "nellore|indukurpet|దేవిపేట": [
    "TDP",
    "తన్నీరు సరోజనమ్మ"
  ],
  "ysr-kadapa|brahmamgarimatham|ముదుమాల": [
    "TDP",
    "వెంకటరమణయ్య"
  ],
  "ysr-kadapa|brahmamgarimatham|నాగిశెట్టిపల్లి": [
    "TDP",
    "స్వామిదాసు"
  ],
  "nellore|indukurpet|నరసాపురం": [
    "TDP",
    "అమరావతి"
  ],
  "ysr-kadapa|brahmamgarimatham|రేకలకుంట": [
    "TDP",
    "పెరుగు నాగేంద్ర"
  ],
  "ysr-kadapa|brahmamgarimatham|తొట్లపల్లి": [
    "TDP",
    "కొడవకంటి ప్రవీణ్"
  ],
  "ysr-kadapa|brahmamgarimatham|సోమిరెడ్డిపల్లి": [
    "TDP",
    "ఇటుకల ప్రశాంతి"
  ],
  "nellore|indukurpet|పున్నూర్": [
    "OTH",
    "చౌటురు స్వరూప"
  ],
  "nellore|indukurpet|సోమరాజుపల్లి": [
    "TDP",
    "మగ్గం శ్రీనివాసులు"
  ],
  "nellore|indukurpet|మైపాడు": [
    "TDP",
    "పి.శ్రీనివాసులు"
  ],
  "ananthapuramu|kudair|అరవకూరు": [
    "TDP",
    "బంది నరసింహులు"
  ],
  "ysr-kadapa|rajupalem|వాసుదేవాపురం": [
    "TDP",
    "మల్లారం చెన్నకేశవులు"
  ],
  "ysr-kadapa|rajupalem|ఏరువలపాలెం": [
    "TDP",
    "మహబూబ్ షరీఫ్"
  ],
  "ysr-kadapa|rajupalem|పర్లపాడు": [
    "TDP",
    "తోట సాహితి"
  ],
  "ysr-kadapa|rajupalem|అర్కటవేముల": [
    "TDP",
    "కందుకూరి శివజ్యోతి"
  ],
  "ysr-kadapa|rajupalem|సిహెచ్కల్లియూరు": [
    "TDP",
    "గుడిసెలపల్లి పెద్దక్క"
  ],
  "west-godavari|poduru|రావిపాడు": [
    "TDP",
    "రాపాక సత్తిపండు"
  ],
  "ysr-kadapa|rajupalem|గాడేగూడూరు": [
    "TDP",
    "ఉమాకాంతరెడ్డి"
  ],
  "ysr-kadapa|rajupalem|వెంగళాయపల్లి": [
    "TDP",
    "పూడూరు విజయశ్రీ"
  ],
  "ysr-kadapa|rajupalem|తంగుటూరు": [
    "TDP",
    "నడిపి సుబ్బరాయుడు"
  ],
  "krishna|pedana|చేవెండ్ర": [
    "JSP",
    "బొప్పన సంధ్య రాణి"
  ],
  "west-godavari|akividu|దుంపగడప": [
    "TDP",
    "పిన్నమరాజు పద్మ"
  ],
  "west-godavari|akividu|చెరుకుమిల్లి": [
    "TDP",
    "మంతెన సత్యవతి"
  ],
  "west-godavari|poduru|మట్టపర్రు": [
    "TDP",
    "ఉమా సురేశ్వరి"
  ],
  "west-godavari|akividu|తరటావ": [
    "TDP",
    "గంగుల విజయలక్ష్మి"
  ],
  "west-godavari|akividu|మందపాడు": [
    "TDP",
    "కట్ట శివగంగ"
  ],
  "prakasam|tarlupadu|తుమ్మలచెరువు": [
    "TDP",
    "మద్దిగుంట్ల కాశయ్య"
  ],
  "palnadu|durgi|నెహ్రూనగర్తండా": [
    "TDP",
    "నాగరాజు నాయక్"
  ],
  "palnadu|durgi|ఓబులేశునిపల్లి": [
    "TDP",
    "రావిపాటి పుల్లయ్య"
  ],
  "palnadu|durgi|పోలిపల్లి": [
    "TDP",
    "ముత్తినేని ధనలక్ష్మి"
  ],
  "palnadu|durgi|రాజానగర్": [
    "TDP",
    "భూక్యా నాగమణి"
  ],
  "palnadu|durgi|శ్యామరాజుపురం": [
    "TDP",
    "బట్టు శ్రీను"
  ],
  "palnadu|durgi|తెరాల": [
    "TDP",
    "అంకిపల్లి ఎలీషా బాబు"
  ],
  "palnadu|durgi|కంచరగుంట": [
    "TDP",
    "వంకమల్ల వెంకట్రావమ్మ"
  ],
  "palnadu|durgi|కాకిరాల": [
    "TDP",
    "పోలేపల్లి అచ్చయ్య"
  ],
  "palnadu|durgi|జంగమహేశ్వరపాడు": [
    "TDP",
    "కంచెర్ల నాగలక్ష్మి"
  ],
  "palnadu|durgi|దుర్గి": [
    "TDP",
    "శెట్టిపల్లి సీతమ్మ"
  ],
  "palnadu|durgi|ధర్మవరం": [
    "TDP",
    "నాగెండ్ల మేరమ్మ"
  ],
  "palnadu|durgi|ఆత్మకూరు": [
    "TDP",
    "బృంగ ఆదెమ్మ"
  ],
  "eluru|agiripalli|కొత్తఈదర": [
    "TDP",
    "బెక్కం సుహాసిని"
  ],
  "palnadu|durgi|అడిగొప్పుల": [
    "TDP",
    "నలబోతు పద్మావతి"
  ],
  "srikakulam|polaki|పల్లిపేట": [
    "TDP",
    "టి.రామకృష్ణ"
  ],
  "chittoor|gangadhara-nellore|వేపంజరి": [
    "TDP",
    "రేణుక"
  ],
  "chittoor|gangadhara-nellore|పచ్చిగుంట": [
    "TDP",
    "మారకొండయ్య"
  ],
  "chittoor|gangadhara-nellore|బంగారెడ్డిపల్లె": [
    "OTH",
    "మునసామిరెడ్డి"
  ],
  "chittoor|gangadhara-nellore|నందనూరు": [
    "TDP",
    "రామ్మూర్తి నాయుడు"
  ],
  "chittoor|srirangarajapuram|కటికపల్లె": [
    "TDP",
    "కుమారి"
  ],
  "chittoor|srirangarajapuram|చిల్లమాకులపల్లె": [
    "YSRCP",
    "మునిరత్నంరెడ్డి"
  ],
  "vizianagaram|merakamudidam|గాదెలమర్రివలస": [
    "TDP",
    "బి.శ్రీనివాస దొర"
  ],
  "eluru|eluru|మాదేపల్లి": [
    "TDP",
    "పైడిపాటి జ్యోతి"
  ],
  "vizianagaram|merakamudidam|చినబంటుపల్లి": [
    "TDP",
    "కోట్ల అరుణకుమారి"
  ],
  "vizianagaram|merakamudidam|సోమలింగాపురం": [
    "TDP",
    "సూర్యనారాయణమ్మ"
  ],
  "kurnool|veldurthi|పుల్లగుమ్మి": [
    "TDP",
    "మూరసాని లక్ష్మమ్మ"
  ],
  "kurnool|veldurthi|చెరుకులపాడు": [
    "YSRCP",
    "శకుంతలమ్మ"
  ],
  "kurnool|veldurthi|బొమ్మిరెడ్డిపల్లి": [
    "TDP",
    "ఈగల శ్రీనివాసులు"
  ],
  "ananthapuramu|uravakonda|అమిడాల": [
    "TDP",
    "టి.శారదమ్మ"
  ],
  "kurnool|veldurthi|అల్లుగుండు": [
    "TDP",
    "బాల మద్దయ్య"
  ],
  "ananthapuramu|uravakonda|రాకెట్ల": [
    "YSRCP",
    "కే రాజప్ప"
  ],
  "prakasam|markapur|పెదనాగులవరం": [
    "TDP",
    "తురక రమణ"
  ],
  "ananthapuramu|uravakonda|పెద్దకౌకుంట్ల": [
    "TDP",
    "బి సంజీవ రాయుడు"
  ],
  "ananthapuramu|uravakonda|నెరిమెట్ల": [
    "TDP",
    "ఆర్.ప్రమీలమ్మ"
  ],
  "prakasam|markapur|నికరంపల్లి": [
    "TDP",
    "వెంకట రామిరెడ్డి"
  ],
  "prakasam|linga-samudram|ఎర్రరెడ్డిపాలెం": [
    "TDP",
    "లక్ష్మీరాజ్యం"
  ],
  "krishna|ghantasala|తాడేపల్లి": [
    "TDP",
    "కొండేటి శేఖర్‌బాబు"
  ],
  "prakasam|linga-samudram|వీరరాఘవునికోట": [
    "TDP",
    "కొండపనాయుడు"
  ],
  "prakasam|linga-samudram|పెంట్రాల": [
    "TDP",
    "కిలారి జయమ్మ"
  ],
  "prakasam|linga-samudram|చినపవని": [
    "TDP",
    "సోంపల్లి శిరీష"
  ],
  "krishna|ghantasala|కొత్తపల్లి": [
    "TDP",
    "బి.వాణి"
  ],
  "krishna|ghantasala|దేవరకోట": [
    "TDP",
    "పి.నాగలక్ష్మి"
  ],
  "prakasam|markapur|గోగులదిన్నె": [
    "TDP",
    "వెంకట లక్ష్మమ్మ"
  ],
  "sri-sathya-sai|madakasira|కెగుండమాల": [
    "TDP",
    "తిమ్మరాజునాయక్"
  ],
  "vizianagaram|denkada|పినతాడివాడ": [
    "TDP",
    "పల్లె సుజాత"
  ],
  "prakasam|markapur|బొందలపాడు": [
    "TDP",
    "ఎ.ఎస్‌.కోనమ్మ"
  ],
  "prakasam|markapur|బోడపాడు": [
    "TDP",
    "రాగోల మల్లేశ్వరి"
  ],
  "ananthapuramu|tadipatri|గన్నెవారిపల్లి": [
    "TDP",
    "సుష్మ శ్రీ"
  ],
  "ananthapuramu|tadipatri|ఎర్రగుంటపల్లి": [
    "TDP",
    "ప్రమీలమ్మ"
  ],
  "ananthapuramu|tadipatri|వెంకటరెడ్డిపల్లి": [
    "TDP",
    "పుంజు అరుణ"
  ],
  "vizianagaram|denkada|మోపాడ": [
    "TDP",
    "విజయ్ కుమార్"
  ],
  "ananthapuramu|tadipatri|వెలమకూరు": [
    "TDP",
    "తలారి ఓబయ్య"
  ],
  "ananthapuramu|tadipatri|వీరాపురం": [
    "TDP",
    "సువర్ణ"
  ],
  "ananthapuramu|tadipatri|వంగనూరు": [
    "TDP",
    "మాండ్ల అనిల్"
  ],
  "ananthapuramu|tadipatri|ఊరిచింతల": [
    "TDP",
    "హేమంత్ కుమార్ రెడ్డి"
  ],
  "ananthapuramu|tadipatri|తేరన్నపల్లి": [
    "TDP",
    "కూరపాటి లక్ష్మీదేవి"
  ],
  "ananthapuramu|tadipatri|సజ్జలదిన్నె": [
    "TDP",
    "మల్లేశ్వరి"
  ],
  "ananthapuramu|tadipatri|రావివెంకటంపల్లి": [
    "TDP",
    "విజయ్ కుమార్"
  ],
  "ananthapuramu|tadipatri|పెద్దపొలమాడ": [
    "TDP",
    "సౌజన్య"
  ],
  "ananthapuramu|tadipatri|కొండెపల్లి": [
    "TDP",
    "మాదినేని లోకేశ్వరనాయుడు"
  ],
  "ananthapuramu|tadipatri|కోమలి": [
    "TDP",
    "సుంకర నాగేంద్ర"
  ],
  "ysr-kadapa|mydukur|తిప్పిరెడ్డిపల్లి": [
    "TDP",
    "పోతురాజు సుబ్బమ్మ"
  ],
  "ananthapuramu|beluguppa|రామనెపల్లి": [
    "TDP",
    "వరలక్ష్మి"
  ],
  "ysr-kadapa|mydukur|శివపురం": [
    "TDP",
    "గరెళ్ల విజయలక్ష్మి"
  ],
  "ananthapuramu|tadipatri|కావేటిసముద్రం": [
    "TDP",
    "మిద్దె అనురాధ"
  ],
  "ysr-kadapa|mydukur|మిట్టమనిపల్లి": [
    "TDP",
    "అరికోటం పెద్ద ఓబులేసు"
  ],
  "ysr-kadapa|mydukur|దయన్ఖాన్పల్లి": [
    "TDP",
    "పుల్లూరు నాగరాజు"
  ],
  "ysr-kadapa|mydukur|అదిరెడ్డిపల్లి": [
    "TDP",
    "కాలవ చిన్నగురప్ప"
  ],
  "vizianagaram|denkada|గంట్లాం": [
    "JSP",
    "యాగాటి సునీత"
  ],
  "ysr-kadapa|mydukur|పాప్పనపల్లి": [
    "TDP",
    "నేరెళ్ల చిన్నరాముుడు"
  ],
  "vizianagaram|denkada|డితాళ్లవలస": [
    "TDP",
    "అట్టాడ గీత"
  ],
  "ysr-kadapa|mydukur|తువ్వపల్లి": [
    "TDP",
    "చెడమల రవణయ్య"
  ],
  "ysr-kadapa|mydukur|వొనిపెంట": [
    "TDP",
    "షాహిదాభాను"
  ],
  "prakasam|tripuranthakam|డివిఎన్కాలనీ": [
    "TDP",
    "బాల చెన్నయ్య"
  ],
  "ananthapuramu|beluguppa|బెలుగుప్ప": [
    "TDP",
    "తిప్పయ్య"
  ],
  "ananthapuramu|beluguppa|నక్కలపల్లి": [
    "TDP",
    "అఖిల"
  ],
  "prakasam|tripuranthakam|సోమేపల్లి": [
    "JSP",
    "గుండారపు శ్రీను"
  ],
  "ntr|tiruvuru|ముష్టికుంట్ల": [
    "TDP",
    "గద్దె సంధ్య"
  ],
  "prakasam|tripuranthakam|మేడపి": [
    "TDP",
    "గుర్రం సునీల్"
  ],
  "prakasam|tripuranthakam|లేళ్లపల్లి": [
    "TDP",
    "దార్ల పెద్ద శ్యాంబాబు"
  ],
  "ntr|tiruvuru|కొత్తూరు": [
    "TDP",
    "శీలం మల్లారెడ్డి"
  ],
  "prakasam|tripuranthakam|కెఅన్నసముద్రం": [
    "TDP",
    "అంకారావు"
  ],
  "prakasam|tripuranthakam|కంకణాలపల్లి": [
    "TDP",
    "బైలడుగు కోటమ్మ"
  ],
  "krishna|nagayalanka|తలగడదీవి": [
    "YSRCP",
    "నందిగం లక్ష్మి"
  ],
  "prakasam|tripuranthakam|ఎండూరివారిపాలెం": [
    "TDP",
    "ఎస్. వెంకటేశ్వర్లు"
  ],
  "krishna|nagayalanka|కమ్మనమోలు": [
    "TDP",
    "కోనేటి స్వాములు"
  ],
  "krishna|nagayalanka|గుల్లలమోద": [
    "TDP",
    "కొక్కిలిగడ్డ నాగరాజు"
  ],
  "ysr-kadapa|kondapuram|చామలూరు": [
    "BJP",
    "పెద్ద ఓబన్న"
  ],
  "krishna|challapalli|ఆముదాలలంక": [
    "OTH",
    "పొన్నమల రత్నకుమారి"
  ],
  "ysr-kadapa|kondapuram|ఎర్రగుడి": [
    "TDP",
    "ఎర్రగుడి నీలావతి"
  ],
  "ysr-kadapa|kondapuram|యనమలచింతల": [
    "TDP",
    "రాజేశ్వరి తొడిమల"
  ],
  "ysr-kadapa|kondapuram|వెంకయ్యకాల్వ": [
    "TDP",
    "రమేష్ నాయుడు"
  ],
  "ysr-kadapa|kondapuram|తాళ్లప్రొద్దుటూరు": [
    "TDP",
    "విష్ణుప్రసాద్ దేవరింటి"
  ],
  "ysr-kadapa|kondapuram|ఎస్తిమ్మాపురం": [
    "TDP",
    "చీమల బాలనర్సమ్మ"
  ],
  "ysr-kadapa|kondapuram|సంకేపల్లి": [
    "TDP",
    "సుదర్శన్ నాయుడు"
  ],
  "visakhapatnam|padmanabham|రెడ్డిపల్లిఅగ్రహారం": [
    "TDP",
    "అప్పలరాజు"
  ],
  "ysr-kadapa|kondapuram|రేగడిపల్లి": [
    "TDP",
    "రఘువీరానాయుడు"
  ],
  "krishna|nagayalanka|నాలి": [
    "TDP",
    "చింతా లక్ష్మీ దేవి"
  ],
  "ysr-kadapa|kondapuram|పొట్టిపాడు": [
    "TDP",
    "రవణమ్మ చింతా"
  ],
  "krishna|bantumilli|రామవరపుమోడి": [
    "TDP",
    "లేళ్ళ రమ్య"
  ],
  "ysr-kadapa|kondapuram|ఓబన్నపేట": [
    "TDP",
    "రామాంజనమ్మ"
  ],
  "krishna|bantumilli|నాగేశ్వరరావుపేట": [
    "TDP",
    "కాగిత కుమార స్వామి"
  ],
  "ysr-kadapa|kondapuram|నేదరపేట": [
    "TDP",
    "సావిత్రి అమ్మేపల్లి"
  ],
  "krishna|bantumilli|మల్లేశ్వరం": [
    "TDP",
    "చెన్ను లక్ష్మి"
  ],
  "krishna|bantumilli|కంచడం": [
    "OTH",
    "నక్క పార్వతి"
  ],
  "ysr-kadapa|kondapuram|ముచుమర్రి": [
    "TDP",
    "ఆదినారాయణ"
  ],
  "ysr-kadapa|kondapuram|లావనూరు": [
    "TDP",
    "రామాంజులమ్మ"
  ],
  "visakhapatnam|padmanabham|పాండ్రంగి": [
    "TDP",
    "కె.రామరాజు"
  ],
  "ysr-kadapa|kondapuram|కెరామిరెడ్డిపల్లి": [
    "BJP",
    "వేల్పుల లత"
  ],
  "ysr-kadapa|kondapuram|కొండాపురం": [
    "TDP",
    "చౌడం సునీల్"
  ],
  "ysr-kadapa|kondapuram|కోనవారిపల్లి": [
    "TDP",
    "వెంకటకృష్ణారెడ్డి"
  ],
  "ysr-kadapa|kondapuram|దొబ్బుడుపల్లి": [
    "TDP",
    "పోతూరు వనజ"
  ],
  "ysr-kadapa|kondapuram|బురుజుపల్లి": [
    "BJP",
    "పీట్ల గంగాదేవి"
  ],
  "ysr-kadapa|jammalamadugu|గొరిగనూరు": [
    "TDP",
    "కుళ్లు భవాని"
  ],
  "ysr-kadapa|kondapuram|బికొట్టలపల్లి": [
    "TDP",
    "బేబీరాణి ఆదిరెడ్డి"
  ],
  "ysr-kadapa|kondapuram|బెడుదూరు": [
    "TDP",
    "రామాంజనేయులు"
  ],
  "ysr-kadapa|kondapuram|అనంతపురం": [
    "TDP",
    "వెంకటరామచంద్రారెడ్డి"
  ],
  "ysr-kadapa|jammalamadugu|పెద్దదండ్లూరు": [
    "BJP",
    "రాగి ఈశ్వరయ్య"
  ],
  "ysr-kadapa|khajipet|దుంపలగట్టు": [
    "TDP",
    "పసల పెద్దసుబ్బమ్మ"
  ],
  "ysr-kadapa|jammalamadugu|ధర్మాపురం": [
    "BJP",
    "వెంకటరమణ"
  ],
  "ysr-kadapa|jammalamadugu|గూడెంచెరువు": [
    "BJP",
    "వెంకట సురేష్‌కుమార్"
  ],
  "ysr-kadapa|khajipet|చెన్నముక్కపల్లి": [
    "TDP",
    "తవ్వా సౌజన్య"
  ],
  "ysr-kadapa|jammalamadugu|పిబొమ్మేపల్లి": [
    "BJP",
    "ఉమాదేవి"
  ],
  "ysr-kadapa|khajipet|చెమ్ముల్లపల్లి": [
    "TDP",
    "బుక్కన సుబ్బరాయుడు"
  ],
  "ysr-kadapa|jammalamadugu|గండికొోట": [
    "BJP",
    "నీలి శివమౌనిక"
  ],
  "ysr-kadapa|jammalamadugu|దేవగుడి": [
    "BJP",
    "రాజేష్ కుమార్"
  ],
  "ysr-kadapa|khajipet|భూమాయపల్లి": [
    "TDP",
    "జి.అనురాధ"
  ],
  "ysr-kadapa|khajipet|అప్పనపల్లి": [
    "TDP",
    "రమణమ్మ కొరముట్ల"
  ],
  "ysr-kadapa|jammalamadugu|శేషారెడ్డిపల్లి": [
    "TDP",
    "భూమిరెడ్డి ప్రసాద్‌రెడ్డి"
  ],
  "ysr-kadapa|jammalamadugu|పిసుగుమంచిపల్లి": [
    "TDP",
    "భీమచర్ల వినోద"
  ],
  "ysr-kadapa|khajipet|ఆంజనేయకొట్టాలు": [
    "TDP",
    "బిజ్జం నాగస్వర్ణలత"
  ],
  "ysr-kadapa|jammalamadugu|ఎస్ఉప్పలపాడు": [
    "TDP",
    "జీవమణి వెంకటయ్య"
  ],
  "ysr-kadapa|jammalamadugu|మొరగుడి": [
    "TDP",
    "చౌడం వెంకటలక్ష్మి"
  ],
  "ysr-kadapa|jammalamadugu|పొన్నతోట": [
    "TDP",
    "వెంకటలక్ష్మమ్మ"
  ],
  "ysr-kadapa|jammalamadugu|అంబావరం": [
    "TDP",
    "వెంకటగోపాల్"
  ],
  "ysr-kadapa|duvvur|జిల్లేళ్ల": [
    "TDP",
    "గంగుల కళావతి"
  ],
  "ysr-kadapa|duvvur|వెంకుపల్లి": [
    "TDP",
    "సుబ్బారాయుడు"
  ],
  "ysr-kadapa|duvvur|టిసల్లబసయపల్లి": [
    "YSRCP",
    "కె. నాగయ్య"
  ],
  "visakhapatnam|padmanabham|చెరికండం": [
    "TDP",
    "వాడపల్లి రేణుక"
  ],
  "visakhapatnam|padmanabham|బీఆర్తాళ్లవలస": [
    "TDP",
    "చందక గౌతమి"
  ],
  "ysr-kadapa|duvvur|సంజీవరెడ్డిపల్లి": [
    "YSRCP",
    "వీరభద్రారెడ్డి"
  ],
  "ysr-kadapa|duvvur|పెద్దజొన్నవరం": [
    "TDP",
    "వెంకటేశ్వరరెడ్డి"
  ],
  "guntur|pedanandipadu|గోగులమూడి": [
    "TDP",
    "వేజెండ్ల లక్ష్మి"
  ],
  "ysr-kadapa|duvvur|నారాయణపల్లి": [
    "TDP",
    "ఏరువ లక్ష్మీదేవి"
  ],
  "guntur|pedanandipadu|పుసులూరు": [
    "TDP",
    "రాపూరి చెంచులక్ష్మి"
  ],
  "ananthapuramu|tadipatri|ఇగుడూరు": [
    "TDP",
    "నారాయణస్వామి"
  ],
  "kurnool|krishnagiri|బోయబొంతిరాళ్ల": [
    "TDP",
    "రంగన్న"
  ],
  "guntur|pedanandipadu|అన్నపర్రు": [
    "TDP",
    "పుల్లగూర సామ్యేలు"
  ],
  "ysr-kadapa|duvvur|ఎంయెర్రబల్లి": [
    "TDP",
    "వెంకటసుబ్బారెడ్డి"
  ],
  "kurnool|krishnagiri|లక్కసాగరం": [
    "TDP",
    "కురవ సుంకన్న"
  ],
  "ananthapuramu|tadipatri|హుస్సేనాపురం": [
    "TDP",
    "గురు లక్ష్మి"
  ],
  "ysr-kadapa|duvvur|మూడిండ్లపల్లి": [
    "TDP",
    "పంగా సంజమ్మ"
  ],
  "ysr-kadapa|duvvur|మదిరేపల్లి": [
    "TDP",
    "వెంకటసుబ్బయ్య"
  ],
  "kurnool|krishnagiri|షోయర్రగుడి": [
    "TDP",
    "సీతామహాలక్ష్మి"
  ],
  "ysr-kadapa|duvvur|మాచనపల్లి": [
    "TDP",
    "మోటకట్ల రాజేష్"
  ],
  "kurnool|krishnagiri|తొగర్చోడు": [
    "TDP",
    "రామాంజినేయులు"
  ],
  "kurnool|krishnagiri|కంబాలపాడు": [
    "TDP",
    "కేఈ రమాదేవి"
  ],
  "ysr-kadapa|duvvur|కృష్ణంపల్లి": [
    "TDP",
    "వెంకటసుబ్బయ్య"
  ],
  "ananthapuramu|tadipatri|గంగదేవిపల్లి": [
    "TDP",
    "గోవిందమ్మ"
  ],
  "ysr-kadapa|duvvur|కనగూడూరు": [
    "TDP",
    "బోదనపు శివశంకర్"
  ],
  "ysr-kadapa|duvvur|గుడిపాడు": [
    "TDP",
    "బొరెడ్డి రాజేశ్వరి"
  ],
  "ananthapuramu|tadipatri|దిగువపల్లి": [
    "TDP",
    "గంగరత్నమ్మ"
  ],
  "ysr-kadapa|duvvur|దువ్వూర్": [
    "TDP",
    "శెట్టి సావిత్రి"
  ],
  "ysr-kadapa|duvvur|బుక్కాయపల్లి": [
    "TDP",
    "తెరాని ఓబులమ్మ"
  ],
  "ysr-kadapa|duvvur|బయనపల్లి": [
    "TDP",
    "వెంకట పవన్‌కుమార్"
  ],
  "srikakulam|narasannapeta|గొట్టిపల్లి": [
    "TDP",
    "అవ్వ తేజేశ్వరి"
  ],
  "ysr-kadapa|duvvur|అన్నపుశాస్త్రులపల్లి": [
    "TDP",
    "సావిత్రీదేవి"
  ],
  "ysr-kadapa|muddanur|కెకొత్తపల్లి": [
    "BJP",
    "సోమా శాంతయ్య"
  ],
  "chittoor|gangadhara-nellore|పాతపాలెం": [
    "TDP",
    "అమ్ములు"
  ],
  "chittoor|gangadhara-nellore|కొత్తవెంకటాపురం": [
    "TDP",
    "జితేంద్ర నాయుడు"
  ],
  "chittoor|palasamudram|కోదండరామాపురం": [
    "TDP",
    "దొరస్వామి"
  ],
  "chittoor|palasamudram|బాలకృష్ణాపురం": [
    "TDP",
    "కరుణ"
  ],
  "chittoor|palasamudram|ఎస్బీఆర్కండ్రిగ": [
    "TDP",
    "ప్రేమ"
  ],
  "kurnool|tuggali|రాంపల్లి": [
    "TDP",
    "జానకమ్మ"
  ],
  "kurnool|tuggali|తుగ్గలి": [
    "TDP",
    "సాయి చంద్రిక"
  ],
  "prakasam|peda-araveedu|ఎస్కొత్తపల్లి": [
    "TDP",
    "చంద్రశేఖర్ రెడ్డి"
  ],
  "prakasam|peda-araveedu|పుచ్చకాయలపల్లి": [
    "YSRCP",
    "మారంరెడ్డి కృష్ణారెడ్డి"
  ],
  "prakasam|peda-araveedu|తోకపల్లి": [
    "TDP",
    "నరాల కళావతి"
  ],
  "guntur|vatticherukuru|కారెంపూడిపాడు": [
    "TDP",
    "కోటేశ్వరమ్మ"
  ],
  "guntur|vatticherukuru|లేమల్లెపాడు": [
    "TDP",
    "నరసింహారావు"
  ],
  "guntur|vatticherukuru|వింజనంపాడు": [
    "TDP",
    "గట్టినేని శ్రీనివాసరావు"
  ],
  "guntur|vatticherukuru|పుల్లడిగుంట": [
    "TDP",
    "వెంకటేశ్వరనాయక్"
  ],
  "guntur|vatticherukuru|సౌపాడు": [
    "TDP",
    "వీరనారాయణ"
  ],
  "ysr-kadapa|muddanur|నల్లబల్లి": [
    "TDP",
    "గుగ్గుళ్ల బాబురెడ్డి"
  ],
  "ysr-kadapa|muddanur|ఓబులాపురం": [
    "TDP",
    "పూటకాల కల్పన"
  ],
  "ysr-kadapa|muddanur|రాజులగురువాయపల్లి": [
    "TDP",
    "విజయభాస్కర్‌రెడ్డి"
  ],
  "srikakulam|narasannapeta|కొబగాం": [
    "YSRCP",
    "బగ్గు తవిటమ్మ"
  ],
  "srikakulam|tekkali|కొనుసులకొత్తూరు": [
    "TDP",
    "ధర్మాన రాములమ్మ"
  ],
  "srikakulam|tekkali|ముఖలింగాపురం": [
    "TDP",
    "జన్ని కృష్ణారావు"
  ],
  "vizianagaram|nellimarla|మధుపాడ": [
    "TDP",
    "నల్లం శ్రీదేవి"
  ],
  "alluri-sitharama-raju|paderu|బరిసింగి": [
    "TDP",
    "బోయిని చిలకమ్మా"
  ],
  "west-godavari|kalla|మాలవానితిప్ప": [
    "TDP",
    "రేవు సత్యవతి"
  ],
  "west-godavari|palacole|అగర్రు": [
    "TDP",
    "పెన్మెత్స సూర్యనారాయణ రాజు"
  ],
  "west-godavari|palacole|దగ్గులూరు": [
    "TDP",
    "సామంతపూడి అవతారరాజు"
  ],
  "west-godavari|palacole|కాపవరం": [
    "TDP",
    "అంగర వరప్రసాద్"
  ],
  "west-godavari|palacole|వడ్లవానిపాలెం": [
    "TDP",
    "జోగి బాలయ్య"
  ],
  "eluru|chatrai|పర్వతాపురం": [
    "YSRCP",
    "మిద్దె శివరామకృష్ణ"
  ],
  "palnadu|chilakaluripet|మానుకొండవారిపాలెం": [
    "TDP",
    "కల్లి వీరారెడ్డి"
  ],
  "palnadu|gurazala|తేలుకుట్ల": [
    "TDP",
    "బత్తుల ఈశ్వరరావు"
  ],
  "prakasam|kandukur|జిల్లెళ్లమూడి": [
    "TDP",
    "రావెళ్ల వెంకటేశ్వర్లు"
  ],
  "prakasam|kandukur|విక్కిరాలపేట": [
    "TDP",
    "దానం కోటేశ్వరరావు"
  ],
  "prakasam|podili|తలమల్ల": [
    "YSRCP",
    "పాతూరి వెంకట సుశీల"
  ],
  "prakasam|podili|తుమ్మగుంట": [
    "TDP",
    "గుడిపాటి సలోమి"
  ],
  "srikakulam|gara|కొర్లాం": [
    "TDP",
    "కొర్లం లక్ష్మి"
  ],
  "srikakulam|jalumuru|రామయ్యవలస": [
    "TDP",
    "ఉంగటి రమ"
  ],
  "srikakulam|jalumuru|తిమడం": [
    "TDP",
    "మధు వెలమల"
  ],
  "srikakulam|nandigam|వల్లభరాయపాడు": [
    "TDP",
    "సనపల రాణి"
  ],
  "srikakulam|narasannapeta|బాడం": [
    "YSRCP",
    "తామాడ తిరుపతమ్మ"
  ],
  "srikakulam|narasannapeta|చోడవరం": [
    "TDP",
    "ఇల్లాకుల రాజ శేఖర్"
  ],
  "srikakulam|narasannapeta|కొత్తపోలవలస": [
    "YSRCP",
    "గొల్లంగి జ్యోతి"
  ],
  "srikakulam|narasannapeta|పారసెల్లి": [
    "TDP",
    "డబ్బీరు స్వాతి"
  ],
  "srikakulam|tekkali|రాధావల్లభపురం": [
    "TDP",
    "పేర పాల్గుణరావు"
  ],
  "vizianagaram|bhoghapuram|చాకివలస": [
    "TDP",
    "లెంక రామలక్ష్మి"
  ],
  "vizianagaram|denkada|బంటుపల్లి": [
    "TDP",
    "బొండా రవికిరణ్"
  ],
  "vizianagaram|garividi|చుక్కవలస": [
    "TDP",
    "ముడిల లక్ష్మీనారాయణ"
  ],
  "vizianagaram|garividi|గొట్నంది": [
    "TDP",
    "దొడ్ల మౌనిక"
  ],
  "vizianagaram|garividi|మందిరవలస": [
    "YSRCP",
    "పిన్నింటి సరస్వతి"
  ],
  "vizianagaram|nellimarla|జోగిరాజుపేట": [
    "TDP",
    "మత్స వరలక్ష్మి"
  ],
  "vizianagaram|pusapatirega|ఎరుకొండ": [
    "YSRCP",
    "పిన్నింటి దమయంతి"
  ],
  "vizianagaram|vizianagaram|బడుగుకొండపేట": [
    "TDP",
    "పాసి నవ్య"
  ],
  "vizianagaram|vizianagaram|చిల్లపేట": [
    "YSRCP",
    "చిల్ల అచ్చిబాబు"
  ],
  "anakapalli|golugonda|గదంపాలెం": [
    "TDP",
    "చిట్టుమూరు చిరంజీవి"
  ],
  "anakapalli|golugonda|కాంటారం": [
    "YSRCP",
    "కె.చంద్రమ్మ"
  ],
  "anakapalli|golugonda|పుత్తడిగౌరంపేట": [
    "YSRCP",
    "దేవి"
  ],
  "anakapalli|golugonda|సాలికామల్లవరం": [
    "TDP",
    "మాతే వరహాలమ్మ"
  ],
  "anakapalli|golugonda|యేటిగైరంపేట": [
    "TDP",
    "నల్లబెల్లి స్వామి"
  ],
  "east-godavari|nidadavole|ఉనకరమిల్లి": [
    "JSP",
    "యండ్ర రామచంద్రం"
  ],
  "west-godavari|kalla|కోలనపల్లె": [
    "TDP",
    "జొన్న మోహిని"
  ],
  "krishna|x-machilipatnamrural|బొర్రపోతుపాలెం": [
    "TDP",
    "వన్నెం వెంకటేశ్వరమ్మ"
  ],
  "krishna|x-machilipatnamrural|బుడ్డలపాలెం": [
    "YSRCP",
    "పెయ్యల బాలకోటేశ్వరమ్మ"
  ],
  "krishna|x-machilipatnamrural|గోపువానిపాలెం": [
    "OTH",
    "చంద్రరేఖ వాలిశెట్టి"
  ],
  "krishna|x-machilipatnamrural|నేలకుర్రు": [
    "JSP",
    "పిచ్చయ్య చిలంకుర్తి"
  ],
  "guntur|guntur|దాసుపాలెం": [
    "TDP",
    "చాతరాసుపల్లి మాధురి"
  ],
  "guntur|medikonduru|భీమినేనివారిపాలెం": [
    "TDP",
    "బందెల ఉషారాణి"
  ],
  "palnadu|edlapadu|కోట": [
    "TDP",
    "జొన్నలగడ్డ కోటేశ్వరరావు"
  ],
  "palnadu|nadendla|అప్పాపురం": [
    "TDP",
    "తూబాటి అప్పయ్య"
  ],
  "palnadu|nadendla|బుక్కాపురం": [
    "TDP",
    "అల్లం వెంకాయమ్మ"
  ],
  "palnadu|nadendla|చందవరం": [
    "TDP",
    "యన్నం రమాదేవి"
  ],
  "palnadu|nadendla|జంగాలపల్లి": [
    "YSRCP",
    "గోరంట్ల కోటేశ్వరమ్మ"
  ],
  "palnadu|nadendla|కనపర్రు": [
    "TDP",
    "నంబూరి విజయకుమారి"
  ],
  "palnadu|nadendla|తూబాడు": [
    "TDP",
    "షేక్ తాహిరున్"
  ],
  "bapatla|karlapalem|బొలాయపాలె": [
    "TDP",
    "అమల నాసిన"
  ],
  "prakasam|chimakurthi|నేకునంపాడు": [
    "YSRCP",
    "పెనుబాక జ్యోతి"
  ],
  "prakasam|chimakurthi|పిడతలపూడి": [
    "TDP",
    "దరిసి విజయ"
  ],
  "prakasam|gudluru|వెంకంపేట": [
    "TDP",
    "లోకాభిరామారావు పిల్లిమిట్ల"
  ],
  "prakasam|kandukur|బలిజపాలెం": [
    "TDP",
    "తోకల సంధ్యారాణి"
  ],
  "prakasam|kandukur|ఒగూరు": [
    "TDP",
    "చల్లా నాగేశ్వరరావు"
  ],
  "prakasam|naguluppala-padu|మట్టిగుంట": [
    "OTH",
    "ఇండ్ల మహేష్‌బాబు"
  ],
  "prakasam|santhanuthala-padu|చంద్రపాలెం": [
    "TDP",
    "బి. శ్రీదేవి"
  ],
  "prakasam|voletivari-palem|కొండారెడ్డిపాలెం": [
    "YSRCP",
    "పులి బ్రహ్మనాయుడు"
  ],
  "prakasam|markapur|జమ్మనపల్లి": [
    "TDP",
    "కటికల నరసమ్మ"
  ],
  "prakasam|podili|సుదానగుంట": [
    "YSRCP",
    "రెడ్డిబోయిన రవణమ్మ"
  ],
  "nellore|muthukur|దువ్వురివారిపాలెం": [
    "TDP",
    "వెల్లసిరి ప్రసూన"
  ],
  "kurnool|maddikera-east|యెడవాలి": [
    "TDP",
    "మౌలానాబీ"
  ],
  "kurnool|veldurthi|మల్లేపల్లి": [
    "OTH",
    "బోయ రంగమ్మ"
  ],
  "kurnool|veldurthi|నార్లాపురం": [
    "TDP",
    "పెనికిలపాటి లక్మీదేవి"
  ],
  "kurnool|veldurthi|శ్రీరంగపురం": [
    "TDP",
    "మాధవరావు"
  ],
  "nandyal|bethamcherla|ఆర్బుక్కపురం": [
    "TDP",
    "గుమ్మకొండ తులసి"
  ],
  "nandyal|dhone-alias-dronachalam|ఆవులదొడ్డి": [
    "YSRCP",
    "బండికారి లక్మీతులసి"
  ],
  "srikakulam|gara|నిజాంబాద్": [
    "TDP",
    "SURALA VARAHAL NAIDU",
    "won"
  ],
  "srikakulam|gara|శాలిహుండం": [
    "TDP",
    "SHIRLA RAMU",
    "won"
  ],
  "srikakulam|narasannapeta|చెన్నాపురం": [
    "OTH",
    "Ravada krishnarao",
    "won"
  ],
  "parvathipuram-manyam|salur|కొడమ": [
    "YSRCP",
    "chodipalli bure",
    "won"
  ],
  "parvathipuram-manyam|salur|సరికి": [
    "TDP",
    "dippala ramakrishna",
    "won"
  ],
  "vizianagaram|denkada|గొలగాం": [
    "TDP",
    "Burle Saraswati",
    "won"
  ],
  "vizianagaram|nellimarla|గొర్లపేట": [
    "YSRCP",
    "Nadupuru Parishinaidu",
    "won"
  ],
  "vizianagaram|pusapatirega|వెల్దూరు": [
    "TDP",
    "DARAPU RAMAGUNNA",
    "won"
  ],
  "visakhapatnam|padmanabham|విలాసకన్నపాలెం": [
    "JSP",
    "Nalli Sanyasappadu",
    "won"
  ],
  "anakapalli|golugonda|రావణపల్లి": [
    "TDP",
    "Kolli ramanamm",
    "won"
  ],
  "anakapalli|k-kotapadu|పైడంపేట": [
    "YSRCP",
    "Rongali Aruna",
    "won"
  ],
  "anakapalli|narsipatnam|కెలక్ష్మీపురం": [
    "TDP",
    "geddam achaiyamma",
    "won"
  ],
  "alluri-sitharama-raju|paderu|దోకులూరు": [
    "YSRCP",
    "Gemmeli eswaramma",
    "won"
  ],
  "alluri-sitharama-raju|paderu|గొందిలి": [
    "YSRCP",
    "Gemmeli eswaramma",
    "won"
  ],
  "east-godavari|nidadavole|కలవచర్ల": [
    "TDP",
    "Bathinda chandrasekhar",
    "won"
  ],
  "west-godavari|akividu|చినమిల్లిపాడు": [
    "TDP",
    "gurudasu balaji",
    "won"
  ],
  "west-godavari|akividu|గుమ్ములూరు": [
    "TDP",
    "Challapalli Achumma",
    "won"
  ],
  "west-godavari|akividu|రాజులపేట": [
    "TDP",
    "ramadevi kaali",
    "won"
  ],
  "west-godavari|kalla|జక్కరం": [
    "YSRCP",
    "Ashok Kumar Mosala",
    "won"
  ],
  "eluru|agiripalli|సీతారాంపురం": [
    "TDP",
    "Akireddy Kumari",
    "won"
  ],
  "krishna|x-machilipatnamrural|గార్లదిబ్బ": [
    "TDP",
    "Boddu jhansilakshmi",
    "won"
  ],
  "krishna|pedana|చోడవరం": [
    "JSP",
    "MUKKU VENKATA RAMANA",
    "won"
  ],
  "ntr|tiruvuru|ఎర్రమాడు": [
    "JSP",
    "Gopisetti tulasi praasd",
    "won"
  ],
  "palnadu|piduguralla|చెన్నాయపాలెం": [
    "TDP",
    "Jangiti Sivayya",
    "won"
  ],
  "bapatla|repalle|పోతుమెరక": [
    "TDP",
    "Repalle Ramanjaneyulu",
    "won"
  ],
  "prakasam|chimakurthi|బూసరపల్లి": [
    "TDP",
    "Mandalapu Kesavulu",
    "won"
  ],
  "prakasam|naguluppala-padu|కొత్తకోట": [
    "YSRCP",
    "Ksukurthi Rani",
    "won"
  ],
  "prakasam|peda-araveedu|రేగుమానిపల్లి": [
    "TDP",
    "Duddala ravanamma",
    "won"
  ],
  "prakasam|podili|ఈగలపాడు": [
    "TDP",
    "Bandi prabhudaasu",
    "won"
  ],
  "prakasam|podili|మల్లవరం": [
    "TDP",
    "Yarramreddy tirupathamma",
    "won"
  ],
  "prakasam|tripuranthakam|గొల్లపల్లి": [
    "TDP",
    "Yenibera Ademma",
    "won"
  ],
  "prakasam|tripuranthakam|విశ్వనాథపురం": [
    "TDP",
    "Katika Yedukondalu",
    "won"
  ],
  "nellore|sydapuram|గోకులబృందావనం": [
    "YSRCP",
    "Avula rajamma",
    "won"
  ],
  "kurnool|c-belagal|బ్రాహ్మణదొడ్డి": [
    "YSRCP",
    "Boya padmavati",
    "won"
  ],
  "kurnool|c-belagal|మారందొడ్డి": [
    "YSRCP",
    "Dharanipogu yashoda",
    "won"
  ],
  "kurnool|veldurthi|మడారపురం": [
    "TDP",
    "Peddanna",
    "won"
  ],
  "nandyal|dhone-alias-dronachalam|మల్యాల": [
    "YSRCP",
    "Pedda Maddilety",
    "won"
  ],
  "nandyal|kothapalle|నందికుంట": [
    "TDP",
    "shaik shalma",
    "won"
  ],
  "nandyal|nandikotkur|కొల్లాబావపురం": [
    "TDP",
    "Baleshwarudu",
    "won"
  ],
  "nandyal|pamulapadu|లింగాల": [
    "TDP",
    "Uma Devi",
    "won"
  ],
  "ananthapuramu|beluguppa|నరసాపురం": [
    "TDP",
    "Unuguru anantha",
    "won"
  ],
  "ananthapuramu|yadiki|కమలపాడు": [
    "TDP",
    "Padamala Harikrishna",
    "won"
  ],
  "ananthapuramu|yadiki|తుట్రాళ్లపల్లి": [
    "TDP",
    "K. Jouthi",
    "won"
  ],
  "annamayya|b-kothakota|బండారువారిపల్లె": [
    "TDP",
    "m.devamma",
    "won"
  ],
  "annamayya|peddathippasamudram|దేవప్పకోట": [
    "YSRCP",
    "Bettakonda aanjineyulu",
    "won"
  ],
  "annamayya|peddathippasamudram|మడుమూరు": [
    "TDP",
    "V.raveendra",
    "won"
  ],
  "annamayya|ramasamudram|ఎలకపల్లె": [
    "YSRCP",
    "Saki Banda Saraswati",
    "won"
  ],
  "annamayya|ramasamudram|ఎలవనెల్లూరు": [
    "TDP",
    "Sujatha",
    "won"
  ],
  "annamayya|ramasamudram|కమ్మవారిపల్లె": [
    "TDP",
    "Eswaramma",
    "won"
  ],
  "annamayya|ramasamudram|కురిజాల": [
    "YSRCP",
    "Sarojamma",
    "won"
  ],
  "annamayya|ramasamudram|మినికి": [
    "YSRCP",
    "Nagaraja",
    "won"
  ],
  "annamayya|ramasamudram|నారిగానిపల్లె": [
    "TDP",
    "T nagaraja",
    "won"
  ],
  "sri-sathya-sai|agali|ఇరిగేపల్లి": [
    "YSRCP",
    "Kariyamma",
    "won"
  ],
  "sri-sathya-sai|agali|కొమరేపల్లి": [
    "TDP",
    "Chikkapayya",
    "won"
  ],
  "sri-sathya-sai|chilamathur|దిగువపల్లితండా": [
    "TDP",
    "Chandra naik",
    "won"
  ],
  "sri-sathya-sai|gorantla|వెంకటరమణపల్లి": [
    "TDP",
    "Sireesha",
    "won"
  ],
  "ysr-kadapa|duvvur|చింతకుంట": [
    "TDP",
    "KOTHAPAKKIRUVANDLA MABU SHARIF",
    "won"
  ],
  "ysr-kadapa|duvvur|నీలాపురం": [
    "YSRCP",
    "MUDUMALA LAKSHMI DEVI",
    "won"
  ],
  "ysr-kadapa|duvvur|నెలటూరు": [
    "YSRCP",
    "D MANIKUMARI",
    "won"
  ],
  "ysr-kadapa|jammalamadugu|సున్నపురాళ్లపల్లి": [
    "BJP",
    "PANDITI RAJAMANI",
    "won"
  ],
  "ysr-kadapa|khajipet|ఏటూరు": [
    "TDP",
    "Eturu prabhudas",
    "won"
  ],
  "ysr-kadapa|kondapuram|కోడూరు": [
    "TDP",
    "CHINTA KANAKAMMA",
    "won"
  ],
  "ysr-kadapa|kondapuram|ఏటూరు": [
    "TDP",
    "BUNGA PEDDA VENKATAIAH",
    "won"
  ],
  "ysr-kadapa|muddanur|చింతకుంట": [
    "BJP",
    "Segari kalpana",
    "won"
  ],
  "ysr-kadapa|mydukur|విశ్వనాథపురం": [
    "TDP",
    "GUTTI VARALAKSHMI",
    "won"
  ],
  "ysr-kadapa|rajupalem|కొర్రపాడు": [
    "TDP",
    "Jelli Sravani",
    "won"
  ],
  "ysr-kadapa|yerraguntla|ఇల్లూరు": [
    "BJP",
    "Mopuri venkata sumathi",
    "won"
  ],
  "ysr-kadapa|yerraguntla|కోడూరు": [
    "TDP",
    "Kanchigaalla sandya",
    "won"
  ],
  "ysr-kadapa|yerraguntla|సున్నపురాళ్లపల్లి": [
    "TDP",
    "Buchupalli sudhakarreddy",
    "won"
  ],
  "chittoor|chittoor|గువ్వకల్లు": [
    "TDP",
    "Sasika",
    "won"
  ],
  "chittoor|gangadhara-nellore|గంగాధరనెల్లూరు": [
    "TDP",
    "Rooth",
    "won"
  ],
  "chittoor|penumuru|చిన్నంరెడ్డికండ్రిగ": [
    "YSRCP",
    "Babu",
    "won"
  ],
  "chittoor|penumuru|చింతపెంట": [
    "YSRCP",
    "Subramanyam",
    "won"
  ],
  "chittoor|penumuru|గుత్తవాండ్లవూరు": [
    "TDP",
    "Munirathnsm naidu",
    "won"
  ],
  "chittoor|penumuru|తిరివిరెడ్డిపల్లె": [
    "TDP",
    "I.Tulasiram",
    "won"
  ],
  "chittoor|penumuru|ఉగ్రనంపల్లి": [
    "YSRCP",
    "Indravati",
    "won"
  ],
  "chittoor|srirangarajapuram|ఎగువకమ్మకండ్రిగ": [
    "TDP",
    "venkatesh",
    "won"
  ],
  "chittoor|srirangarajapuram|శెట్టివణతం": [
    "YSRCP",
    "Soni",
    "won"
  ],
  "chittoor|vedurukuppam|ఇనాంకొత్తూరు": [
    "OTH",
    "Savitramma",
    "won"
  ],
  "srikakulam|nandigam|ప్రతాపవిశ్వనాధపురం": [
    "TDP",
    "HANUMANTU NEELAVENI",
    "won"
  ],
  "parvathipuram-manyam|salur|జిల్లేడువలస": [
    "TDP",
    "gemmala sankararao",
    "won"
  ],
  "parvathipuram-manyam|salur|మావుడి": [
    "TDP",
    "CHODIPALLI PRASAD RAO",
    "won"
  ],
  "vizianagaram|garividi|గదబవలస": [
    "OTH",
    "Yallanti mahalakshmi",
    "won"
  ],
  "vizianagaram|nellimarla|చంద్రంపేట": [
    "YSRCP",
    "Karothu Venkataramana",
    "won"
  ],
  "vizianagaram|nellimarla|కొండవెలగాడ": [
    "TDP",
    "Moida Sathyanarayana",
    "won"
  ],
  "vizianagaram|pusapatirega|ఎల్పిపాలెం": [
    "TDP",
    "PESALA TATARAO",
    "won"
  ],
  "vizianagaram|pusapatirega|నడిపల్లి": [
    "TDP",
    "LANKALAPALLI SRINIVASARAO",
    "won"
  ],
  "vizianagaram|vizianagaram|గొల్లలపేట": [
    "TDP",
    "Eagala Satyarao",
    "won"
  ],
  "visakhapatnam|bheemunipatnam|మజ్జివలస": [
    "TDP",
    "NEELAPU SURYANARAYANA",
    "won"
  ],
  "anakapalli|anakapalli|పాపయ్యపాలెం": [
    "YSRCP",
    "Molli appala narasamma",
    "won"
  ],
  "anakapalli|anakapalli|పిఎస్పాలెం": [
    "JSP",
    "Kurru venkata apparao",
    "won"
  ],
  "anakapalli|golugonda|అమ్మపేట": [
    "YSRCP",
    "Chava manga",
    "won"
  ],
  "anakapalli|golugonda|కొత్తమల్లెంపేట": [
    "TDP",
    "Sinagampalli styvathi",
    "won"
  ],
  "anakapalli|k-kotapadu|మేడిచర్ల": [
    "TDP",
    "Pudi Srinivasarao",
    "won"
  ],
  "alluri-sitharama-raju|paderu|మోదపల్లి": [
    "OTH",
    "Paliki lakku",
    "won"
  ],
  "kakinada|routhulapudi|మల్లంపేట": [
    "TDP",
    "Reddi chinnayyanaidu",
    "won"
  ],
  "west-godavari|bhimavaram|శ్రీరాంపురం": [
    "YSRCP",
    "Kalidindi srinivasa paneendraraju",
    "won"
  ],
  "ntr|tiruvuru|చౌటపల్లి": [
    "YSRCP",
    "Konduru vinod babu",
    "won"
  ],
  "ntr|tiruvuru|కోకిలంపాడు": [
    "TDP",
    "Kumpati radha",
    "won"
  ],
  "guntur|phirangipuram|హౌస్గణేశ్": [
    "YSRCP",
    "VELPULA GOPIRAJU",
    "won"
  ],
  "bapatla|karlapalem|పాతనందాయపాలెం": [
    "OTH",
    "Kavuri prasad reddy",
    "won"
  ],
  "bapatla|nagaram|కొలగానివారిపాలెం": [
    "TDP",
    "Bheema Srilakshmi",
    "won"
  ],
  "bapatla|nizampatnam|గురునాథ్నగర్": [
    "TDP",
    "Naligala kantharao",
    "won"
  ],
  "kurnool|c-belagal|పాలకుదొడ్డి": [
    "YSRCP",
    "Konagandla yesanna",
    "won"
  ],
  "kurnool|krishnagiri|కృష్ణగిరి": [
    "TDP",
    "P.DAMODAR NAYUDU",
    "won"
  ],
  "kurnool|krishnagiri|పోతుగల్": [
    "TDP",
    "rajasekhar goud",
    "won"
  ],
  "nandyal|dhone-alias-dronachalam|కమగానికుంటల": [
    "YSRCP",
    "Raja thimmayya",
    "won"
  ],
  "nandyal|jupadu-bungalow|పిలింగాపురం": [
    "TDP",
    "Seshamma",
    "won"
  ],
  "nandyal|midthur|రోళ్లపాడు": [
    "TDP",
    "Mahalakshmi",
    "won"
  ],
  "nandyal|midthur|తలగనూరు": [
    "TDP",
    "Sirisha",
    "won"
  ],
  "ananthapuramu|uravakonda|ఇంద్రావతి": [
    "TDP",
    "Boya sudakar",
    "won"
  ],
  "ananthapuramu|uravakonda|రాయంపల్లి": [
    "TDP",
    "H. vasantha",
    "won"
  ],
  "ananthapuramu|uravakonda|వెలిగొండ": [
    "TDP",
    "Y. Lingmma",
    "won"
  ],
  "chittoor|penumuru|నంజరపల్లె": [
    "TDP",
    "Lokesh",
    "won"
  ],
  "chittoor|vedurukuppam|గంటావారిపల్లె": [
    "YSRCP",
    "Jayamma",
    "won"
  ]
};
