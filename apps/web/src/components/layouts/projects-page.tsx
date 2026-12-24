import type { ProjectRead } from '@kugelblitz104/habit-tracker-data/api';
import { AppHeader } from '@/components/layouts/app-header';
import { CARD_SURFACE_STYLE } from '@/components/ui/surface-styles';
import { QueryState } from '@/components/ui/query-state';
import { Switch } from '@headlessui/react';
import { useCreateProject } from '@kugelblitz104/habit-tracker-data/features/projects/api/create-projects';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { ProjectCaptureForm } from '@/features/projects/components/project-capture-form';
import { randomProjectColor } from '@/features/projects/utils/project-colors';
import { CaptureBar } from '@/features/tasks/components/capture-bar';
import { useAuth } from '@/lib/auth-context';
import { PAGE_MAX_WIDTH } from '@/lib/layout';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'react-toastify';
import { projectDetailPath } from '@/lib/entity-ref';

/** Grid card shared by the active and archived sections. */
const ProjectCard = ({ project }: { project: ProjectRead }) => {
    const openCount = project.open_count ?? 0;
    const doneCount = project.done_count ?? 0;
    return (
        <Link
            to={projectDetailPath(project)}
            className={`flex items-center gap-3 rounded-card border p-4 transition-colors hover:bg-white/5 ${
                project.archived ? 'opacity-60' : ''
            }`}
            style={CARD_SURFACE_STYLE}
        >
            <span
                className='inline-block h-3.5 w-3.5 shrink-0 rounded-sm'
                style={{ backgroundColor: project.color }}
            />
            <div className='min-w-0'>
                <div className='truncate font-display text-lead font-medium text-text-primary'>
                    {project.name}
                </div>
                <div className='mt-0.5 font-mono text-meta text-text-muted'>
                    {openCount} open · {doneCount} done
                </div>
            </div>
        </Link>
    );
};

export const ProjectsPage = () => {
    const { activeProfileId } = useAuth();
    // Fetch archived too and split client-side, mirroring the habits dashboard's
    // "Archived" filter chip convention (hidden by default, revealed on toggle).
    const projectsQuery = useProjects({ profileId: activeProfileId, includeArchived: true });
    const createProject = useCreateProject();
    const [showArchived, setShowArchived] = useState(false);
    // Set by the capture bar's Shift+Enter / + path; swaps the bar for the
    // expanded ProjectCaptureForm.
    const [captureName, setCaptureName] = useState<string | null>(null);

    const allProjects = projectsQuery.data?.projects ?? [];
    const projects = allProjects.filter((p) => !p.archived);
    const archivedProjects = allProjects.filter((p) => p.archived);

    // Quick-capture create path: name only, with a sensible random palette color.
    // Color/notes are editable afterwards on the project view.
    const handleCaptureProject = async (name: string) => {
        if (!activeProfileId) return;
        try {
            await createProject.mutateAsync({
                profile_id: activeProfileId,
                name,
                color: randomProjectColor()
            });
            toast.success('Project created');
        } catch (error) {
            toast.error(apiErrorMessage(error, 'Failed to create project. Please try again.'));
            // Re-throw so the capture bar keeps the typed text for a retry.
            throw error;
        }
    };

    return (
        <div className='min-h-screen' style={{ backgroundColor: 'transparent' }}>
            <AppHeader maxWidthClass={PAGE_MAX_WIDTH} />
            <div className={`mx-auto px-5 py-7 md:px-7 ${PAGE_MAX_WIDTH}`}>
                {archivedProjects.length > 0 && (
                    <div className='mb-5 flex items-center justify-end'>
                        <label className='flex cursor-pointer items-center gap-2'>
                            <span
                                className={`font-mono text-label uppercase tracking-[0.12em] ${
                                    showArchived ? 'text-habit-label' : 'text-text-muted'
                                }`}
                            >
                                Archived ({archivedProjects.length})
                            </span>
                            <Switch
                                checked={showArchived}
                                onChange={setShowArchived}
                                aria-label='Show archived projects'
                                className='relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full border outline-none transition-colors focus-visible:opacity-80'
                                style={{
                                    borderColor: showArchived
                                        ? 'var(--color-habit-accent)'
                                        : 'var(--habit-container-border)',
                                    backgroundColor: showArchived
                                        ? 'var(--color-habit-accent)'
                                        : 'transparent'
                                }}
                            >
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none inline-block h-3 w-3 rounded-full transition-transform'
                                    style={{
                                        backgroundColor: '#eef3f7',
                                        transform: showArchived
                                            ? 'translateX(16px)'
                                            : 'translateX(2px)'
                                    }}
                                />
                            </Switch>
                        </label>
                    </div>
                )}

                {captureName !== null && activeProfileId ? (
                    <ProjectCaptureForm
                        profileId={activeProfileId}
                        initialName={captureName}
                        onClose={() => setCaptureName(null)}
                    />
                ) : (
                    <CaptureBar
                        onCapture={handleCaptureProject}
                        onExpand={setCaptureName}
                        disabled={!activeProfileId}
                        isPending={createProject.isPending}
                        placeholder='Add a project'
                    />
                )}

                <QueryState
                    isError={projectsQuery.isError}
                    isLoading={projectsQuery.isLoading}
                    errorMessage='Failed to load projects.'
                    loadingMessage='Loading projects…'
                    size='md'
                />

                {!projectsQuery.isLoading && !projectsQuery.isError && allProjects.length === 0 && (
                    <p className='font-mono text-meta text-text-faint'>
                        No projects yet. Type a name above to create one.
                    </p>
                )}

                {projects.length > 0 && (
                    // grid-cols-[minmax(0,1fr)]: the one-column (phone) case must
                    // declare a 0-min track, or a card's truncated name floors the
                    // implicit `auto` column at its full text width and the page
                    // scrolls sideways.
                    <div className='grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2'>
                        {projects.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                )}

                {showArchived && archivedProjects.length > 0 && (
                    <section className='mt-[30px]'>
                        <h2 className='mb-2.5 font-mono text-meta font-semibold uppercase tracking-[0.16em] text-text-muted'>
                            Archived
                        </h2>
                        <div className='grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2'>
                            {archivedProjects.map((project) => (
                                <ProjectCard key={project.id} project={project} />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
};
