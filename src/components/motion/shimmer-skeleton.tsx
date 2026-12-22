import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-warm-shimmer rounded-lg", className)}
    />
  );
}

function HeaderSkeleton() {
  return (
    <div className="sticky top-0 z-40 w-full border-b border-warm-stone/80 bg-warm-paper/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3.5">
        <Skeleton className="h-7 w-28 rounded-full" />
        <div className="hidden items-center gap-7 md:flex">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-28 rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading authentication screen"
      className="w-full max-w-md rounded-2xl border border-warm-stone bg-card-surface p-6 shadow-[0_14px_36px_-18px_rgba(79,122,101,0.14)] sm:p-7"
    >
      <div className="mb-6 flex flex-col items-center gap-2.5">
        <Skeleton className="h-8 w-44 rounded-full" />
        <Skeleton className="h-4 w-64 rounded-full" />
      </div>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-14 rounded-full" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20 rounded-full" />
          <Skeleton className="h-11 w-full rounded-lg" />
        </div>
        <Skeleton className="mt-1 h-11 w-full rounded-full" />
        <Skeleton className="mx-auto h-4 w-48 rounded-full" />
      </div>
    </div>
  );
}

export function BoardPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading Open Board"
      className="flex min-h-screen flex-col bg-warm-paper"
    >
      <HeaderSkeleton />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-6 py-9">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-9 w-44 rounded-full" />
            <Skeleton className="h-4 w-96 max-w-full rounded-full" />
          </div>
          <Skeleton className="h-7 w-32 rounded-full" />
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-10 w-80 max-w-full rounded-full" />
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-8 w-20 shrink-0 rounded-full" />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="flex flex-col justify-between gap-6 rounded-2xl border border-warm-stone bg-card-surface p-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="flex flex-col gap-1.5">
                      <Skeleton className="h-3.5 w-24 rounded-full" />
                      <Skeleton className="h-3 w-12 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-full rounded-full" />
                  <Skeleton className="h-4 w-4/5 rounded-full" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded-full" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function RoomsListSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading My Rooms"
      className="flex min-h-screen flex-col bg-warm-paper"
    >
      <HeaderSkeleton />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-6 py-9">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-40 rounded-full" />
          <Skeleton className="h-4 w-72 rounded-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="flex flex-col gap-5 rounded-2xl border border-warm-stone bg-card-surface p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-4 w-28 rounded-full" />
                </div>
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton className="h-5 w-4/5 rounded-full" />
              <Skeleton className="h-10 w-36 rounded-full" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export function RoomDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading private room"
      className="flex h-dvh flex-col overflow-hidden bg-warm-paper"
    >
      <div className="shrink-0 border-b border-warm-stone/80 bg-warm-paper/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-3 lg:grid-cols-12">
          <div className="flex items-center gap-2.5 lg:col-span-4">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-28 rounded-full" />
              <Skeleton className="h-4 w-20 rounded-full" />
            </div>
          </div>
          <div className="order-3 col-span-2 flex flex-col gap-1.5 lg:order-2 lg:col-span-5 lg:px-4">
            <Skeleton className="h-3.5 w-full rounded-full" />
            <Skeleton className="h-2.5 w-full rounded-full" />
          </div>
          <div className="order-2 flex justify-end lg:order-3 lg:col-span-3">
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </div>
      </div>

      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 overflow-hidden">
        <div className="flex w-full flex-col gap-4 border-r border-warm-stone bg-card-surface p-6 lg:w-[55%]">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <div className="flex flex-1 flex-col justify-end gap-3">
            <Skeleton className="h-14 w-3/5 rounded-2xl" />
            <Skeleton className="h-14 w-1/2 self-end rounded-2xl" />
            <Skeleton className="h-12 w-2/3 rounded-2xl" />
          </div>
          <Skeleton className="h-10 w-full rounded-full" />
        </div>
        <div className="hidden flex-col gap-4 bg-warm-paper p-6 lg:flex lg:w-[45%]">
          <Skeleton className="h-7 w-40 rounded-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <div className="mt-auto">
            <Skeleton className="h-11 w-full rounded-full" />
          </div>
        </div>
      </main>
    </div>
  );
}
