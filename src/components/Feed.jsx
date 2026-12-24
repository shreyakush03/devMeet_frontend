import { Link, useSearchParams } from "react-router-dom";
import DeveloperFeed from "./DeveloperFeed";
import ProjectFeed from "./ProjectFeed";

// the tab is in the URL, so that reloading and the back button keep it
const Feed = () => {
  const [searchParams] = useSearchParams();
  const showProjects = searchParams.get("tab") === "projects";

  const renderTab = (to, label, active) => (
    <Link to={to} aria-current={active ? "page" : undefined} className={`tab ${active ? "tab-active" : ""}`}>{label}</Link>
  )

  return (
    <div className="pt-8">
      <h1 className="text-2xl font-bold text-center mb-4">Discover</h1>
      <nav aria-label="Feed" className="tabs tabs-box w-fit mx-auto mb-6">
        {renderTab("/", "Developers", !showProjects)}
        {renderTab("/?tab=projects", "Projects", showProjects)}
      </nav>
      {showProjects ? <ProjectFeed /> : <DeveloperFeed />}
    </div>
  )
}
export default Feed
