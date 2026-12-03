import { useEffect, useRef, useState } from "react";
import { Input } from "../ui/input";

const ZA_BOUNDS = {
  north: -22.0,
  south: -35.0,
  west: 16.0,
  east: 33.0,
};

function loadGoogle(apiKey) {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") return reject(new Error("No window"));
    if (window.google && window.google.maps && window.google.maps.places) return resolve(window.google);

    const existing = document.querySelector('script[data-google-maps="1"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google));
      existing.addEventListener("error", reject);
      return;
    }

    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places`;
    s.async = true;
    s.defer = true;
    s.dataset.googleMaps = "1";
    s.onload = () => resolve(window.google);
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

export default function GoogleAddressInput({
  apiKey,
  defaultValue = "",
  onSelect,
  country = "za",
}) {
  const inputRef = useRef(null);
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue || "");
  }, [defaultValue]);

  useEffect(() => {
    let autocomplete;
    let listener;

    const run = async () => {
      if (!apiKey || !inputRef.current) return;

      const g = await loadGoogle(apiKey);

      const bounds = new g.maps.LatLngBounds(
        new g.maps.LatLng(ZA_BOUNDS.south, ZA_BOUNDS.west),
        new g.maps.LatLng(ZA_BOUNDS.north, ZA_BOUNDS.east)
      );

      autocomplete = new g.maps.places.Autocomplete(inputRef.current, {
        fields: ["address_components", "geometry", "name", "formatted_address"],
        componentRestrictions: { country },
        strictBounds: true,
        bounds,
        types: ["address"],
      });

      listener = autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place) return;

        setValue(place.formatted_address || place.name || "");

        const addressComponents =
          place.address_components?.map((c) => ({
            longText: c.long_name,
            shortText: c.short_name,
            types: c.types,
          })) || [];

        const wrapped = {
          addressComponents,
          location: place.geometry?.location || null,
          geometry: place.geometry || null,
          formattedAddress: place.formatted_address || "",
          name: place.name || "",
        };

        onSelect?.(wrapped);
      });
    };

    run();

    return () => {
      try {
        if (listener) listener.remove();
      } catch {}
      try {
        if (autocomplete && window.google && window.google.maps && window.google.maps.event) {
          window.google.maps.event.clearInstanceListeners(autocomplete);
        }
      } catch {}
    };
  }, [apiKey, country, onSelect]);

  return (
    <Input
      ref={inputRef}
      className="mt-1 bg-white"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      placeholder="Start typing an address in South Africa"
      autoComplete="off"
    />
  );
}
