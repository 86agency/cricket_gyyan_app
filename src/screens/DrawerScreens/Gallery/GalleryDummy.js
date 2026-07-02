/**
 * Cricket gallery — images per category. URIs use picsum (requires network).
 */

const img = (seed, w = 800, h = 600) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

export const GALLERY_TABS = [
  { id: "action", label: "Action" },
  { id: "players", label: "Players" },
  { id: "atmosphere", label: "Atmosphere" },
];

const galleryImagesByCategory = {
  action: [
    { id: "a1", uri: img("cric-action-1"), title: "Boundary celebration" },
    { id: "a2", uri: img("cric-action-2"), title: "Diving save" },
    { id: "a3", uri: img("cric-action-3"), title: "Fast delivery" },
    { id: "a4", uri: img("cric-action-4"), title: "Slip catch" },
    { id: "a5", uri: img("cric-action-5"), title: "Sprint between wickets" },
  ],
  players: [
    { id: "p1", uri: img("cric-player-1"), title: "Portrait — batter" },
    { id: "p2", uri: img("cric-player-2"), title: "Captain’s focus" },
    { id: "p3", uri: img("cric-player-3"), title: "Bowling stride" },
    { id: "p4", uri: img("cric-player-4"), title: "Keeper stance" },
    { id: "p5", uri: img("cric-player-5"), title: "Team huddle" },
  ],
  atmosphere: [
    { id: "m1", uri: img("cric-atmo-1"), title: "Floodlit stadium" },
    { id: "m2", uri: img("cric-atmo-2"), title: "Crowd wave" },
    { id: "m3", uri: img("cric-atmo-3"), title: "Sunset session" },
    { id: "m4", uri: img("cric-atmo-4"), title: "Pavilion glow" },
    { id: "m5", uri: img("cric-atmo-5"), title: "Pitch close-up" },
  ],
};

export function getGalleryItemsForCategory(categoryId) {
  return galleryImagesByCategory[categoryId] ?? galleryImagesByCategory.action;
}
