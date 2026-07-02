/** Dummy Indian cricket venues — images via stable seeds (picsum). */

export type Venue = {
  id: string;
  name: string;
  /** e.g. "Kolkata, India" */
  location: string;
  imageUrl: string;
  capacity: string;
  established: string;
  /** Short intro + facts for detail screen */
  paragraphs: string[];
};

const img = (seed: string, w = 900, h = 560) =>
  `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`;

export const SERIES_TITLE = "Indian Premier League 2025";

export const INDIAN_VENUES: Venue[] = [
  {
    id: "eden",
    name: "Eden Gardens",
    location: "Kolkata, India",
    imageUrl: img("stadium-eden-gardens"),
    capacity: "66,000",
    established: "1864",
    paragraphs: [
      "Eden Gardens is one of the most iconic cricket grounds in the world and the largest in India by capacity. Known for passionate crowds, it has hosted countless historic Tests, ODIs, and IPL finals.",
      "The venue features modern floodlights, renovated stands, and a lively outfield. It remains a fortress for Kolkata Knight Riders in the IPL and a favourite stop for international tours.",
    ],
  },
  {
    id: "wankhede",
    name: "Wankhede Stadium",
    location: "Mumbai, India",
    imageUrl: img("stadium-wankhede-mumbai"),
    capacity: "33,000",
    established: "1974",
    paragraphs: [
      "Nestled beside the Arabian Sea, Wankhede Stadium is synonymous with Mumbai cricket. Its compact dimensions and raucous stands produce high-scoring thrillers, especially under lights.",
      "Home to Mumbai Indians, the ground saw India’s 2011 World Cup triumph and continues to host marquee IPL and international fixtures.",
    ],
  },
  {
    id: "chepauk",
    name: "M. A. Chidambaram Stadium",
    location: "Chennai, India",
    imageUrl: img("stadium-chepauk-chennai"),
    capacity: "38,200",
    established: "1916",
    paragraphs: [
      "Commonly called Chepauk, this venue is famous for turning tracks, spin-friendly conditions, and one of the most knowledgeable crowds in the country.",
      "Chennai Super Kings’ home ground, it blends tradition with upgraded facilities and remains a key centre for red-ball and white-ball cricket.",
    ],
  },
  {
    id: "chinnaswamy",
    name: "M. Chinnaswamy Stadium",
    location: "Bengaluru, India",
    imageUrl: img("stadium-chinnaswamy-bengaluru"),
    capacity: "40,000",
    established: "1969",
    paragraphs: [
      "A batting paradise with true bounce and short boundaries, Bengaluru’s Chinnaswamy often produces run-fests and nail-biting chases in T20 cricket.",
      "Royal Challengers Bengaluru’s home venue features excellent drainage, allowing many day-night games to finish despite passing showers.",
    ],
  },
  {
    id: "arun-jaitley",
    name: "Arun Jaitley Stadium",
    location: "Delhi, India",
    imageUrl: img("stadium-delhi-firozshah"),
    capacity: "41,820",
    established: "1883",
    paragraphs: [
      "Formerly Feroz Shah Kotla, this historic Delhi ground has witnessed records and dramatic finishes across formats, with spin often playing a big role in winter months.",
      "Delhi Capitals host their home games here; the venue underwent modernisation while preserving its character.",
    ],
  },
  {
    id: "narendra-modi",
    name: "Narendra Modi Stadium",
    location: "Ahmedabad, India",
    imageUrl: img("stadium-motera-ahmedabad"),
    capacity: "132,000",
    established: "2020",
    paragraphs: [
      "The world’s largest cricket stadium, Ahmedabad’s Narendra Modi Stadium offers state-of-the-art facilities, multiple dressing rooms, and a unique ring of seating around the ground.",
      "It hosted the 2021 IPL final and the 2023 World Cup final, cementing its place as India’s premier mega-venue.",
    ],
  },
  {
    id: "mohali",
    name: "Punjab Cricket Association IS Bindra Stadium",
    location: "Mohali, India",
    imageUrl: img("stadium-mohali-pca"),
    capacity: "26,950",
    established: "1993",
    paragraphs: [
      "Located near Chandigarh, Mohali is known for even bounce, good pace carry, and swing under lights — a balanced surface for bat and ball.",
      "Punjab Kings’ home ground has staged memorable Tests and World Cup matches over the years.",
    ],
  },
  {
    id: "jaipur",
    name: "Sawai Mansingh Stadium",
    location: "Jaipur, India",
    imageUrl: img("stadium-jaipur-sms"),
    capacity: "30,000",
    established: "1969",
    paragraphs: [
      "Rajasthan’s premier venue sits in the Pink City and has hosted IPL action for Rajasthan Royals with festive crowds and dry, batting-friendly decks.",
      "The outfield is quick and the square regularly produces high-scoring limited-overs contests.",
    ],
  },
  {
    id: "hyderabad",
    name: "Rajiv Gandhi International Cricket Stadium",
    location: "Hyderabad, India",
    imageUrl: img("stadium-hyderabad-rgics"),
    capacity: "55,000",
    established: "2003",
    paragraphs: [
      "Hyderabad’s Uppal stadium combines large capacity with modern amenities. Tracks often assist spinners as games progress, adding intrigue to second innings.",
      "Sunrisers Hyderabad’s fortress has seen several high-profile IPL playoffs and international fixtures.",
    ],
  },
  {
    id: "cuttack",
    name: "Barabati Stadium",
    location: "Cuttack, India",
    imageUrl: img("stadium-cuttack-barabati"),
    capacity: "45,000",
    established: "1958",
    paragraphs: [
      "Odisha’s main cricket venue overlooks the Mahanadi river. It stages domestic and limited international cricket with enthusiastic regional support.",
      "Renovations improved seating and player facilities while keeping the intimate atmosphere.",
    ],
  },
  {
    id: "kanpur",
    name: "Green Park Stadium",
    location: "Kanpur, India",
    imageUrl: img("stadium-kanpur-greenpark"),
    capacity: "32,000",
    established: "1945",
    paragraphs: [
      "One of India’s oldest Test centres, Green Park is known for its square boundary and spin-friendly surfaces that have produced memorable red-ball battles.",
      "Crowds pack the stands for international games and key domestic fixtures.",
    ],
  },
  {
    id: "indore",
    name: "Holkar Cricket Stadium",
    location: "Indore, India",
    imageUrl: img("stadium-indore-holkar"),
    capacity: "30,000",
    established: "2003",
    paragraphs: [
      "Indore’s compact ground and true pitch make for aggressive batting and big totals in white-ball cricket, with short boundaries adding to the spectacle.",
      "The venue has become a regular host for India internationals and IPL matches.",
    ],
  },
  {
    id: "ranchi",
    name: "JSCA International Stadium Complex",
    location: "Ranchi, India",
    imageUrl: img("stadium-ranchi-jsca"),
    capacity: "40,000",
    established: "2011",
    paragraphs: [
      "Jharkhand’s flagship stadium offers modern infrastructure and balanced pitches that have hosted Tests, ODIs, T20Is, and IPL games.",
      "Cooler evenings and vocal crowds make for a lively match-day experience.",
    ],
  },
  {
    id: "dharamshala",
    name: "Himachal Pradesh Cricket Association Stadium",
    location: "Dharamshala, India",
    imageUrl: img("stadium-dharamshala-hpca"),
    capacity: "23,000",
    established: "2003",
    paragraphs: [
      "Set against the Himalayas, Dharamshala is among the most picturesque grounds in the world. The pitch often offers seam movement and extra bounce early on.",
      "Travelling fans and tourists combine with local support whenever games are scheduled in the mountain air.",
    ],
  },
  {
    id: "lucknow",
    name: "Bharat Ratna Shri Atal Bihari Vajpayee Ekana Cricket Stadium",
    location: "Lucknow, India",
    imageUrl: img("stadium-lucknow-ekana"),
    capacity: "50,000",
    established: "2017",
    paragraphs: [
      "Lucknow’s Ekana Stadium is a newer venue with large capacity and facilities suited to IPL and international cricket.",
      "It serves as a home ground for Lucknow’s IPL franchise with a growing fan base in Uttar Pradesh.",
    ],
  },
];

export function getVenueById(id: string): Venue | undefined {
  return INDIAN_VENUES.find((v) => v.id === id);
}
