import React from "react";
import { Link } from "react-router-dom";
import { Flame } from "lucide-react";
export function Logo() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 text-2xl font-black tracking-tight"
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-white">
        <Flame size={23} />
      </span>
      ignite<span className="text-accent">.</span>
    </Link>
  );
}
