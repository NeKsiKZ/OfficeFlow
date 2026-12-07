export interface CreateReservationPayload {
  spaceId: string
  tenantId: string
  startTime: string
  endTime: string
  serviceIds?: string[]
}

export interface CreateReservationResult {
  reservationId: string
  spaceId: string
  tenantId: string
  startTimeUtc: string
  endTimeUtc: string
  totalCostAmount: number
  currency: string
  status: number
  paymentStatus: PaymentStatus
  paymentDueAtUtc: string
  paidAtUtc: string | null
}

export const ReservationStatus = {
  Pending: 1,
  Confirmed: 2,
  Cancelled: 3,
  Completed: 4,
} as const

export type ReservationStatus =
  (typeof ReservationStatus)[keyof typeof ReservationStatus]

export const PaymentStatus = {
  Unpaid: 1,
  Paid: 2,
} as const

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus]

export interface Reservation {
  id: string
  tenantId: string
  spaceId: string
  spaceName: string
  spaceType: number
  startTimeUtc: string
  endTimeUtc: string
  totalCostAmount: number
  currency: string
  status: ReservationStatus
  paymentStatus: PaymentStatus
  paymentDueAtUtc: string
  paidAtUtc: string | null
  createdAtUtc: string
  notes: string | null
}

export function getReservationStatusLabel(status: ReservationStatus): string {
  switch (status) {
    case ReservationStatus.Pending:
      return 'Pending'
    case ReservationStatus.Confirmed:
      return 'Confirmed'
    case ReservationStatus.Cancelled:
      return 'Cancelled'
    case ReservationStatus.Completed:
      return 'Completed'
    default:
      return 'Unknown'
  }
}

export function canCancelReservation(status: ReservationStatus): boolean {
  return (
    status === ReservationStatus.Pending ||
    status === ReservationStatus.Confirmed
  )
}

export function canConfirmReservation(status: ReservationStatus): boolean {
  return status === ReservationStatus.Pending
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.Unpaid:
      return 'Unpaid'
    case PaymentStatus.Paid:
      return 'Paid'
    default:
      return 'Unknown'
  }
}

export function canPayReservation(
  reservation: Pick<
    Reservation,
    'status' | 'paymentStatus' | 'paymentDueAtUtc'
  >,
  now: Date = new Date(),
): boolean {
  if (
    reservation.status !== ReservationStatus.Pending &&
    reservation.status !== ReservationStatus.Confirmed
  ) {
    return false
  }

  // Missing paymentStatus (older payloads) is treated as unpaid.
  if (
    reservation.paymentStatus != null &&
    Number(reservation.paymentStatus) !== PaymentStatus.Unpaid
  ) {
    return false
  }

  if (!reservation.paymentDueAtUtc) {
    return true
  }

  return new Date(reservation.paymentDueAtUtc).getTime() >= now.getTime()
}
