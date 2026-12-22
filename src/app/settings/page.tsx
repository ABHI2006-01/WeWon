import type { Metadata } from "next";
import { getWorkspaceContext } from "@/lib/queries/workspace";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { DisclaimerFooter } from "@/components/disclaimer-footer";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  const workspace = await getWorkspaceContext("/settings");

  if (!workspace) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-paper text-charcoal">
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-6 py-16">
          <Card className="w-full p-8 text-center">
            <h1 className="font-serif text-[26px] font-semibold leading-8 text-charcoal">
              Profile not found
            </h1>
          </Card>
        </main>
        <DisclaimerFooter />
      </div>
    );
  }

  return (
    <SettingsClient
      profile={workspace.profile}
      activeRoomCount={workspace.activeRoomCount}
      activeItemCount={workspace.activeItemCount}
    />
  );
}
