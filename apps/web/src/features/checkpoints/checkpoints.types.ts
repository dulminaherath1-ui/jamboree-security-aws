export type CheckpointStatus = 'active' | 'inactive' | 'maintenance'

export interface Checkpoint {
  id: string
  name: string
  location: string
  status: CheckpointStatus
  /** Number of Rover assignments at this checkpoint, not unique personnel. */
  assignedRovers: number
}
