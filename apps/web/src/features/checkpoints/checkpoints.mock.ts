import type { Checkpoint } from './checkpoints.types'

// DEMO DATA ONLY: All checkpoints, locations, and Rover assignments are fictional.
// These records do not represent live operations or real personnel.
export const demoCheckpoints: readonly Checkpoint[] = [
  { id: 'CP-01', name: 'North Gate', location: 'North perimeter', status: 'active', assignedRovers: 4 },
  { id: 'CP-02', name: 'South Gate', location: 'South perimeter', status: 'active', assignedRovers: 3 },
  { id: 'CP-03', name: 'East Gate', location: 'East perimeter', status: 'active', assignedRovers: 2 },
  { id: 'CP-04', name: 'West Gate', location: 'West perimeter', status: 'active', assignedRovers: 4 },
  { id: 'CP-05', name: 'Welcome Plaza', location: 'Arrival zone', status: 'active', assignedRovers: 3 },
  { id: 'CP-06', name: 'Registration Hall', location: 'Arrival zone', status: 'active', assignedRovers: 2 },
  { id: 'CP-07', name: 'Main Arena', location: 'Central grounds', status: 'active', assignedRovers: 4 },
  { id: 'CP-08', name: 'Activity Village', location: 'Central grounds', status: 'active', assignedRovers: 2 },
  { id: 'CP-09', name: 'Cedar Camp', location: 'Camp zone A', status: 'active', assignedRovers: 3 },
  { id: 'CP-10', name: 'Maple Camp', location: 'Camp zone B', status: 'active', assignedRovers: 2 },
  { id: 'CP-11', name: 'Pine Camp', location: 'Camp zone C', status: 'inactive', assignedRovers: 0 },
  { id: 'CP-12', name: 'Lakeside Trail', location: 'Recreation zone', status: 'inactive', assignedRovers: 0 },
  { id: 'CP-13', name: 'Service Entrance', location: 'Logistics zone', status: 'maintenance', assignedRovers: 0 },
  { id: 'CP-14', name: 'Supply Depot', location: 'Logistics zone', status: 'maintenance', assignedRovers: 0 },
  { id: 'CP-15', name: 'Dining Pavilion', location: 'Community zone', status: 'active', assignedRovers: 3 },
  { id: 'CP-16', name: 'Medical Centre', location: 'Support zone', status: 'active', assignedRovers: 3 },
]
