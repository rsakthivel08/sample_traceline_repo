export interface ChargeRecord {
  idempotencyKey: string;
  amountCents: number;
  chargeId: string;
}

export class PaymentLedger {
  private completed = new Map<string, ChargeRecord>();
  private inFlight = new Map<string, Promise<ChargeRecord>>();
  public chargeExecutions = 0;

  async capturePayment(
    idempotencyKey: string,
    amountCents: number,
    executeCharge: () => Promise<string>
  ): Promise<ChargeRecord> {
    const existing = this.completed.get(idempotencyKey);
    if (existing) {
      return existing;
    }

    const pending = this.inFlight.get(idempotencyKey);
    if (pending) {
      return pending;
    }

    const promise = (async () => {
      try {
        this.chargeExecutions++;
        const chargeId = await executeCharge();
        const record: ChargeRecord = { idempotencyKey, amountCents, chargeId };
        this.completed.set(idempotencyKey, record);
        return record;
      } finally {
        this.inFlight.delete(idempotencyKey);
      }
    })();

    this.inFlight.set(idempotencyKey, promise);
    return promise;
  }
}