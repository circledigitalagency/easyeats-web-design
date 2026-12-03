import { Loader } from "@googlemaps/js-api-loader";

let loaderPromise = null;
let cachedKey = null;

export function loadGoogleMaps(apiKey) {
  if (!apiKey) return Promise.reject(new Error("Missing Google Maps API key"));

  if (cachedKey && cachedKey !== apiKey) loaderPromise = null;
  cachedKey = apiKey;

  if (!loaderPromise) {
    const loader = new Loader({
      apiKey,
      version: "weekly",
    });

    loaderPromise = (async () => {
      await loader.load(); 
      await google.maps.importLibrary("places");
      return window.google;
    })();
  }

  return loaderPromise;
}