"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  CircleDollarSign,
  Gauge,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ApiClientError } from "@/lib/api/client";
import { showToast } from "@/lib/hooks/use-toast";
import { authService, configService, metersService } from "@/lib/services";
import type { ConsumoTramoDto, MeterRuleConflictReportDto, TenantConfigDto, UpdateTenantConfigDto } from "@/lib/types";

type ConfigFormState = {
  moneda: string;
  limiteConsumoFijo: string;
  precioConsumoFijo: string;
  limiteConsumoExtra1: string;
  cargoExtra1: string;
  limiteConsumoExtra2: string;
  cargoExtra2: string;
  limiteConsumoExtra3: string;
  cargoExtra3: string;
  cargoExcesoMayor: string;
  multaRetraso: string;
  multaNoAsistirReunion: string;
  multaNoAsistirTrabajo: string;
  permitirMultiplesContadores: boolean;
  maximoContadoresPorUsuario: string;
};

type FieldKind = "money" | "volume";

type NumericFieldDefinition = {
  key: Exclude<keyof UpdateTenantConfigDto, "moneda" | "tramosConsumo" | "permitirMultiplesContadores" | "maximoContadoresPorUsuario">;
  label: string;
  kind: FieldKind;
  hint: string;
  describe: (form: ConfigFormState, currencyCode: string) => string;
};

type ChangeItem = {
  key: string;
  label: string;
  section: "Cobro" | "Multas" | "Contadores";
  before: string;
  after: string;
};

type TramoFormState = {
  desdeM3: string;
  hastaM3: string;
  cargo: string;
  modoCobro: "fijo_por_rango" | "por_m3";
};

type CurrencyOption = {
  code: string;
  label: string;
  symbol: string;
};

const currencyOptions: CurrencyOption[] = [
  { code: "USD", label: "Dolar estadounidense", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "EUR" },
  { code: "MXN", label: "Peso mexicano", symbol: "MXN" },
  { code: "GTQ", label: "Quetzal guatemalteco", symbol: "GTQ" },
];

const numericFields: NumericFieldDefinition[] = [
  {
    key: "limiteConsumoFijo",
    label: "Limite del tramo fijo",
    kind: "volume",
    hint: "Desde 0 hasta este valor se cobrara la tarifa fija completa.",
    describe: (form) =>
      `El rango fijo cubre desde 0 hasta ${formatVolume(form.limiteConsumoFijo)}.`,
  },
  {
    key: "precioConsumoFijo",
    label: "Precio fijo total",
    kind: "money",
    hint: "Es el monto total a cobrar por el rango fijo.",
    describe: (form, currencyCode) =>
      `Monto final del tramo de 0 a ${formatVolume(form.limiteConsumoFijo)} en ${currencyCode}.`,
  },
  {
    key: "limiteConsumoExtra1",
    label: "Tope del extra 1",
    kind: "volume",
    hint: "Marca hasta donde llega el primer rango adicional.",
    describe: (form) =>
      `El extra 1 aplica despues de ${formatVolume(form.limiteConsumoFijo)} y llega hasta ${formatVolume(form.limiteConsumoExtra1)}.`,
  },
  {
    key: "cargoExtra1",
    label: "Cargo extra 1",
    kind: "money",
    hint: "Monto fijo que se agrega al pasar del tramo fijo al extra 1.",
    describe: (form, currencyCode) =>
      `Cargo fijo para el consumo que supera ${formatVolume(form.limiteConsumoFijo)} y llega hasta ${formatVolume(form.limiteConsumoExtra1)} en ${currencyCode}.`,
  },
  {
    key: "limiteConsumoExtra2",
    label: "Tope del extra 2",
    kind: "volume",
    hint: "Marca hasta donde llega el segundo rango adicional.",
    describe: (form) =>
      `El extra 2 inicia despues de ${formatVolume(form.limiteConsumoExtra1)} y llega hasta ${formatVolume(form.limiteConsumoExtra2)}.`,
  },
  {
    key: "cargoExtra2",
    label: "Cargo extra 2",
    kind: "money",
    hint: "Monto fijo que se agrega al pasar del extra 1 al extra 2.",
    describe: (form, currencyCode) =>
      `Cargo fijo para el consumo que supera ${formatVolume(form.limiteConsumoExtra1)} y llega hasta ${formatVolume(form.limiteConsumoExtra2)} en ${currencyCode}.`,
  },
  {
    key: "limiteConsumoExtra3",
    label: "Tope del extra 3",
    kind: "volume",
    hint: "Marca hasta donde llega el tercer rango adicional.",
    describe: (form) =>
      `El extra 3 inicia despues de ${formatVolume(form.limiteConsumoExtra2)} y llega hasta ${formatVolume(form.limiteConsumoExtra3)}.`,
  },
  {
    key: "cargoExtra3",
    label: "Cargo extra 3",
    kind: "money",
    hint: "Monto fijo que se agrega al pasar del extra 2 al extra 3.",
    describe: (form, currencyCode) =>
      `Cargo fijo para el consumo que supera ${formatVolume(form.limiteConsumoExtra2)} y llega hasta ${formatVolume(form.limiteConsumoExtra3)} en ${currencyCode}.`,
  },
  {
    key: "cargoExcesoMayor",
    label: "Cargo por exceso mayor",
    kind: "money",
    hint: "Monto por cada m3 adicional cuando el consumo supera el tope del extra 3.",
    describe: (form, currencyCode) =>
      `Cargo por m3 para consumos que superan ${formatVolume(form.limiteConsumoExtra3)} en ${currencyCode}.`,
  },
  {
    key: "multaRetraso",
    label: "Multa por retraso",
    kind: "money",
    hint: "Monto final que se cobra cuando el pago llega tarde.",
    describe: (_, currencyCode) => `Penalizacion expresada en ${currencyCode}.`,
  },
  {
    key: "multaNoAsistirReunion",
    label: "Multa por no asistir reunion",
    kind: "money",
    hint: "Monto final por inasistencia a reunion.",
    describe: (_, currencyCode) => `Monto fijo expresado en ${currencyCode}.`,
  },
  {
    key: "multaNoAsistirTrabajo",
    label: "Multa por no asistir trabajo",
    kind: "money",
    hint: "Monto final por inasistencia a actividad o jornada.",
    describe: (_, currencyCode) => `Monto fijo expresado en ${currencyCode}.`,
  },
];

const billingFields = numericFields.filter(
  (field) =>
    field.key === "limiteConsumoFijo" ||
    field.key === "precioConsumoFijo"
);

const penaltyFields = numericFields.filter(
  (field) =>
    field.key === "multaRetraso" ||
    field.key === "multaNoAsistirReunion" ||
    field.key === "multaNoAsistirTrabajo"
);

const fieldDefinitionMap = new Map<
  keyof UpdateTenantConfigDto,
  NumericFieldDefinition | { label: string }
>([
  ["moneda", { label: "Moneda de cobro" }],
  ["tramosConsumo", { label: "Tramos configurables" }],
  ["permitirMultiplesContadores", { label: "Permitir multiples contadores" }],
  ["maximoContadoresPorUsuario", { label: "Maximo de contadores por usuario" }],
  ...numericFields.map((field) => [field.key, field] as const),
]);

const initialFormState: ConfigFormState = {
  moneda: "USD",
  limiteConsumoFijo: "",
  precioConsumoFijo: "",
  limiteConsumoExtra1: "",
  cargoExtra1: "",
  limiteConsumoExtra2: "",
  cargoExtra2: "",
  limiteConsumoExtra3: "",
  cargoExtra3: "",
  cargoExcesoMayor: "",
  multaRetraso: "",
  multaNoAsistirReunion: "",
  multaNoAsistirTrabajo: "",
  permitirMultiplesContadores: false,
  maximoContadoresPorUsuario: "1",
};

const initialTramosState: TramoFormState[] = [
  { desdeM3: "35", hastaM3: "45", cargo: "0.50", modoCobro: "fijo_por_rango" },
  { desdeM3: "45", hastaM3: "55", cargo: "0.50", modoCobro: "fijo_por_rango" },
  { desdeM3: "55", hastaM3: "65", cargo: "0.50", modoCobro: "fijo_por_rango" },
  { desdeM3: "65", hastaM3: "", cargo: "1.00", modoCobro: "por_m3" },
];

function toTramosFormState(config: TenantConfigDto): TramoFormState[] {
  if (config.tramosConsumo.length === 0) {
    return initialTramosState;
  }

  return config.tramosConsumo.map((tramo) => ({
    desdeM3: String(tramo.desdeM3),
    hastaM3: tramo.hastaM3 == null ? "" : String(tramo.hastaM3),
    cargo: String(tramo.cargo),
    modoCobro: tramo.modoCobro,
  }));
}

function toFormState(config: TenantConfigDto): ConfigFormState {
  return {
    moneda: config.moneda,
    limiteConsumoFijo: String(config.limiteConsumoFijo),
    precioConsumoFijo: String(config.precioConsumoFijo),
    limiteConsumoExtra1: String(config.limiteConsumoExtra1),
    cargoExtra1: String(config.cargoExtra1),
    limiteConsumoExtra2: String(config.limiteConsumoExtra2),
    cargoExtra2: String(config.cargoExtra2),
    limiteConsumoExtra3: String(config.limiteConsumoExtra3),
    cargoExtra3: String(config.cargoExtra3),
    cargoExcesoMayor: String(config.cargoExcesoMayor),
    multaRetraso: String(config.multaRetraso),
    multaNoAsistirReunion: String(config.multaNoAsistirReunion),
    multaNoAsistirTrabajo: String(config.multaNoAsistirTrabajo),
    permitirMultiplesContadores: config.permitirMultiplesContadores,
    maximoContadoresPorUsuario: String(config.maximoContadoresPorUsuario),
  };
}

function sanitizeIntegerInput(value: string): string {
  return value.replace(/[^\d]/g, "");
}

function parseDecimal(value: string): number {
  const normalized = value.trim();
  if (!normalized) {
    return Number.NaN;
  }

  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) {
    return Number.NaN;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return Number.NaN;
  }

  return parsed;
}

function sanitizeDecimalInput(value: string): string {
  const cleaned = value.replace(/[^\d.]/g, "");

  if (!cleaned) {
    return "";
  }

  const firstDotIndex = cleaned.indexOf(".");
  if (firstDotIndex === -1) {
    return cleaned;
  }

  const integerPart = cleaned.slice(0, firstDotIndex);
  const decimalPart = cleaned
    .slice(firstDotIndex + 1)
    .replace(/\./g, "")
    .slice(0, 2);

  return `${integerPart}.${decimalPart}`;
}

function parseTramos(tramos: TramoFormState[]): ConsumoTramoDto[] | null {
  const parsed = tramos.map((tramo) => {
    const desdeM3 = parseDecimal(tramo.desdeM3);
    const cargo = parseDecimal(tramo.cargo);
    const hastaM3 = tramo.hastaM3.trim() ? parseDecimal(tramo.hastaM3) : null;

    return {
      desdeM3,
      hastaM3,
      cargo,
      modoCobro: tramo.modoCobro,
    } as ConsumoTramoDto;
  });

  if (
    parsed.some(
      (tramo) =>
        Number.isNaN(tramo.desdeM3) ||
        Number.isNaN(tramo.cargo) ||
        (tramo.hastaM3 !== null && Number.isNaN(tramo.hastaM3))
    )
  ) {
    return null;
  }

  return parsed;
}

function deriveLegacyExtrasFromTramos(tramos: ConsumoTramoDto[]) {
  const fixedTramos = tramos
    .filter((tramo) => tramo.modoCobro === "fijo_por_rango" && tramo.hastaM3 != null)
    .sort((a, b) => a.desdeM3 - b.desdeM3);
  const porM3 = tramos.find((tramo) => tramo.modoCobro === "por_m3");

  return {
    limiteConsumoExtra1: fixedTramos[0]?.hastaM3 ?? Number.NaN,
    cargoExtra1: fixedTramos[0]?.cargo ?? Number.NaN,
    limiteConsumoExtra2: fixedTramos[1]?.hastaM3 ?? Number.NaN,
    cargoExtra2: fixedTramos[1]?.cargo ?? Number.NaN,
    limiteConsumoExtra3: fixedTramos[2]?.hastaM3 ?? Number.NaN,
    cargoExtra3: fixedTramos[2]?.cargo ?? Number.NaN,
    cargoExcesoMayor: porM3?.cargo ?? Number.NaN,
  };
}

function buildPayload(form: ConfigFormState, tramos: TramoFormState[]): UpdateTenantConfigDto | null {
  const moneda = form.moneda.trim().toUpperCase();
  if (!moneda) {
    return null;
  }

  const parsedTramos = parseTramos(tramos);
  if (!parsedTramos || parsedTramos.length === 0) {
    return null;
  }

  const legacy = deriveLegacyExtrasFromTramos(parsedTramos);

  const payload: UpdateTenantConfigDto = {
    moneda,
    limiteConsumoFijo: parseDecimal(form.limiteConsumoFijo),
    precioConsumoFijo: parseDecimal(form.precioConsumoFijo),
    limiteConsumoExtra1: legacy.limiteConsumoExtra1,
    cargoExtra1: legacy.cargoExtra1,
    limiteConsumoExtra2: legacy.limiteConsumoExtra2,
    cargoExtra2: legacy.cargoExtra2,
    limiteConsumoExtra3: legacy.limiteConsumoExtra3,
    cargoExtra3: legacy.cargoExtra3,
    cargoExcesoMayor: legacy.cargoExcesoMayor,
    tramosConsumo: parsedTramos,
    multaRetraso: parseDecimal(form.multaRetraso),
    multaNoAsistirReunion: parseDecimal(form.multaNoAsistirReunion),
    multaNoAsistirTrabajo: parseDecimal(form.multaNoAsistirTrabajo),
    permitirMultiplesContadores: form.permitirMultiplesContadores,
    maximoContadoresPorUsuario: Number.parseInt(form.maximoContadoresPorUsuario, 10),
  };

  const hasInvalidNumber = Object.entries(payload).some(([key, value]) => {
    if (key === "moneda" || key === "tramosConsumo" || key === "permitirMultiplesContadores") {
      return false;
    }

    return Number.isNaN(value);
  });

  return hasInvalidNumber ? null : payload;
}

function validatePayload(payload: UpdateTenantConfigDto): string | null {
  if (payload.moneda.length < 3) {
    return "Selecciona una moneda valida para tarifas y multas.";
  }

  if (payload.limiteConsumoExtra1 <= payload.limiteConsumoFijo) {
    return "El tope del extra 1 debe ser mayor que el limite del tramo fijo.";
  }

  if (payload.limiteConsumoExtra2 <= payload.limiteConsumoExtra1) {
    return "El tope del extra 2 debe ser mayor que el tope del extra 1.";
  }

  if (payload.limiteConsumoExtra3 <= payload.limiteConsumoExtra2) {
    return "El tope del extra 3 debe ser mayor que el tope del extra 2.";
  }

  if (payload.tramosConsumo.length === 0) {
    return "Debes definir al menos un tramo configurable.";
  }

  if (!Number.isInteger(payload.maximoContadoresPorUsuario) || payload.maximoContadoresPorUsuario < 1) {
    return "El maximo de contadores por usuario debe ser un numero entero mayor o igual a 1.";
  }

  const tramos = [...payload.tramosConsumo].sort((a, b) => a.desdeM3 - b.desdeM3);
  let foundPorM3 = false;

  for (let i = 0; i < tramos.length; i++) {
    const tramo = tramos[i];

    if (i === 0 && tramo.desdeM3 < payload.limiteConsumoFijo) {
      return "El primer tramo configurable no puede iniciar antes del limite fijo.";
    }

    if (i > 0) {
      const previous = tramos[i - 1];
      const expected = previous.hastaM3 ?? previous.desdeM3;
      if (tramo.desdeM3 !== expected) {
        return `Los tramos deben ser continuos. Se esperaba inicio en ${expected}.`;
      }
    }

    if (tramo.modoCobro === "fijo_por_rango") {
      if (tramo.hastaM3 == null || tramo.hastaM3 <= tramo.desdeM3) {
        return "En tramos fijos por rango, el hasta debe ser mayor al desde.";
      }
    }

    if (tramo.modoCobro === "por_m3") {
      foundPorM3 = true;
      if (tramo.hastaM3 !== null) {
        return "El tramo por_m3 no debe tener limite hasta.";
      }
      if (i !== tramos.length - 1) {
        return "El tramo por_m3 debe ser el ultimo de la lista.";
      }
    }
  }

  if (!foundPorM3) {
    return "Debes agregar un tramo final por_m3 para el exceso mayor.";
  }

  return null;
}

function getCurrencyOption(code: string): CurrencyOption | undefined {
  return currencyOptions.find((option) => option.code === code.toUpperCase());
}

function formatNumber(value: number | string): string {
  if (typeof value === "string" && !value.trim()) {
    return "--";
  }

  const numeric = typeof value === "number" ? value : Number(value.replace(",", "."));
  if (!Number.isFinite(numeric)) {
    return "--";
  }

  return new Intl.NumberFormat("es-SV", {
    minimumFractionDigits: Number.isInteger(numeric) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

function formatVolume(value: number | string): string {
  const formatted = formatNumber(value);
  return formatted === "--" ? "-- m3" : `${formatted} m3`;
}

function formatMoney(value: number | string, currencyCode: string): string {
  const formatted = formatNumber(value);
  return formatted === "--" ? `-- ${currencyCode}` : `${formatted} ${currencyCode}`;
}

function formatFieldValue(
  key: keyof UpdateTenantConfigDto,
  value: number | string | boolean,
  currencyCode: string
): string {
  if (key === "moneda") {
    return String(value).toUpperCase();
  }

  if (key === "permitirMultiplesContadores") {
    return value ? "Si" : "No";
  }

  if (key === "maximoContadoresPorUsuario") {
    return `${value} contador(es)`;
  }

  const definition = fieldDefinitionMap.get(key);
  if (!definition || !("kind" in definition)) {
    return String(value);
  }

  if (definition.kind === "money") {
    return formatMoney(value, currencyCode);
  }

  if (definition.kind === "volume") {
    return formatVolume(value);
  }

  return formatMoney(value, currencyCode);
}

function buildChangeList(
  currentConfig: TenantConfigDto,
  payload: UpdateTenantConfigDto
): ChangeItem[] {
  const keys = Object.keys(payload) as Array<keyof UpdateTenantConfigDto>;

  return keys.flatMap<ChangeItem>((key) => {
    if (key === "tramosConsumo") {
      const before = JSON.stringify(currentConfig.tramosConsumo);
      const after = JSON.stringify(payload.tramosConsumo);

      if (before === after) {
        return [];
      }

      return [
        {
          key: "tramosConsumo",
          label: "Tramos configurables",
          section: "Cobro",
          before: `${currentConfig.tramosConsumo.length} tramo(s)`,
          after: `${payload.tramosConsumo.length} tramo(s)`,
        },
      ];
    }

    const scalarKey = key as Exclude<keyof UpdateTenantConfigDto, "tramosConsumo">;
    const previous = currentConfig[scalarKey];
    const next = payload[scalarKey];

    const changed =
      scalarKey === "moneda" || scalarKey === "permitirMultiplesContadores"
        ? previous !== next
        : Number(previous) !== Number(next);

    if (!changed) {
      return [];
    }

    const definition = fieldDefinitionMap.get(scalarKey);
    const label = definition?.label ?? scalarKey;
    const section =
      scalarKey === "multaRetraso" ||
      scalarKey === "multaNoAsistirReunion" ||
      scalarKey === "multaNoAsistirTrabajo"
        ? "Multas"
        : scalarKey === "permitirMultiplesContadores" || scalarKey === "maximoContadoresPorUsuario"
          ? "Contadores"
        : "Cobro";

    return [
      {
        key: String(scalarKey),
        label,
        section,
        before: formatFieldValue(scalarKey, previous, currentConfig.moneda),
        after: formatFieldValue(scalarKey, next, payload.moneda),
      },
    ];
  });
}

function FieldHelp({ message }: { message: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex size-4 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          <Info className="size-3.5" />
          <span className="sr-only">Ayuda</span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={8}>
        {message}
      </TooltipContent>
    </Tooltip>
  );
}

function CurrencyCombobox({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const selectedCurrency = getCurrencyOption(value) ?? getCurrencyOption("USD");

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Label htmlFor="moneda">Moneda de cobro</Label>
        <FieldHelp message="Esta moneda se usa para tarifa fija, cargos por tramo y multas." />
      </div>

      <div className="relative">
        <select
          id="moneda"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="h-9 w-full appearance-none rounded-sm border border-input bg-background px-3 pr-10 text-sm outline-none transition-[border-color,box-shadow] focus-visible:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          {currencyOptions.map((option) => (
            <option key={option.code} value={option.code}>
              {option.code} - {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        Todos los montos del sistema se mostraran en {selectedCurrency?.code} ({selectedCurrency?.label}).
      </p>
    </div>
  );
}

function ConfigField({
  field,
  value,
  form,
  currencyCode,
  onChange,
  disabled,
}: {
  field: NumericFieldDefinition;
  value: string;
  form: ConfigFormState;
  currencyCode: string;
  onChange: (key: Exclude<keyof UpdateTenantConfigDto, "moneda" | "tramosConsumo" | "permitirMultiplesContadores" | "maximoContadoresPorUsuario">, value: string) => void;
  disabled?: boolean;
}) {
  const suffix = field.kind === "money" ? currencyCode : "m3";

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Label htmlFor={field.key}>{field.label}</Label>
        <FieldHelp message={field.hint} />
      </div>

      <div className="relative">
        <Input
          id={field.key}
          type="text"
          inputMode="decimal"
          placeholder="0.00"
          value={value}
          onChange={(event) => onChange(field.key, event.target.value)}
          disabled={disabled}
          className="pr-16"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
          {suffix}
        </span>
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        {field.describe(form, currencyCode)}
      </p>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const [tenantId, setTenantId] = useState("");
  const [form, setForm] = useState<ConfigFormState>(initialFormState);
  const [tramos, setTramos] = useState<TramoFormState[]>(initialTramosState);
  const [config, setConfig] = useState<TenantConfigDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingPayload, setPendingPayload] = useState<UpdateTenantConfigDto | null>(null);
  const [meterConflictReport, setMeterConflictReport] = useState<MeterRuleConflictReportDto | null>(null);
  const [isConflictDialogOpen, setIsConflictDialogOpen] = useState(false);

  const currentCurrencyCode = form.moneda || config?.moneda || "USD";

  const pendingChanges = useMemo(() => {
    if (!config || !pendingPayload) {
      return [];
    }

    return buildChangeList(config, pendingPayload);
  }, [config, pendingPayload]);

  const loadMeterConflicts = async (allowMultiple: boolean) => {
    if (allowMultiple) {
      setMeterConflictReport(null);
      return;
    }

    try {
      const report = await metersService.getActiveConflicts();
      setMeterConflictReport(report);
    } catch {
      setMeterConflictReport(null);
    }
  };

  const loadConfig = async (currentTenantId: string, signal?: AbortSignal) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await configService.getByTenantId(currentTenantId, signal ? { signal } : undefined);
      setConfig(response);
      setForm(toFormState(response));
      setTramos(toTramosFormState(response));
      await loadMeterConflicts(response.permitirMultiplesContadores);
    } catch (error: unknown) {
      if (signal?.aborted) {
        return;
      }

      if (error instanceof ApiClientError && error.statusCode === 404) {
        setConfig(null);
        setErrorMessage("No existe una configuracion base para este tenant.");
        showToast("warning", "No existe una configuracion base para este tenant.");
      } else {
        setErrorMessage("No fue posible cargar la configuracion del sistema.");
        showToast("error", "No fue posible cargar la configuracion del sistema.");
      }
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    const user = authService.getUser();

    if (!user?.tenantId) {
      setIsLoading(false);
      setErrorMessage("No se encontro el tenant asociado a la sesion actual.");
      return;
    }

    setTenantId(user.tenantId);

    const controller = new AbortController();
    void loadConfig(user.tenantId, controller.signal);

    return () => {
      controller.abort();
    };
  }, []);

  const handleNumericFieldChange = (
    key: Exclude<keyof UpdateTenantConfigDto, "moneda" | "tramosConsumo" | "permitirMultiplesContadores" | "maximoContadoresPorUsuario">,
    value: string
  ) => {
    setValidationMessage(null);
    const sanitizedValue = sanitizeDecimalInput(value);
    setForm((current) => ({
      ...current,
      [key]: sanitizedValue,
    }));
  };

  const handleCurrencyChange = (value: string) => {
    setValidationMessage(null);
    setForm((current) => ({
      ...current,
      moneda: value,
    }));
  };

  const handleMeterRuleChange = (allowMultiple: boolean) => {
    setValidationMessage(null);
    setForm((current) => ({
      ...current,
      permitirMultiplesContadores: allowMultiple,
      maximoContadoresPorUsuario: allowMultiple
        ? current.maximoContadoresPorUsuario || "2"
        : "1",
    }));
  };

  const handleMaxMetersChange = (value: string) => {
    setValidationMessage(null);
    const sanitized = sanitizeIntegerInput(value);
    setForm((current) => ({
      ...current,
      maximoContadoresPorUsuario: sanitized,
    }));
  };

  const handleReload = async () => {
    if (!tenantId || isLoading) {
      return;
    }

    await loadConfig(tenantId);
  };

  const handleTramoChange = (
    index: number,
    key: keyof TramoFormState,
    value: string
  ) => {
    setValidationMessage(null);
    const normalizedValue =
      key === "modoCobro" ? value : sanitizeDecimalInput(value);

    setTramos((current) =>
      current.map((tramo, tramoIndex) =>
        tramoIndex === index
          ? {
              ...tramo,
              [key]: normalizedValue,
            }
          : tramo
      )
    );
  };

  const handleAddTramo = () => {
    setValidationMessage(null);
    setTramos((current) => {
      const next = [...current];
      const last = next[next.length - 1];

      const newTramo: TramoFormState = {
        desdeM3: last?.desdeM3 || "0",
        hastaM3: "",
        cargo: "0.50",
        modoCobro: "fijo_por_rango",
      };

      if (last?.modoCobro === "por_m3") {
        next.splice(next.length - 1, 0, newTramo);
        return next;
      }

      next.push(newTramo);
      return next;
    });
  };

  const handleRemoveTramo = (index: number) => {
    setValidationMessage(null);
    setTramos((current) => current.filter((_, tramoIndex) => tramoIndex !== index));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!tenantId) {
      setValidationMessage("No hay un tenant disponible para guardar la configuracion.");
      showToast("warning", "No hay un tenant disponible para guardar la configuracion.");
      return;
    }

    const payload = buildPayload(form, tramos);
    if (!payload) {
      setValidationMessage("Completa todos los valores numericos, incluyendo tramos configurables y moneda.");
      showToast("warning", "Completa todos los valores numericos, incluyendo tramos configurables y moneda.");
      return;
    }

    const payloadValidation = validatePayload(payload);
    if (payloadValidation) {
      setValidationMessage(payloadValidation);
      showToast("warning", payloadValidation);
      return;
    }

    if (!config) {
      setValidationMessage("No existe una configuracion cargada para comparar y actualizar.");
      showToast("warning", "No existe una configuracion cargada para comparar y actualizar.");
      return;
    }

    const changes = buildChangeList(config, payload);
    if (changes.length === 0) {
      showToast("info", "No hay cambios para guardar");
      return;
    }

    setValidationMessage(null);
    setPendingPayload(payload);
    setIsConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    if (!tenantId || !pendingPayload) {
      return;
    }

    setIsSaving(true);

    try {
      const response = await configService.updateByTenantId(tenantId, pendingPayload);
      setConfig(response);
      setForm(toFormState(response));
      setTramos(toTramosFormState(response));
      await loadMeterConflicts(response.permitirMultiplesContadores);

      if (!response.permitirMultiplesContadores) {
        const report = await metersService.getActiveConflicts();
        setMeterConflictReport(report);

        if (report.totalUsuariosEnConflicto > 0) {
          setIsConflictDialogOpen(true);
          showToast(
            "warning",
            `Hay ${report.totalUsuariosEnConflicto} socio(s) con mas de ${report.maximoActivosPermitidos} contador(es) activo(s).`
          );
        }
      }

      setPendingPayload(null);
      setIsConfirmOpen(false);
      showToast("success", "Configuracion actualizada correctamente");
    } catch (error: unknown) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "No fue posible guardar la configuracion.";

      setValidationMessage(message);
      setIsConfirmOpen(false);
      showToast("error", message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">Configuracion</p>
            <h1 className="mt-1 text-2xl font-semibold text-foreground">Base del sistema</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Ajusta moneda, tramos de consumo y multas del tenant actual con lectura clara de unidades y montos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1.5">
              <Settings2 className="size-3.5" />
              Tenant activo
            </Badge>
            <Button type="button" variant="outline" onClick={handleReload} disabled={isLoading || isSaving}>
              {isLoading ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              Recargar
            </Button>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_340px]">
          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <p className="sr-only" aria-live="polite">
              {validationMessage || errorMessage || ""}
            </p>

            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Reglas de consumo y cobro</CardTitle>
                <CardDescription>
                  Define que pasa entre 0 y cada tramo de consumo, y con que moneda se cobran los montos.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <CurrencyCombobox
                  value={form.moneda}
                  onChange={handleCurrencyChange}
                  disabled={isLoading || isSaving}
                />

                <div className="rounded-sm border border-border bg-muted/45 px-4 py-3 text-sm leading-6 text-muted-foreground">
                  La lectura del cobro queda asi: de <span className="font-medium text-foreground">0 a {formatVolume(form.limiteConsumoFijo)}</span> se cobra una tarifa fija total de{" "}
                  <span className="font-medium text-foreground">
                    {formatMoney(form.precioConsumoFijo, currentCurrencyCode)}
                  </span>
                  . Si el consumo supera ese tramo, se aplican cargos fijos por rango y un cargo por m3 en exceso mayor.
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  {billingFields.map((field) => (
                    <ConfigField
                      key={field.key}
                      field={field}
                      value={form[field.key]}
                      form={form}
                      currencyCode={currentCurrencyCode}
                      onChange={handleNumericFieldChange}
                      disabled={isLoading || isSaving}
                    />
                  ))}
                </div>

                <div className="space-y-3 rounded-sm border border-border bg-background p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">Tramos configurables de consumo</p>
                      <p className="text-xs text-muted-foreground">
                        Define rangos variables de X a Y y deja el ultimo tramo en por_m3 para el exceso mayor.
                      </p>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddTramo} disabled={isLoading || isSaving}>
                      <Plus className="size-4" />
                      Agregar tramo
                    </Button>
                  </div>

                  <div className="space-y-3">
                    {tramos.map((tramo, index) => (
                      <div key={`tramo-${index}`} className="grid gap-3 rounded-sm  p-3 md:grid-cols-12">
                        <div className="md:col-span-3 space-y-1">
                          <Label>Desde (m3)</Label>
                          <Input
                            value={tramo.desdeM3}
                            inputMode="decimal"
                            onChange={(event) => handleTramoChange(index, "desdeM3", event.target.value)}
                            disabled={isLoading || isSaving}
                          />
                        </div>

                        <div className="md:col-span-3 space-y-1">
                          <Label>Hasta (m3)</Label>
                          <Input
                            value={tramo.hastaM3}
                            inputMode="decimal"
                            placeholder={tramo.modoCobro === "por_m3" ? "null" : "0.00"}
                            onChange={(event) => handleTramoChange(index, "hastaM3", event.target.value)}
                            disabled={isLoading || isSaving || tramo.modoCobro === "por_m3"}
                          />
                        </div>

                        <div className="md:col-span-3 space-y-1">
                          <Label>Cargo ({currentCurrencyCode})</Label>
                          <Input
                            value={tramo.cargo}
                            inputMode="decimal"
                            onChange={(event) => handleTramoChange(index, "cargo", event.target.value)}
                            disabled={isLoading || isSaving}
                          />
                        </div>

                        <div className="md:col-span-2 space-y-1">
                          <Label>Modo</Label>
                          <select
                            value={tramo.modoCobro}
                            onChange={(event) => handleTramoChange(index, "modoCobro", event.target.value as TramoFormState["modoCobro"])}
                            disabled={isLoading || isSaving}
                            className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm"
                          >
                            <option value="fijo_por_rango">fijo_por_rango</option>
                            <option value="por_m3">por_m3</option>
                          </select>
                        </div>

                        <div className="md:col-span-1 flex items-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveTramo(index)}
                            disabled={isLoading || isSaving || tramos.length <= 1}
                            aria-label="Eliminar tramo"
                          >
                            <Trash2 className="size-4 text-red-400 dark:text-red-200" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Multas operativas</CardTitle>
                <CardDescription>
                  Todos los valores de esta seccion son montos finales expresados en {currentCurrencyCode}.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
                {penaltyFields.map((field) => (
                  <ConfigField
                    key={field.key}
                    field={field}
                    value={form[field.key]}
                    form={form}
                    currencyCode={currentCurrencyCode}
                    onChange={handleNumericFieldChange}
                    disabled={isLoading || isSaving}
                  />
                ))}
              </CardContent>
            </Card>

            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Reglas de contadores</CardTitle>
                <CardDescription>
                  Define si un usuario puede tener multiples contadores y cual es el maximo permitido.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="space-y-2">
                  <Label htmlFor="permitirMultiplesContadores">Permitir multiples contadores por usuario</Label>
                  <select
                    id="permitirMultiplesContadores"
                    className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm"
                    value={form.permitirMultiplesContadores ? "si" : "no"}
                    onChange={(event) => handleMeterRuleChange(event.target.value === "si")}
                    disabled={isLoading || isSaving}
                  >
                    <option value="no">No (solo 1 contador)</option>
                    <option value="si">Si</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maximoContadoresPorUsuario">Maximo de contadores por usuario</Label>
                  <Input
                    id="maximoContadoresPorUsuario"
                    type="text"
                    inputMode="numeric"
                    value={form.maximoContadoresPorUsuario}
                    onChange={(event) => handleMaxMetersChange(event.target.value)}
                    disabled={isLoading || isSaving || !form.permitirMultiplesContadores}
                    placeholder="1"
                  />
                  <p className="text-xs text-muted-foreground">
                    Si esta deshabilitado, el sistema forzara un solo contador por usuario.
                  </p>
                </div>

                {meterConflictReport && meterConflictReport.totalUsuariosEnConflicto > 0 ? (
                  <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                    <div className="flex items-start gap-3">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                      <div className="space-y-2">
                        <p>
                          Se detectaron {meterConflictReport.totalUsuariosEnConflicto} socio(s) con mas de {meterConflictReport.maximoActivosPermitidos} contador(es) activo(s).
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" size="sm" variant="outline" onClick={() => setIsConflictDialogOpen(true)}>
                            Ver usuarios en conflicto
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              const firstUser = meterConflictReport.usuariosEnConflicto[0];
                              if (!firstUser) {
                                router.push("/partners");
                                return;
                              }

                              router.push(`/partners?partnerMeters=${firstUser.usuarioId}&metersOpen=1`);
                            }}
                          >
                            Ir a socios
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={isLoading || isSaving || !config}>
                <Save className="size-4" />
                Guardar cambios
              </Button>
            </div>
          </form>

          <div className="space-y-4">
            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Como se cobrara</CardTitle>
                <CardDescription>Lectura operativa del esquema actual.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="rounded-sm border border-border bg-background px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Tramo fijo</p>
                  <p className="mt-2 text-sm text-foreground">
                    De 0 a <span className="font-medium">{formatVolume(form.limiteConsumoFijo)}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Se cobra <span className="font-medium text-foreground">{formatMoney(form.precioConsumoFijo, currentCurrencyCode)}</span> en total.
                  </p>
                </div>

                {tramos.map((tramo, index) => (
                  <div key={`preview-${index}`} className="rounded-sm border border-border bg-background px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Tramo {index + 1}</p>
                    {tramo.modoCobro === "fijo_por_rango" ? (
                      <>
                        <p className="mt-2 text-sm text-foreground">
                          Desde <span className="font-medium">{formatVolume(tramo.desdeM3)}</span> hasta{" "}
                          <span className="font-medium">{formatVolume(tramo.hastaM3)}</span>
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Se agrega un cargo fijo de{" "}
                          <span className="font-medium text-foreground">{formatMoney(tramo.cargo, currentCurrencyCode)}</span>.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 text-sm text-foreground">
                          Si supera <span className="font-medium">{formatVolume(tramo.desdeM3)}</span>
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Se cobra <span className="font-medium text-foreground">{formatMoney(tramo.cargo, currentCurrencyCode)}</span> por cada m3 adicional.
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Multas actuales</CardTitle>
                <CardDescription>Cada valor ya esta leido como monto final.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-3">
                    <CircleDollarSign className="size-4 text-primary" />
                    <span className="text-sm text-foreground">Pago con retraso</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {formatMoney(form.multaRetraso, currentCurrencyCode)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-3">
                    <ShieldAlert className="size-4 text-primary" />
                    <span className="text-sm text-foreground">Inasistencia a reunion</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {formatMoney(form.multaNoAsistirReunion, currentCurrencyCode)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Gauge className="size-4 text-primary" />
                    <span className="text-sm text-foreground">Inasistencia a trabajo</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">
                    {formatMoney(form.multaNoAsistirTrabajo, currentCurrencyCode)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="surface-panel">
              <CardHeader className="border-b border-border pb-4">
                <CardTitle>Antes de guardar</CardTitle>
                <CardDescription>Estos cambios impactan el comportamiento base del tenant.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-5 text-sm leading-6 text-muted-foreground">
                <p>La tarifa fija afecta el cobro del primer tramo de consumo.</p>
                <p>Los cargos por tramo cambian la lectura de los rangos adicionales.</p>
                <p>El exceso mayor aplica un cargo por m3 despues del ultimo tope.</p>
                <p>Las multas se aplican como montos finales en {currentCurrencyCode}.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog
        open={isConfirmOpen}
        onOpenChange={(open) => {
          if (!isSaving) {
            setIsConfirmOpen(open);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Confirmar actualizacion de configuracion</DialogTitle>
            <DialogDescription>
              Estos cambios afectaran cobros por tramo, exceso mayor y multas del tenant actual. Revisa el resumen antes de continuar.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-sm border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            <div className="flex items-start gap-3">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p>
                La actualizacion cambiara reglas de negocio activas. Conviene validar bien moneda, tramos, cargos y multas antes de confirmar.
              </p>
            </div>
          </div>

          <div className="max-h-[50vh] overflow-y-auto rounded-sm border border-border">
            {pendingChanges.map((change) => (
              <div
                key={change.key}
                className="grid gap-3 border-b border-border px-4 py-4 last:border-b-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-foreground">{change.label}</p>
                  <Badge variant="outline">{change.section}</Badge>
                </div>

                <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-center">
                  <div className="rounded-sm border border-border bg-muted/35 px-3 py-2">
                    <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Actual</p>
                    <p className="mt-1 text-sm text-foreground">{change.before}</p>
                  </div>

                  <div className="flex justify-center text-muted-foreground">
                    <ArrowRight className="size-4" />
                  </div>

                  <div className="rounded-sm border border-primary/20 bg-primary/10 px-3 py-2">
                    <p className="text-xs uppercase tracking-[0.08em] text-primary">Nuevo</p>
                    <p className="mt-1 text-sm font-medium text-foreground">{change.after}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsConfirmOpen(false)} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleConfirmSave} disabled={isSaving}>
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Confirmar y guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isConflictDialogOpen} onOpenChange={setIsConflictDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Usuarios con exceso de contadores activos</DialogTitle>
            <DialogDescription>
              Estos usuarios superan el maximo permitido de contadores activos segun la regla actual.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[50vh] overflow-y-auto rounded-sm border border-border">
            {meterConflictReport?.usuariosEnConflicto.length ? (
              meterConflictReport.usuariosEnConflicto.map((user) => (
                <div key={user.usuarioId} className="border-b border-border px-4 py-3 last:border-b-0">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {user.nombre} {user.apellido}
                      </p>
                      <p className="text-xs text-muted-foreground">{user.correo}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{user.totalActivos} activos</Badge>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => router.push(`/partners?partnerMeters=${user.usuarioId}&metersOpen=1`)}
                      >
                        Revisar contadores
                      </Button>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground">
                    Contadores activos: {user.numerosMedidoresActivos.join(", ")}
                  </p>
                </div>
              ))
            ) : (
              <div className="px-4 py-6 text-sm text-muted-foreground">No hay usuarios en conflicto.</div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsConflictDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
