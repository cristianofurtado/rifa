import type {
  CreateReservationInput,
  RaffleStats,
  Reservation,
  ReservationStatus,
  TicketCell,
} from '../types/raffle';

export interface PublicStateResponse {
  cells: TicketCell[];
  stats: RaffleStats;
}

export interface AdminSessionResponse {
  authenticated: boolean;
  username?: string;
}

export interface AdminReservationsResponse {
  reservations: Reservation[];
  stats: RaffleStats;
  storageMode?: 'd1' | 'json';
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Erro HTTP ${response.status}`;
    try {
      const problem = (await response.json()) as { detail?: string; title?: string };
      message = problem.detail || problem.title || message;
    } catch {
      // keep fallback HTTP status message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchPublicState(): Promise<PublicStateResponse> {
  return requestJson<PublicStateResponse>('/api/public/state');
}

export async function createPublicReservation(
  input: CreateReservationInput
): Promise<Reservation> {
  const data = await requestJson<{ reservation: Reservation }>('/api/reservations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.reservation;
}

export function fetchAdminSession(): Promise<AdminSessionResponse> {
  return requestJson<AdminSessionResponse>('/api/admin/session');
}

export function loginAdmin(username: string, password: string): Promise<AdminSessionResponse> {
  return requestJson<AdminSessionResponse>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function logoutAdmin(): Promise<AdminSessionResponse> {
  return requestJson<AdminSessionResponse>('/api/admin/logout', {
    method: 'POST',
  });
}

export function fetchAdminReservations(): Promise<AdminReservationsResponse> {
  return requestJson<AdminReservationsResponse>('/api/admin/reservations');
}

export async function patchAdminReservationStatus(
  id: string,
  status: ReservationStatus
): Promise<Reservation> {
  const data = await requestJson<{ reservation: Reservation }>(
    `/api/admin/reservations/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
  return data.reservation;
}
