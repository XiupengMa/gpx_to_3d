export interface PrintBedPreset {
  id: string;
  label: string;
  widthMm: number;
  depthMm: number;
}

export const PRINT_BED_PRESETS: PrintBedPreset[] = [
  { id: "bambu-x1c", label: "Bambu Lab X1C / X1 / X1E (256×256)", widthMm: 256, depthMm: 256 },
  { id: "bambu-p1s", label: "Bambu Lab P1S / P1P (256×256)", widthMm: 256, depthMm: 256 },
  { id: "bambu-a1", label: "Bambu Lab A1 (256×256)", widthMm: 256, depthMm: 256 },
  { id: "bambu-a1-mini", label: "Bambu Lab A1 mini (180×180)", widthMm: 180, depthMm: 180 },
  { id: "prusa-mk4", label: "Prusa MK4 / MK3S (250×210)", widthMm: 250, depthMm: 210 },
  { id: "ender3", label: "Creality Ender 3 (220×220)", widthMm: 220, depthMm: 220 },
  { id: "custom", label: "Custom size", widthMm: 200, depthMm: 200 },
];

export function getPrintBedPreset(id: string): PrintBedPreset {
  return (
    PRINT_BED_PRESETS.find((p) => p.id === id) ??
    PRINT_BED_PRESETS[PRINT_BED_PRESETS.length - 1]
  );
}
