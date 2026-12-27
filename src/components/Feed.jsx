import { Link, useSearchParams } from "react-router-dom";
import DeveloperFeed from "./DeveloperFeed";
import ProjectFeed from "./ProjectFeed";

// the tab is in the URL, so that reloading and the back button keep it
const Feed = () => {
  const [searchParams] = useSearchParams();
  const showProjects = searchParams.get("tab") === "projects";
  // switching tabs keeps the developer filters
  const developerParams = new URLSearchParams(searchParams);
  developerParams.delete("tab");
  const projectParams = new URLSearchParams(searchParams);
  projectParams.set("tab", "projects");

  const renderTab = (to, label, active) => (
    <Link to={to} aria-current={active ? "page" : undefined} className={`tab ${active ? "tab-active" : ""}`}>{label}</Link>
  )

  return (
    // developers: exactly the screen below the navbar, so that the decision buttons are in view
    <div className={`pt-2 ${showProjects ? "" : "flex flex-col h-[calc(100dvh-4rem)] min-h-fit"}`}>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mb-3">
        <h1 className="text-2xl font-bold">Discover</h1>
        <nav aria-label="Feed" className="tabs tabs-box w-fit">
          {renderTab({ pathname: "/", search: developerParams.toString() }, "Developers", !showProjects)}
          {renderTab({ pathname: "/", search: projectParams.toString() }, "Projects", showProjects)}
        </nav>
      </div>
      {showProjects ? <ProjectFeed /> : <DeveloperFeed />}
    </div>
  )
}
export default Feed
