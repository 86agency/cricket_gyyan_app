/**
 * Central Redux / API base URLs.
 * Override per environment via your build pipeline or .env when you add one.
 */


export const REDUX_CONFIG = {
  
  STEM_BASE_URL: "https://api-streaming.cricketgyan.com",
 
  SOCKET_URL: "https://api-streaming.cricketgyan.com",
  

  IMG_BASE_URL: "https://api-cms.cricketgyan.com",
} as const;

export type ReduxConfig = typeof REDUX_CONFIG;




// export const CONFIG = {
//   // CMS_BASE_URL: "https://d173-103-138-22-161.ngrok-free.app",
//   CMS_BASE_URL: "https://cms-cricgyan.weare86.in/",
 
//   // STEM_BASE_URL: "https://3486-103-138-22-161.ngrok-free.app",
//   STEM_BASE_URL: "https://api-stream-cricgyan.weare86.in/",
// };
 