import { SYSTEM } from "./config";

export type Workload = {
  name?: string;
  users: number;
  traffic: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
};

const money = (n: number) => Math.round(n * 100) / 100;
const instances = (rps: number, capacity: number) =>
  Math.max(SYSTEM.minimumInstances, Math.ceil(rps / (capacity * SYSTEM.targetUtilisation)));

export function estimateWorkload(input: Workload) {
  if (!input || typeof input !== "object") throw new Error("A workload object is required.");
  if (!Number.isInteger(input.users) || input.users < 1 || input.users > 1000000) throw new Error("Users must be between 1 and 1,000,000.");
  if (!Array.isArray(input.traffic) || input.traffic.length !== 24) throw new Error("Traffic curve must contain exactly 24 hourly values.");
  if (input.traffic.some(v => !Number.isFinite(v) || v < 0 || v > 100000)) throw new Error("Each traffic value must be between 0 and 100,000 requests/second.");
  if (!Number.isFinite(input.storageGb) || input.storageGb < 0 || input.storageGb > 1000000) throw new Error("Storage must be between 0 and 1,000,000 GB.");
  if (!Number.isFinite(input.dataOutGb) || input.dataOutGb < 0 || input.dataOutGb > 1000000) throw new Error("Data transfer must be between 0 and 1,000,000 GB.");
  if (typeof input.needsOsControl !== "boolean" || typeof input.dataOnCampus !== "boolean") throw new Error("OS control and campus data requirements must be true or false.");

  const { rateCard: r, targetUtilisation: target, minimumInstances } = SYSTEM;
  const peak = Math.max(...input.traffic);
  const vm = peak <= r.small.capacity * target ? r.small : peak <= r.medium.capacity * target ? r.medium : r.large;
  const requiredIaas = input.traffic.map(v => instances(v, vm.capacity));
  const peakIaas = Math.max(...requiredIaas);
  const dynamicIaas = requiredIaas.reduce((sum, n) => sum + n * vm.hourly, 0);
  const reservedIaas = peakIaas * vm.hourly * SYSTEM.billingHoursPerMonth * (1 - r.reservedDiscount);

  const requiredPaas = input.traffic.map(v => instances(v, r.paas.capacity));
  const peakPaas = Math.max(...requiredPaas);
  const availablePaas: number[] = [];
  let activePaas: number = minimumInstances;
  let pendingChange = 0;
  input.traffic.forEach((requests, hour) => {
    if (pendingChange !== 0) activePaas = Math.max(minimumInstances, activePaas + pendingChange);
    pendingChange = 0;
    availablePaas.push(activePaas);
    if (requiredPaas[hour] > activePaas) pendingChange = 1;
    else if (requiredPaas[hour] < activePaas) pendingChange = -1;
  });
  const breaches = input.traffic.map((v, i) => ({ hour: i, requestsPerSecond: v, availableCapacity: availablePaas[i] * r.paas.capacity * target })).filter(x => x.requestsPerSecond > x.availableCapacity);
  const paasInstanceHours = availablePaas.reduce((sum, n) => sum + n, 0);
  const paasDynamic = paasInstanceHours * r.paas.hourly;
  const paasFixed = peakPaas * r.paas.hourly * 24;
  const waste = peakPaas * 24 > 0 ? Math.max(0, (peakPaas * 24 - requiredPaas.reduce((a,b)=>a+b,0)) / (peakPaas * 24) * 100) : 0;

  const storage = money(input.storageGb * r.storagePerGb);
  const transfer = money(input.dataOutGb * r.transferPerGb);
  const costs = [
    { id: "on-demand", name: "On-demand IaaS", compute: money(dynamicIaas * 30), storage, transfer, total: money(dynamicIaas * 30 + storage + transfer), detail: vm.label + " · hourly instance requirement" },
    { id: "reserved", name: "Reserved IaaS", compute: money(reservedIaas), storage, transfer, total: money(reservedIaas + storage + transfer), detail: "40% discount · charged for all 720 hours" },
    { id: "paas", name: "PaaS", compute: money(paasDynamic * 30), storage, transfer, total: money(paasDynamic * 30 + storage + transfer), detail: "₹6/hour · 150 req/s per instance · 1-hour scale-up delay" },
    { id: "saas", name: "SaaS", compute: money(input.users * r.saasPerUser), storage, transfer, total: money(input.users * r.saasPerUser + storage + transfer), detail: "₹150 per user/month · unlimited capacity" },
    { id: "on-premise", name: "On-premise", compute: money(r.onPremise.capital / r.onPremise.amortisationMonths + r.onPremise.monthlyUpkeep), storage, transfer, total: money(r.onPremise.capital / r.onPremise.amortisationMonths + r.onPremise.monthlyUpkeep + storage + transfer), detail: "₹2,40,000 amortised over 36 months + ₹3,000 upkeep" }
  ].sort((a, b) => a.total - b.total);

  const serviceModel = input.needsOsControl ? "IaaS" : peak > r.paas.capacity * target ? "PaaS" : "SaaS";
  const deploymentModel = input.dataOnCampus ? (peak > r.paas.capacity * target ? "Hybrid cloud" : "Private cloud") : "Public cloud";
  const reasons = [
    input.needsOsControl ? "OS-level control is required, so IaaS provides control over the operating system and virtual machines." : "OS-level control is not required, so a managed PaaS or ready-to-use SaaS option can reduce administration.",
    peak > r.paas.capacity * target ? "Peak demand exceeds one PaaS instance at 70% target utilisation, so elastic application hosting is suitable." : "Peak demand fits within one PaaS instance at the 70% target utilisation threshold; a ready-to-use SaaS option is also viable.",
    input.dataOnCampus ? "Data must stay on campus, so a private or hybrid deployment is recommended." : "No campus-only data constraint was selected, so public cloud is a practical default."
  ];

  const simulator = input.traffic.map((requests, hour) => ({
    hour: String(hour).padStart(2, "0") + ":00",
    requests,
    required: requiredPaas[hour],
    available: availablePaas[hour],
    fixed: peakPaas,
    breach: availablePaas[hour] * r.paas.capacity * target < requests
  }));
  const fixedMonthlyCost = paasFixed * 30;
  const scaledMonthlyCost = paasDynamic * 30;
  const mixed = mixedPlan(input.traffic);
  const breakEven = breakEvenAnalysis();

  return {
    input,
    recommendation: { serviceModel, deploymentModel, reasons },
    selectedVm: { ...vm },
    costs,
    simulator: {
      hours: simulator,
      overProvisioningWastePercent: money(waste),
      monthlySavingsVsFixed: money(Math.max(0, fixedMonthlyCost - scaledMonthlyCost)),
      slaBreachHours: breaches.map(x => x.hour),
      fixedMonthlyCost: money(fixedMonthlyCost),
      scaledMonthlyCost: money(scaledMonthlyCost)
    },
    bonus: { mixedPlan: mixed, breakEven },
    summary: { peakRequestsPerSecond: peak, peakIaasInstances: peakIaas, peakPaasInstances: peakPaas, cheapest: costs[0].name, cheapestMonthlyCost: costs[0].total }
  };
}

// Searches every VM size and every possible reserved base count, then chooses
// the lowest monthly compute cost. Peak demand above the reserved base is on-demand.
export function mixedPlan(traffic: number[]) {
  const candidates = [
    { label: SYSTEM.rateCard.small.label, hourly: SYSTEM.rateCard.small.hourly, capacity: SYSTEM.rateCard.small.capacity },
    { label: SYSTEM.rateCard.medium.label, hourly: SYSTEM.rateCard.medium.hourly, capacity: SYSTEM.rateCard.medium.capacity },
    { label: SYSTEM.rateCard.large.label, hourly: SYSTEM.rateCard.large.hourly, capacity: SYSTEM.rateCard.large.capacity }
  ];
  let best: { vm: string; reservedInstances: number; reservedCost: number; onDemandPeakInstanceHours: number; onDemandCost: number; total: number } | null = null;
  for (const vm of candidates) {
    const hourlyCounts = traffic.map(v => instances(v, vm.capacity));
    const peakCount = Math.max(...hourlyCounts);
    for (let reserved = 0; reserved <= peakCount; reserved++) {
      const reservedCost = reserved * vm.hourly * SYSTEM.billingHoursPerMonth * (1 - SYSTEM.rateCard.reservedDiscount);
      const peakInstanceHours = hourlyCounts.reduce((sum, count) => sum + Math.max(0, count - reserved), 0) * SYSTEM.daysPerMonth;
      const onDemandCost = peakInstanceHours * vm.hourly;
      const total = reservedCost + onDemandCost;
      if (!best || total < best.total) {
        best = { vm: vm.label, reservedInstances: reserved, reservedCost: money(reservedCost), onDemandPeakInstanceHours: peakInstanceHours, onDemandCost: money(onDemandCost), total: money(total) };
      }
    }
  }
  return best!;
}

export function breakEvenAnalysis() {
  // Compare one always-on large on-demand VM with the on-premise alternative.
  // This is a transparent reference baseline, not a workload-specific cloud bill.
  const cloudMonthly = SYSTEM.rateCard.large.hourly * SYSTEM.billingHoursPerMonth;
  const onPremMonthly = SYSTEM.rateCard.onPremise.capital / SYSTEM.rateCard.onPremise.amortisationMonths + SYSTEM.rateCard.onPremise.monthlyUpkeep;
  const rows = Array.from({ length: 180 }, (_, i) => ({
    month: i + 1,
    cloudCumulative: money(cloudMonthly * (i + 1)),
    onPremCumulative: money(SYSTEM.rateCard.onPremise.capital + onPremMonthly * (i + 1))
  }));
  return { rows, month: rows.find(row => row.onPremCumulative <= row.cloudCumulative)?.month ?? null, cloudMonthly: money(cloudMonthly), onPremMonthly: money(onPremMonthly), baseline: "One large IaaS VM running continuously at on-demand rate" };
}
