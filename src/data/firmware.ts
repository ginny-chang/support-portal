export interface FirmwareVersion {
  id: string;
  product: string;
  hardware: string;
  version: string;
  status: "Released" | "Draft";
  channel: string;
  notes: string;
}

export const firmwareVersions: FirmwareVersion[] = [
  {
    id: "FW-SB-220",
    product: "TCR Advanced SL",
    hardware: "Display module",
    version: "2.4.1",
    status: "Released",
    channel: "Stable",
    notes: "Released build for the current display hardware.",
  },
  {
    id: "FW-SB-214",
    product: "Defy Advanced Pro",
    hardware: "Shift controller",
    version: "1.9.0",
    status: "Released",
    channel: "Stable",
    notes: "Shift controller firmware for the listed hardware revision.",
  },
  {
    id: "FW-SB-231",
    product: "Propel Advanced SL",
    hardware: "Display module",
    version: "3.0.0-rc1",
    status: "Draft",
    channel: "Preview",
    notes: "Unreleased preview. Hidden from roles that cannot see draft firmware.",
  },
];
