/// <reference types="chrome"/>
import type { Message } from "../shared/types";

console.log("Service Worker loaded");

chrome.runtime.onInstalled.addListener(() => {
  console.log("Extension installed");
});

// Example message listener
chrome.runtime.onMessage.addListener(
  (
    message: Message,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: unknown) => void,
  ) => {
    if (message.type === "CONTENT_SCRIPT_LOADED") {
      console.log("[myext] Content script handshake received", {
        tabId: sender.tab?.id,
        url: message.url,
      });
    }

    if (message.type === "GET_STATUS") {
      sendResponse({ status: "Ready" });
    }
    return true;
  },
);
