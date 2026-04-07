import type { RequestSource } from "../../api/types";

const LABELS: Record<RequestSource, string> = {
  auto: "Авто",
  auto_edited: "Авто+П",
  manual: "Ручное",
};

export default function SourcePill({ source }: { source: RequestSource }) {
  return <span className="text-sm text-on-surface">{LABELS[source]}</span>;
}
