import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl items-center px-6">
      <div className="w-full space-y-6">
        <EmptyState
          title="Record not found"
          description="The page or resource you requested does not exist or may have been archived."
        />
        <div className="flex justify-center">
          <Link href="/dashboard">
            <Button>Back to dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
