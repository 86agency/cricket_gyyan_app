/** Mock series data per top chip — swap for API later. */

export type SeriesChipId =
  | "current"
  | "future"
  | "domestic"
  | "international"
  | "league";

export type SeriesRow = {
  id: string;
  /** Trophy icon vs country flag */
  visual: "trophy" | "flag";
  flagCode?: string;
  title: string;
  dateRange: string;
  showFooterLinks?: boolean;
};

export type SeriesSection = {
  title: string;
  data: SeriesRow[];
};

export type DownloadItem = {
  id: string;
  label: string;
};

export type SeriesTabContent = {
  sections: SeriesSection[];
  downloads: DownloadItem[];
};

export const SERIES_CHIPS: { id: SeriesChipId; label: string }[] = [
  { id: "current", label: "Current Cricket" },
  { id: "future", label: "Future Series" },
  { id: "domestic", label: "Domestic" },
  { id: "international", label: "International" },
  { id: "league", label: "League" },
];

const downloadsBase: DownloadItem[] = [
  {
    id: "d1",
    label: "Download ICC's Future tours programme (Men)",
  },
  {
    id: "d2",
    label: "Download ICC's Future tours programme (Women)",
  },
  {
    id: "d3",
    label: "Download domestic season calendar (PDF)",
  },
];

export const SERIES_BY_CHIP: Record<SeriesChipId, SeriesTabContent> = {
  current: {
    sections: [
      {
        title: "ICC Tournaments",
        data: [
          {
            id: "c1",
            visual: "trophy",
            title: "Cricket World Cup League 2",
            dateRange: "Feb 15, 2024 – Sep 30, 2027",
          },
          {
            id: "c2",
            visual: "trophy",
            title: "ICC Men's T20 World Cup",
            dateRange: "Jun 4, 2026 – Jun 30, 2026",
          },
        ],
      },
      {
        title: "Australia Domestic",
        data: [
          {
            id: "c3",
            visual: "flag",
            flagCode: "AU",
            title: "One-Day Cup",
            dateRange: "Sep 2025 – Mar 2026",
            showFooterLinks: true,
          },
          {
            id: "c4",
            visual: "flag",
            flagCode: "AU",
            title: "Sheffield Shield",
            dateRange: "Oct 2025 – Mar 2026",
            showFooterLinks: true,
          },
        ],
      },
      {
        title: "IPL League",
        data: [
          {
            id: "c5",
            visual: "flag",
            flagCode: "IN",
            title: "Indian Premier League 2026",
            dateRange: "Mar 2026 – May 2026",
            showFooterLinks: true,
          },
        ],
      },
    ],
    downloads: downloadsBase,
  },
  future: {
    sections: [
      {
        title: "ICC — Upcoming",
        data: [
          {
            id: "f1",
            visual: "trophy",
            title: "ICC Champions Trophy 2027",
            dateRange: "Feb 2027 – Mar 2027",
          },
          {
            id: "f2",
            visual: "trophy",
            title: "Men's Cricket World Cup 2027",
            dateRange: "Oct 2027 – Nov 2027",
          },
        ],
      },
      {
        title: "Bilateral — Scheduled",
        data: [
          {
            id: "f3",
            visual: "flag",
            flagCode: "GB",
            title: "England vs India Test Series",
            dateRange: "Jul 2027 – Sep 2027",
          },
        ],
      },
    ],
    downloads: [
      { id: "fd1", label: "Download ICC FTP 2026–2031 (Men)" },
      { id: "fd2", label: "Download ICC FTP 2026–2031 (Women)" },
    ],
  },
  domestic: {
    sections: [
      {
        title: "Australia",
        data: [
          {
            id: "d1",
            visual: "flag",
            flagCode: "AU",
            title: "Marsh Cup",
            dateRange: "Sep 2025 – Mar 2026",
            showFooterLinks: true,
          },
          {
            id: "d2",
            visual: "flag",
            flagCode: "AU",
            title: "BBL",
            dateRange: "Dec 2025 – Jan 2026",
            showFooterLinks: true,
          },
        ],
      },
      {
        title: "England",
        data: [
          {
            id: "d3",
            visual: "flag",
            flagCode: "GB",
            title: "County Championship",
            dateRange: "Apr 2026 – Sep 2026",
            showFooterLinks: true,
          },
        ],
      },
    ],
    downloads: [{ id: "dd1", label: "Download domestic fixtures (all boards)" }],
  },
  international: {
    sections: [
      {
        title: "ICC Events",
        data: [
          {
            id: "i1",
            visual: "trophy",
            title: "World Test Championship Cycle",
            dateRange: "2025 – 2027",
          },
        ],
      },
      {
        title: "FTP Highlights",
        data: [
          {
            id: "i2",
            visual: "flag",
            flagCode: "IN",
            title: "India home season 2026/27",
            dateRange: "Oct 2026 – Mar 2027",
          },
          {
            id: "i3",
            visual: "flag",
            flagCode: "NZ",
            title: "New Zealand summer 2026/27",
            dateRange: "Nov 2026 – Mar 2027",
          },
        ],
      },
    ],
    downloads: downloadsBase.slice(0, 2),
  },
  league: {
    sections: [
      {
        title: "T20 Leagues",
        data: [
          {
            id: "l1",
            visual: "flag",
            flagCode: "IN",
            title: "Indian Premier League",
            dateRange: "Mar 2026 – May 2026",
            showFooterLinks: true,
          },
          {
            id: "l2",
            visual: "flag",
            flagCode: "AU",
            title: "Big Bash League",
            dateRange: "Dec 2025 – Jan 2026",
            showFooterLinks: true,
          },
        ],
      },
      {
        title: "Other leagues",
        data: [
          {
            id: "l3",
            visual: "flag",
            flagCode: "ZA",
            title: "SA20",
            dateRange: "Jan 2026 – Feb 2026",
            showFooterLinks: true,
          },
        ],
      },
    ],
    downloads: [{ id: "ld1", label: "Download combined T20 league window" }],
  },
};
