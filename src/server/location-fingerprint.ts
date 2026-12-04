import { sha256 } from "./crypto";

type Coordinate = number | string | { toString(): string } | null;

type LocationFields = {
  city: string;
  area: string;
  address: string;
  latitude: Coordinate;
  longitude: Coordinate;
};

const normalize = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const coordinate = (value: Coordinate) => value === null ? null : Number(value).toFixed(6);

export function locationFingerprint(location: LocationFields) {
  return sha256(JSON.stringify([
    normalize(location.city),
    normalize(location.area),
    normalize(location.address),
    coordinate(location.latitude),
    coordinate(location.longitude),
  ]));
}
