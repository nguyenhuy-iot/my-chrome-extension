export type Message =
  | { type: "GET_STATUS" }
  | { type: "GET_SETTINGS" }
  | { type: "CONTENT_SCRIPT_LOADED"; url: string };
export type Settings = { theme: "light" | "dark" };
