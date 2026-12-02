import type { Room, Booking } from '@/types';

export const rooms: Room[] = [
  { id: 'r1', name: 'Aurora 101', building: 'Aurora Hall', capacity: 40, blocked: false },
  {
    id: 'r2',
    name: 'Aurora 102',
    building: 'Aurora Hall',
    capacity: 30,
    blocked: true,
    blockedReason: 'HVAC maintenance until 6 PM',
  },
  { id: 'r3', name: 'Beacon 201', building: 'Beacon Center', capacity: 50, blocked: false },
  { id: 'r4', name: 'Cedar 305', building: 'Cedar Pavilion', capacity: 20, blocked: false },
  { id: 'r5', name: 'Dawn 110', building: 'Dawn Labs', capacity: 25, blocked: false },
];

export const bookings: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, title: 'Intro to Algorithms', owner: 'Prof. Lin' },
  { id: 'b2', roomId: 'r1', start: 720, end: 780, title: 'Faculty Sync', owner: 'Dept. Chair' },
  { id: 'b3', roomId: 'r3', start: 480, end: 540, title: 'Open Lecture', owner: 'Dr. Okafor' },
  { id: 'b4', roomId: 'r3', start: 840, end: 900, title: 'Research Seminar', owner: 'Dr. Okafor' },
  { id: 'b5', roomId: 'r4', start: 600, end: 660, title: 'Study Group', owner: 'CS Club' },
  { id: 'b6', roomId: 'r5', start: 900, end: 960, title: 'Lab Session', owner: 'Prof. Reyes' },
];
