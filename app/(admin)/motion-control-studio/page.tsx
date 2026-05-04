import { MotionControlStudioScreen } from "@/components/MotionControlStudioScreen";
import { PageHeader } from "@/components/ui/page-header";

export default function MotionControlStudioPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Motion Control Studio"
        description="Extract video frames, optionally replace face on a selected frame, then transfer reference motion into a final generated video."
      />
      <MotionControlStudioScreen />
    </div>
  );
}
