import type { Checkpoint, CheckpointStatus } from '../checkpoints/checkpoints.types'

interface DashboardProps {
  checkpoints: readonly Checkpoint[]
}

const statusLabels = {
  active: 'Active',
  inactive: 'Inactive',
  maintenance: 'Maintenance',
} satisfies Record<CheckpointStatus, string>

function Dashboard({ checkpoints }: DashboardProps) {
  const totalCheckpoints = checkpoints.length
  const activeCheckpoints = checkpoints.filter(
    (checkpoint) => checkpoint.status === 'active',
  ).length
  const assignedRovers = checkpoints.reduce(
    (total, checkpoint) => total + checkpoint.assignedRovers,
    0,
  )

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>

      <header className="app-header">
        <div className="header-content">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">HQ</span>
            <div>
              <p className="brand-name">Jamboree Security</p>
              <p className="brand-detail">Headquarters</p>
            </div>
          </div>
          <span className="demo-badge">Demo environment</span>
        </div>
      </header>

      <main id="main-content" className="dashboard" tabIndex={-1}>
        <div className="page-heading">
          <p className="eyebrow">Security operations</p>
          <h1>HQ Dashboard</h1>
          <p className="page-description">
            An overview of checkpoint coverage and Rover assignments.
          </p>
        </div>

        <aside className="demo-notice" aria-label="Demo data notice">
          <strong>Demo data only.</strong> All checkpoints, locations, and Rover
          assignments are fictional. This dashboard does not show live operations.
        </aside>

        <section className="summary-section" aria-labelledby="summary-heading">
          <h2 id="summary-heading" className="sr-only">Checkpoint summary</h2>
          <dl className="summary-grid">
            <div className="summary-card">
              <dt>Total checkpoints</dt>
              <dd>{totalCheckpoints}</dd>
              <dd className="summary-detail">Across all locations</dd>
            </div>
            <div className="summary-card">
              <dt>Active checkpoints</dt>
              <dd>{activeCheckpoints}</dd>
              <dd className="summary-detail">Currently marked active</dd>
            </div>
            <div className="summary-card">
              <dt>Assigned Rovers</dt>
              <dd>{assignedRovers}</dd>
              <dd className="summary-detail">Total checkpoint assignments</dd>
            </div>
          </dl>
        </section>

        <section className="overview" aria-labelledby="overview-heading">
          <div className="overview-heading">
            <div>
              <h2 id="overview-heading">Checkpoint overview</h2>
              <p>Status and assigned Rover counts for each checkpoint.</p>
            </div>
            <span className="record-count">
              {totalCheckpoints} {totalCheckpoints === 1 ? 'checkpoint' : 'checkpoints'}
            </span>
          </div>

          {totalCheckpoints === 0 ? (
            <div className="empty-state">
              <h3>No checkpoints to display</h3>
              <p>Checkpoint status and Rover assignments will appear here when data is available.</p>
            </div>
          ) : (
            <>
              <p id="table-scroll-hint" className="table-hint">
                On smaller screens, scroll the table horizontally to view all columns.
              </p>
              <div
                className="table-scroll"
                role="region"
                aria-label="Checkpoint overview table"
                aria-describedby="table-scroll-hint"
                tabIndex={0}
              >
                <table>
                  <caption className="sr-only">
                    Fictional demo checkpoints with their IDs, locations, statuses, and assigned Rover counts.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">Checkpoint</th>
                      <th scope="col">Location</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="numeric">Assigned Rovers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {checkpoints.map((checkpoint) => (
                      <tr key={checkpoint.id}>
                        <td className="checkpoint-id">{checkpoint.id}</td>
                        <th scope="row">{checkpoint.name}</th>
                        <td>{checkpoint.location}</td>
                        <td>
                          <span className={`status-badge status-${checkpoint.status}`}>
                            <span className="status-dot" aria-hidden="true" />
                            {statusLabels[checkpoint.status]}
                          </span>
                        </td>
                        <td className="numeric">{checkpoint.assignedRovers}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <footer className="dashboard-footer">
          Jamboree Security HQ <span aria-hidden="true">·</span> Portfolio demonstration
        </footer>
      </main>
    </div>
  )
}

export default Dashboard
