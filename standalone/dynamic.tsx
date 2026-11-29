/** Erstatter `next/dynamic` i den statiske demosiden: Mapbox er ikke med der, så komponenten blir tom. */
export default function dynamic() {
  return function Empty() {
    return null;
  };
}
