import { apiClient } from "../api/client";
import type {
  AssignOperationalPenaltyDto,
  CreateBillingCycleDto,
  GenerateBillingCycleResponseDto,
  InvoiceDto,
  InvoicePayRequestDto,
  InvoicePayResponseDto,
  InvoiceReliquidateRequestDto,
  InvoiceReliquidateResponseDto,
  MeterInvoiceHistoryResponseDto,
  MeterReadingCreateDto,
  MeterReadingDto,
  UserDebtSummaryResponseDto,
} from "../types/billing";

class BillingService {
  generateCycle(data: CreateBillingCycleDto): Promise<GenerateBillingCycleResponseDto> {
    return apiClient.post<GenerateBillingCycleResponseDto>("/billing/cycles/generate", data);
  }

  registerReading(data: MeterReadingCreateDto): Promise<MeterReadingDto> {
    return apiClient.post<MeterReadingDto>("/billing/readings", data);
  }

  getInvoice(invoiceId: string): Promise<InvoiceDto> {
    return apiClient.get<InvoiceDto>(`/billing/invoices/${encodeURIComponent(invoiceId)}`);
  }

  registerPayment(invoiceId: string, data: InvoicePayRequestDto): Promise<InvoicePayResponseDto> {
    return apiClient.post<InvoicePayResponseDto>(`/billing/invoices/${encodeURIComponent(invoiceId)}/payments`, data);
  }

  reliquidateInvoice(invoiceId: string, data: InvoiceReliquidateRequestDto): Promise<InvoiceReliquidateResponseDto> {
    return apiClient.post<InvoiceReliquidateResponseDto>(`/billing/invoices/${encodeURIComponent(invoiceId)}/reliquidations`, data);
  }

  registerPenalty(data: AssignOperationalPenaltyDto): Promise<unknown> {
    return apiClient.post("/billing/penalties", data);
  }

  getUserDebt(usuarioId: string): Promise<UserDebtSummaryResponseDto> {
    return apiClient.get<UserDebtSummaryResponseDto>(`/billing/users/${encodeURIComponent(usuarioId)}/debt`);
  }

  getMeterHistory(meterId: string): Promise<MeterInvoiceHistoryResponseDto> {
    return apiClient.get<MeterInvoiceHistoryResponseDto>(`/billing/meters/${encodeURIComponent(meterId)}/history`);
  }
}

export const billingService = new BillingService();
