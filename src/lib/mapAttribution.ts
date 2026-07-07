import type { MapLayer } from "./mapTiles";

export function mapAttribution(layer: MapLayer): string {
  switch (layer) {
    case "street":
      return "© OpenStreetMap contributors";
    case "satellite":
      return "Imagery © Esri, Maxar, Earthstar Geographics";
    case "terrain":
      return "© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)";
  }
}
