const MP_REJECTION_MESSAGES: Record<string, string> = {
  cc_rejected_insufficient_amount: 'Fondos insuficientes en la tarjeta',
  cc_rejected_call_for_authorize: 'El banco requiere autorización del titular',
  cc_rejected_card_disabled: 'Tarjeta inhabilitada o sin activar',
  cc_rejected_bad_filled_card_number: 'Número de tarjeta incorrecto',
  cc_rejected_bad_filled_date: 'Fecha de vencimiento incorrecta',
  cc_rejected_bad_filled_other: 'Datos de tarjeta incorrectos',
  cc_rejected_bad_filled_security_code: 'Código de seguridad incorrecto',
  cc_rejected_blacklist: 'Tarjeta bloqueada por seguridad',
  cc_rejected_duplicated_payment: 'Pago duplicado',
  cc_rejected_high_risk: 'Rechazado por prevención de fraude',
  cc_rejected_max_attempts: 'Se superó el límite de intentos permitidos',
  cc_rejected_invalid_installments: 'Cuotas inválidas para la tarjeta',
  cc_rejected_other_reason: 'Rechazado por el banco emisor',
  cc_amount_rate_limit_exceeded: 'Límite de monto excedido',
  rejected_by_bank: 'Rechazado por el banco',
  rejected_by_regulations: 'Rechazado por regulaciones',
  insufficient_data: 'Datos insuficientes',
  expired: 'Intento de pago expirado',
}

/**
 * Translates a Mercado Pago `status_detail` (and optional `status`) into a human-readable Spanish reason.
 */
export function getMpRejectionReason(statusDetail?: string, status?: string): string {
  const detail = (statusDetail || '').trim()
  if (detail && MP_REJECTION_MESSAGES[detail]) {
    return MP_REJECTION_MESSAGES[detail]
  }
  if (detail) {
    return `Rechazado (${detail})`
  }
  if (status === 'cancelled') {
    return 'Pago cancelado'
  }
  return 'Pago rechazado por Mercado Pago'
}

/**
 * Returns true when a payment record represents a rejected Mercado Pago attempt.
 */
export function isRejectedPago(pago: {
  estado?: string
  statusDetail?: string
  motivoRechazo?: string
}): boolean {
  return pago.estado === 'rejected' || Boolean(pago.statusDetail) || Boolean(pago.motivoRechazo)
}
