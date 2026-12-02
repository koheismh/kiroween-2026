// Site data contract: types only. Produced by the site build, consumed by the apps and pages.
import type { RulePack } from "./model.js";
import type { ImpactReport } from "./impact.js";

export type BuildMode = "development" | "release";

export interface ApprovalInfo {
  status: "verified" | "not-approved" | "failed";
  keyId?: string;
  packDigest?: string;
  code?: string;
  detail?: string;
}

export interface OutputMeta {
  label: string;
  unit: "JPY" | "USD" | "count";
  scale: number;
  per: string;
}

export interface EvidenceEntry {
  citationId: string;
  ruleVersion: string;
  snapshotId: string;
  sha256: string;
  url: string;
  publisher: string;
  quote: string;
  translation: string | null;
  interpretation: string | null;
  unresolved: string[];
}

export interface AppSiteData {
  appId: string;
  buildMode: BuildMode;
  approval: ApprovalInfo;
  pack: RulePack;
  packDigest: string;
  outputs: Record<string, OutputMeta>;
  evidence: EvidenceEntry[];
  impact: ImpactReport;
  builtFrom: { commit: string };
}
