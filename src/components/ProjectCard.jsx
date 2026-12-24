import SkillBadges from "./SkillBadges";

// `header` goes above the project (its owner), `children` below it (actions)
const ProjectCard = ({ project, header, children }) => {
    const { title, description, techStack, repoUrl, liveUrl } = project;

    return (
        <li className="card bg-base-200 shadow-sm">
            <div className="card-body p-5">
                {header}
                <h2 className="card-title block break-words">{title}</h2>
                <p className="break-words whitespace-pre-line">{description}</p>
                <SkillBadges skills={techStack} />
                {(repoUrl || liveUrl) && (
                    <div className="flex flex-wrap gap-4">
                        {liveUrl && <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="link link-primary">Live demo</a>}
                        {repoUrl && <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="link link-primary">Source code</a>}
                    </div>
                )}
                {children}
            </div>
        </li>
    )
}

export default ProjectCard
