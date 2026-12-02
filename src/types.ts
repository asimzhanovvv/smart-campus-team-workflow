export type Room = {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
  blockedReason?: string;
};

export type Booking = {
  id: string;
  roomId: string;
  start: number; // minutes from midnight
  end: number;
  title: string;
  owner: string;
};

export type CheckResult =
  | { status: 'available' }
  | { status: 'unavailable'; reasons: string[] };
