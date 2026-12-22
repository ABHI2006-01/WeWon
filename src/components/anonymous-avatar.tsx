"use client";

import { useMemo } from "react";
import { createAvatar } from "@dicebear/core";
import { shapes } from "@dicebear/collection";
import { cn } from "@/lib/utils";

interface AnonymousAvatarProps {
  seed: string;
  alias: string;
  size?: number;
  className?: string;
}

export function AnonymousAvatar({
  seed,
  alias,
  size = 32,
  className,
}: AnonymousAvatarProps) {
  const dataUri = useMemo(() => {
    const avatar = createAvatar(shapes, {
      seed,
      size: Math.max(size * 2, 64),
      backgroundColor: ["EEF4F0", "FDF6EB", "F2F0ED", "E4EDE7", "F8ECDC"],
      shape1Color: ["4F7A65", "E69F45", "3C6753", "C5832B", "5E6862"],
      shape2Color: ["E69F45", "4F7A65", "7A9E8C", "DDA15E", "244F3C"],
      shape3Color: ["FFFFFF", "EEF4F0", "FDF6EB", "242926"],
    });
    return avatar.toDataUri();
  }, [seed, size]);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 overflow-hidden rounded-full border border-warm-stone bg-sage-tint",
        className
      )}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={dataUri}
        alt={`${alias} geometric avatar`}
        width={size}
        height={size}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
