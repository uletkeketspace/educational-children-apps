import { useCallback, useEffect, useState, type DragEvent } from "react";
import { api, messageOf, type ProjectSummary } from "./api";

export function Home() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      setProjects(await api.projects());
    } catch (e) {
      setError(messageOf(e));
    }
  }, []);

  useEffect(() => void refresh(), [refresh]);

  const working = projects?.some((p) => p.job.status === "queued" || p.job.status === "running");
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(refresh, 1000);
    return () => clearInterval(timer);
  }, [working, refresh]);

  /** Run an action, show its error if it fails, then refresh the list. */
  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (e) {
      setError(messageOf(e));
    }
    await refresh();
  }

  async function importFile(file: File | undefined) {
    if (!file || importing) return;
    setError("");
    setImporting(true);
    try {
      const { id } = await api.importPdf(file);
      location.hash = `/project/${id}`;
    } catch (e) {
      setError(messageOf(e));
      setImporting(false);
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void importFile(event.dataTransfer.files[0]);
  }

  return (
    <main className="home">
      <h1>Annotate My PDF</h1>
      <label
        className={`drop ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          disabled={importing}
          onChange={(e) => {
            void importFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <span className="button primary">{importing ? "Importing…" : "Choose a PDF"}</span>
        <span className="drop-hint">or drop one here. It stays on your computer.</span>
      </label>
      {error && <p role="alert" className="error">{error}</p>}

      {projects && projects.length > 0 && (
        <>
          <h2>Your PDFs</h2>
          <ul className="projects">
            {projects.map((project) => (
              <ProjectRow key={project.id} project={project} run={run} />
            ))}
          </ul>
          <button
            className="quiet danger"
            onClick={() => {
              if (confirm("Delete every imported PDF and every note? This can't be undone.")) {
                void run(api.deleteEverything);
              }
            }}
          >
            Delete all my data
          </button>
        </>
      )}
    </main>
  );
}

function ProjectRow({ project, run }: { project: ProjectSummary; run: (a: () => Promise<unknown>) => void }) {
  const { job } = project;
  const notes = `${project.note_count} ${project.note_count === 1 ? "note" : "notes"}`;
  return (
    <li>
      <a href={`#/project/${project.id}`}>
        <bdi>{project.title}</bdi>
        <small>
          {job.status === "done" && notes}
          {job.status === "failed" && <span className="error">{job.error}</span>}
          {(job.status === "queued" || job.status === "running") &&
            `Reading the words… ${Math.round(job.progress * 100)}%`}
        </small>
      </a>
      {job.status === "failed" && <button onClick={() => run(() => api.retry(job.id))}>Try again</button>}
      <button
        className="quiet danger"
        aria-label={`Delete ${project.title}`}
        onClick={() => {
          if (confirm(`Delete “${project.title}” and its ${notes}? This can't be undone.`)) {
            run(() => api.deleteProject(project.id));
          }
        }}
      >
        Delete
      </button>
    </li>
  );
}
