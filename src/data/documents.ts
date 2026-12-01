export interface TechnicalDocument {
  id: string;
  title: string;
  product: string;
  revision: string;
  type: string;
  language: string;
  effectiveDate: string;
  bomId: string;
  summary: string;
}

export const documents: TechnicalDocument[] = [
  {
    id: "DOC-SB-1001",
    title: "TCR Advanced SL service manual",
    product: "TCR Advanced SL",
    revision: "C",
    type: "Service manual",
    language: "English",
    effectiveDate: "2026-01-15",
    bomId: "BOM-SB-26014",
    summary: "Frame and dropout service steps for revision C.",
  },
  {
    id: "DOC-SB-1008",
    title: "Disc brake hose replacement",
    product: "Defy Advanced Pro",
    revision: "B",
    type: "Procedure",
    language: "English",
    effectiveDate: "2025-11-02",
    bomId: "BOM-SB-26022",
    summary: "Hose routing and bleed notes for the disc brake assembly.",
  },
  {
    id: "DOC-SB-1014",
    title: "Wheelset bearing inspection",
    product: "Propel Advanced SL",
    revision: "A",
    type: "Inspection",
    language: "English",
    effectiveDate: "2026-03-01",
    bomId: "BOM-SB-26031",
    summary: "Hub bearing check before a spare part swap.",
  },
];
