import { useParams } from "react-router";
import { useProfile } from "@/pages/ProfileLayout";
import { PANEL_COMPONENTS } from "@/lib/collectors";
import JsonPanel from "@/components/panels/JsonPanel";

export default function PanelPage() {
  const { panel } = useParams<{ panel: string }>();
  const profile = useProfile();

  if (!panel) return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const PanelComponent: React.ComponentType<any> =
    PANEL_COMPONENTS[panel] ?? JsonPanel;
  const data = profile.collectors[panel] ?? {};

  return <PanelComponent data={data} />;
}
