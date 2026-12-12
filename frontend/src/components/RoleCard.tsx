import { Link } from "react-router-dom";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

interface RoleCardProps {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
  gradient: string;
}

export function RoleCard({ title, description, to, icon: Icon, gradient }: RoleCardProps) {
  return (
    <Link
      to={to}
      className={`group relative flex h-56 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-300`}
    >
      <Icon
        size={150}
        strokeWidth={1}
        className="absolute -bottom-6 -right-6 text-white/15 transition duration-300 group-hover:scale-110"
      />

      <div className="relative flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-slate-800 shadow">
          <Icon size={22} />
        </div>
        <ArrowUpRight
          size={20}
          className="opacity-70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
        />
      </div>

      <div className="relative">
        <h3 className="text-xl font-bold">{title}</h3>
        <p className="mt-1 text-sm text-white/85">{description}</p>
      </div>
    </Link>
  );
}


