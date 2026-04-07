export type CreateBillingCycleDto = {
  periodCode: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  issueDate: string;
  frequency: string;
};

export type GenerateBillingCycleResponseDto = {
  periodCode: string;
  totalMetersProcessed: number;
  totalInvoicesGenerated: number;
  totalBilledAmount: number;
  message: string;
};

export type MeterReadingCreateDto = {
  meterId: string;
  billingDate: string;
  currentReading: number;
  source?: string | null;
  notes?: string | null;
  billingCycleId?: string | null;
};

export type MeterReadingDto = {
  id: string;
  tenantId: string;
  meterId: string;
  billingCycleId: string;
  readAt: string;
  previousReading: number;
  currentReading: number;
  consumptionM3: number;
  source: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt?: string | null;
};

export type InvoiceLineDto = {
  id: string;
  tenantId: string;
  invoiceId: string;
  lineType: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  referenceTable?: string | null;
  referenceId?: string | null;
  metadata?: string | null;
  createdAt: string;
};

export type InvoiceDto = {
  id: string;
  tenantId: string;
  meterId: string;
  usuarioId: string;
  billingCycleId: string;
  meterReadingId: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  subtotal: number;
  previousBalance: number;
  lateFeeAmount: number;
  operationalPenaltyAmount: number;
  adjustmentsAmount: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  issuedAt?: string | null;
  dueDate: string;
  paidAt?: string | null;
  cancelledAt?: string | null;
  reliquidatedFromInvoiceId?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  lines: InvoiceLineDto[];
};

export type PaymentDto = {
  id: string;
  tenantId: string;
  invoiceId: string;
  meterId: string;
  usuarioId: string;
  paymentDate: string;
  amount: number;
  method: string;
  reference?: string | null;
  status: string;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: string;
};

export type InvoicePayRequestDto = {
  amount: number;
  method: string;
  reference?: string | null;
  notes?: string | null;
};

export type InvoicePayResponseDto = {
  invoice: InvoiceDto;
  payment: PaymentDto;
  message: string;
};

export type InvoiceReliquidateRequestDto = {
  deltaAmount: number;
  reason: string;
  adjustmentType: string;
};

export type InvoiceAdjustmentDto = {
  id: string;
  tenantId: string;
  meterId: string;
  invoiceId?: string | null;
  adjustmentType: string;
  amount: number;
  reason: string;
  sourceReadingId?: string | null;
  sourceInvoiceId?: string | null;
  linkedInvoiceId?: string | null;
  effectiveCycleId?: string | null;
  status: string;
  createdBy?: string | null;
  createdAt: string;
};

export type InvoiceReliquidateResponseDto = {
  adjustment: InvoiceAdjustmentDto;
  generatedInvoice?: InvoiceDto | null;
  message: string;
};

export type AssignOperationalPenaltyDto = {
  usuarioId: string;
  sourceType: string;
  sourceDate: string;
  amount: number;
  notes?: string | null;
};

export type UserDebtSummaryMeterDto = {
  meterId: string;
  numeroMedidor: number;
  pendingAmount: number;
  overdueInvoices: number;
  oldestDueDate?: string | null;
};

export type UserDebtSummaryResponseDto = {
  usuarioId: string;
  totalPendingAmount: number;
  totalOverdueInvoices: number;
  byMeter: UserDebtSummaryMeterDto[];
};

export type MeterInvoiceHistoryResponseDto = {
  meterId: string;
  items: Array<{
    invoiceId: string;
    meterId: string;
    usuarioId: string;
    invoiceNumber: string;
    status: string;
    dueDate: string;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
    issuedAt?: string | null;
  }>;
};
