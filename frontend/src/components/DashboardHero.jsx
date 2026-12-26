
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Users,
  FolderKanban,
  ClipboardList,
  BriefcaseBusiness,
  CalendarDays,
  Sparkles,
} from "lucide-react";

function DashboardHero() {
  const username = localStorage.getItem("username") || "User";

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const features = [
    {
      title: "Team Management",
      description: "Connect and manage your team members.",
      icon: Users,
      path: "/team",
    },
    {
      title: "Project Workspace",
      description: "Organize and track your projects.",
      icon: FolderKanban,
      path: "/projects",
    },
    {
      title: "Task Management",
      description: "Stay organized and manage daily tasks.",
      icon: ClipboardList,
      path: "/tasks",
    },
  ];

  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#E8EFE9] via-[#DCE6DF] to-[#C9D8CE] border border-[#CCD9D0] p-8 md:p-10 text-[#263B35] shadow-sm">

      {/* Background Decoration */}
      <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full bg-[#A8BDAE]/30 blur-3xl" />
      <div className="absolute -bottom-32 right-1/3 h-72 w-72 rounded-full bg-[#8DA795]/20 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">

        {/* Left Content */}
        <div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#B9CCBE] bg-white/60 px-3 py-1.5 text-xs font-semibold text-[#426653] mb-6">
            <Sparkles size={14} />
            YOUR DIGITAL WORKSPACE
          </div>

          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight text-[#263B35]">
            Welcome back,
            <span className="block text-[#426653] mt-1">
              {username}!
            </span>
          </h1>

          <p className="mt-5 max-w-lg text-sm md:text-base leading-7 text-[#596C62]">
            Everything your team needs to work better together.
            Manage people, organize projects, and stay on top of
            your daily work from one central workspace.
          </p>

          <div className="mt-6 flex items-center gap-2 text-sm font-medium text-[#52665A]">
            <CalendarDays size={17} />
            {today}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">

            <Link
              to="/team"
              className="inline-flex items-center gap-2 rounded-lg bg-[#344E41] px-5 py-3 text-sm font-semibold text-white hover:bg-[#263B35] transition"
            >
              Explore Workspace
              <ArrowUpRight size={17} />
            </Link>

            <Link
              to="/projects"
              className="inline-flex items-center gap-2 rounded-lg border border-[#B9CCBE] bg-white/70 px-5 py-3 text-sm font-medium text-[#344E41] hover:bg-white transition"
            >
              View Projects
            </Link>

          </div>
        </div>

        {/* Right Content */}
        <div className="rounded-2xl border border-[#CFDCD1] bg-white/60 p-5 md:p-6 shadow-sm">

          <div className="flex items-center justify-between mb-6">

            <div>
              <h2 className="text-lg font-semibold text-[#263B35]">
                Workspace Overview
              </h2>

              <p className="text-xs text-[#64766A] mt-1">
                Your workspace at a glance
              </p>
            </div>

            <div className="rounded-xl bg-[#DCE6DF] p-3 text-[#426653]">
              <BriefcaseBusiness size={23} />
            </div>

          </div>

          <div className="space-y-3">

            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <Link
                  key={feature.title}
                  to={feature.path}
                  className="group flex items-center gap-4 rounded-xl border border-[#CFDCD1] bg-white/70 p-4 hover:bg-white hover:shadow-sm transition"
                >

                  <div className="rounded-lg bg-[#DCE6DF] p-3 text-[#426653]">
                    <Icon size={21} />
                  </div>

                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-[#263B35]">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-xs text-[#64766A]">
                      {feature.description}
                    </p>
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-[#52665A] group-hover:translate-x-1 group-hover:-translate-y-1 transition"
                  />

                </Link>
              );
            })}

          </div>
        </div>

      </div>
    </section>
  );
}

export default DashboardHero;