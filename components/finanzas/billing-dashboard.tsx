"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { billingService } from "@/lib/services";
import { showToast } from "@/lib/hooks/use-toast";

function toPeriodCode(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatDateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function BillingDashboard() {
  const today = useMemo(() => new Date(), []);
  const defaultCyclePeriod = toPeriodCode(today);
  const defaultStart = formatDateInput(startOfMonth(today));
  const defaultEnd = formatDateInput(endOfMonth(today));
  const defaultDue = formatDateInput(new Date(today.getFullYear(), today.getMonth() + 1, 10));

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [resultTitle, setResultTitle] = useState<string>("Sin resultados todavía");
  const [resultPayload, setResultPayload] = useState<unknown>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [cycleForm, setCycleForm] = useState({
    periodCode: defaultCyclePeriod,
    periodStart: defaultStart,
    periodEnd: defaultEnd,
    dueDate: defaultDue,
    issueDate: defaultStart,
    frequency: "monthly",
  });

  const [readingForm, setReadingForm] = useState({
    meterId: "",
    billingDate: defaultStart,
    currentReading: "",
    source: "manual",
    notes: "",
    billingCycleId: "",
  });

  const [paymentForm, setPaymentForm] = useState({
    invoiceId: "",
    amount: "",
    method: "transferencia",
    reference: "",
    notes: "",
  });

  const [debtForm, setDebtForm] = useState({ usuarioId: "", meterId: "" });

  const runAction = async <T,>(key: string, label: string, action: () => Promise<T>) => {
    setBusyKey(key);
    setErrorMessage(null);

    try {
      const response = await action();
      setResultTitle(label);
      setResultPayload(response);
      showToast("success", label);
      return response;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Error inesperado";
      setErrorMessage(message);
      showToast("error", message);
      throw error;
    } finally {
      setBusyKey(null);
    }
  };

  const isBusy = (key: string) => busyKey === key;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Finanzas</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Operaciones de facturacion</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Alta de ciclos, lecturas, pagos y consultas para el ledger por medidor.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Multi-tenant</Badge>
          <Badge variant="default">Medidor como unidad contable</Badge>
          <Badge variant="secondary">Mora y reliquidacion</Badge>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Ciclo</CardDescription>
            <CardTitle className="text-xl">Generar facturacion mensual</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="periodCode">Periodo</Label>
                <Input
                  id="periodCode"
                  value={cycleForm.periodCode}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, periodCode: event.target.value }))}
                  placeholder="2026-04"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="frequency">Frecuencia</Label>
                <Input
                  id="frequency"
                  value={cycleForm.frequency}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, frequency: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="periodStart">Inicio</Label>
                <Input
                  id="periodStart"
                  type="date"
                  value={cycleForm.periodStart}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, periodStart: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="periodEnd">Fin</Label>
                <Input
                  id="periodEnd"
                  type="date"
                  value={cycleForm.periodEnd}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, periodEnd: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="issueDate">Emision</Label>
                <Input
                  id="issueDate"
                  type="date"
                  value={cycleForm.issueDate}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, issueDate: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate">Vencimiento</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={cycleForm.dueDate}
                  onChange={(event) => setCycleForm((prev) => ({ ...prev, dueDate: event.target.value }))}
                />
              </div>
            </div>
            <Button
              className="w-full"
              onClick={() =>
                runAction("generate-cycle", "Ciclo generado", () => billingService.generateCycle(cycleForm))
              }
              disabled={isBusy("generate-cycle")}
            >
              {isBusy("generate-cycle") ? "Generando..." : "Generar ciclo"}
            </Button>
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Lecturas</CardDescription>
            <CardTitle className="text-xl">Registrar consumo del medidor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="meterId">Medidor</Label>
              <Input
                id="meterId"
                value={readingForm.meterId}
                onChange={(event) => setReadingForm((prev) => ({ ...prev, meterId: event.target.value }))}
                placeholder="UUID del medidor"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="billingDate">Fecha</Label>
                <Input
                  id="billingDate"
                  type="date"
                  value={readingForm.billingDate}
                  onChange={(event) => setReadingForm((prev) => ({ ...prev, billingDate: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currentReading">Lectura actual</Label>
                <Input
                  id="currentReading"
                  type="number"
                  step="0.001"
                  value={readingForm.currentReading}
                  onChange={(event) => setReadingForm((prev) => ({ ...prev, currentReading: event.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="billingCycleId">Ciclo opcional</Label>
              <Input
                id="billingCycleId"
                value={readingForm.billingCycleId}
                onChange={(event) => setReadingForm((prev) => ({ ...prev, billingCycleId: event.target.value }))}
                placeholder="UUID del ciclo, o deja vacio"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="source">Origen</Label>
              <Input
                id="source"
                value={readingForm.source}
                onChange={(event) => setReadingForm((prev) => ({ ...prev, source: event.target.value }))}
              />
            </div>
            <Button
              className="w-full"
              onClick={() =>
                runAction("register-reading", "Lectura registrada", () =>
                  billingService.registerReading({
                    meterId: readingForm.meterId,
                    billingDate: readingForm.billingDate,
                    currentReading: Number(readingForm.currentReading),
                    source: readingForm.source || null,
                    notes: readingForm.notes || null,
                    billingCycleId: readingForm.billingCycleId || null,
                  })
                )
              }
              disabled={isBusy("register-reading")}
            >
              {isBusy("register-reading") ? "Guardando..." : "Registrar lectura"}
            </Button>
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Cobros</CardDescription>
            <CardTitle className="text-xl">Aplicar pago a factura</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="invoiceId">Factura</Label>
              <Input
                id="invoiceId"
                value={paymentForm.invoiceId}
                onChange={(event) => setPaymentForm((prev) => ({ ...prev, invoiceId: event.target.value }))}
                placeholder="UUID de la factura"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Monto</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(event) => setPaymentForm((prev) => ({ ...prev, amount: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="method">Metodo</Label>
                <Input
                  id="method"
                  value={paymentForm.method}
                  onChange={(event) => setPaymentForm((prev) => ({ ...prev, method: event.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reference">Referencia</Label>
              <Input
                id="reference"
                value={paymentForm.reference}
                onChange={(event) => setPaymentForm((prev) => ({ ...prev, reference: event.target.value }))}
                placeholder="Boleta, transferencia, recibo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notas</Label>
              <textarea
                id="notes"
                rows={3}
                value={paymentForm.notes}
                onChange={(event) => setPaymentForm((prev) => ({ ...prev, notes: event.target.value }))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <Button
              className="w-full"
              onClick={() =>
                runAction("register-payment", "Pago aplicado", () =>
                  billingService.registerPayment(paymentForm.invoiceId, {
                    amount: Number(paymentForm.amount),
                    method: paymentForm.method,
                    reference: paymentForm.reference || null,
                    notes: paymentForm.notes || null,
                  })
                )
              }
              disabled={isBusy("register-payment")}
            >
              {isBusy("register-payment") ? "Aplicando..." : "Registrar pago"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Separator />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Consulta</CardDescription>
            <CardTitle className="text-xl">Deuda por socio o medidor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="usuarioId">Usuario</Label>
                <Input
                  id="usuarioId"
                  value={debtForm.usuarioId}
                  onChange={(event) => setDebtForm((prev) => ({ ...prev, usuarioId: event.target.value }))}
                  placeholder="UUID del socio"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="historyMeterId">Historial por medidor</Label>
                <Input
                  id="historyMeterId"
                  value={debtForm.meterId}
                  onChange={(event) => setDebtForm((prev) => ({ ...prev, meterId: event.target.value }))}
                  placeholder="UUID del medidor"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => runAction("get-debt", "Resumen de deuda", () => billingService.getUserDebt(debtForm.usuarioId))}
                disabled={isBusy("get-debt") || !debtForm.usuarioId}
              >
                {isBusy("get-debt") ? "Consultando..." : "Consultar deuda"}
              </Button>
              <Button
                variant="outline"
                onClick={() => runAction("get-history", "Historial del medidor", () => billingService.getMeterHistory(debtForm.meterId))}
                disabled={isBusy("get-history") || !debtForm.meterId}
              >
                {isBusy("get-history") ? "Consultando..." : "Ver historial"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Resultado</CardDescription>
            <CardTitle className="text-xl">Respuesta del backend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {errorMessage ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {errorMessage}
              </div>
            ) : null}
            <div className="rounded-md border border-border bg-muted/30 p-4">
              <p className="text-sm font-medium text-foreground">{resultTitle}</p>
              <pre className="mt-3 max-h-105 overflow-auto text-xs leading-6 text-muted-foreground">
                {resultPayload ? JSON.stringify(resultPayload, null, 2) : "Ejecuta una accion para ver la respuesta."}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
