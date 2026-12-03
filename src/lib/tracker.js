import api from "./api";

const TRACKER_API = "/api/tracker";

export const logEvent = async (eventType, eventData) => {
  try {
    await api.post(`${TRACKER_API}/log`, {
      eventType,
      eventData,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to log event:", error);
  }
};

export const trackPageView = (pageName) => {
  logEvent("PAGE_VIEW", { pageName });
};

export const trackUserAction = (actionName, actionData) => {
  logEvent("USER_ACTION", { actionName, ...actionData });
};

export const trackError = (errorType, errorMessage) => {
  logEvent("ERROR", { errorType, errorMessage });
};

export default {
  logEvent,
  trackPageView,
  trackUserAction,
  trackError,
};