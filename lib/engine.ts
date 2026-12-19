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

const ceil = (n: number) => Math.ceil(n);
const money = (n: number) => Math.round(n * 100) / 100;

export function estimateWorkload(input: Workload) {
  if (!Number.isInteger(input.users) || input.users < 1 || input.users > 1000000) throw new Error("Users must be between 1 and 1,000,000.");
  if (!Array.isArray(input.traffic) || input.traffic.length !== 24) throw new Error("Traffic curve must contain exactly 24 hourly values.");
  if (input.traffic.some(v => !Number.isFinite(v) || v < 0 || v > 100000)) throw new Error("Each traffic value must be between 0 and 100,000 requests/second.");
  if (!Number.isFinite(input.storageGb) || input.storageGb < 0 || input.storageGb > 1000000) throw new Error("Storage must be between 0 and 1,000,000 GB.");
  if (!Number.isFinite(input.dataOutGb) || input.dataOutGb < 0 || input.dataOutGb > 1000000) throw new Error("Data transfer must be between 0 and 1,000,000 GB.");

  const { rateCard: r, targetUtilisation: target, minimumInstances } = SYSTEM;
  const peak = Math.max(...input.traffic);
  const capacityTarget = peak / target;
  const vm = capacityTarget <= r.small.capacity ? r.small : capacityTarget <= r.medium.capacity ? r.medium : r.large;
  const requiredIaas = input.traffic.map(v => Math.max(minimumInstances, ceil(v / (vm.capacity * target))));
  const peakIaas = Math.max(...requiredIaas);
  const fixedIaas = peakIaas * vm.hourly * 24;
  const dynamicIaas = requiredIaas.reduce((sum, n) => sum + n * vm.hourly, 0);
  const reservedIaas = peakIaas * vm.hourly * SYSTEM.billingHoursPerMonth * (1 - r.reservedDiscount);

  const requiredPaas = input.traffic.map(v => Math.max(minimumInstances, ceil(v / (r.paas.capacity * target))));
  const actualPaas = requiredPaas.map((_, i) => i === 0 ? minimumInstances : Math.max(minimumInstances, requiredPaas[i - 1]));
  const breaches = input.traffic.map((v, i) => ({ hour: i, requestsPerSecond: v, availableCapacity: actualPaas[i] * r.paas.capacity * target })).filter(x => x.requestsPerSecond > x.availableCapacity);
  const paasDynamic = actualPaas.reduce((sum, n) => sum + n * r.paas.hourly, 0);
  const paasFixed = Math.max(...requiredPaas) * r.paas.hourly * 24;
  const waste = requiredPaas.reduce((sum, n) => sum + Math.max(0, Math.max(...requiredPaas) - n), 0) /
    (Math.max(...requiredPaas) * 24) * 100;

  const storage = input.storageGb * r.storagePerGb;
  const transfer = input.dataOutGb * r.transferPerGb;
  const costs = [
    { id: "on-demand", name: "On-demand IaaS", compute: money(dynamicIaas * 30), storage: money(storage), transfer: money(transfer), total: money(dynamicIaas * 30 + storage + transfer), detail: vm.label + " · hourly usage" },
    { id: "reserved", name: "Reserved IaaS", compute: money(reservedIaas), storage: money(storage), transfer: money(transfer), total: money(reservedIaas + storage + transfer), detail: "40% discount · 720 committed hours" },
    { id: "paas", name: "PaaS", compute: money(paasDynamic * 30), storage: money(storage), transfer: money(transfer), total: money(paasDynamic * 30 + storage + transfer), detail: "₹6/hour · 150 req/s per instance" },
    { id: "saas", name: "SaaS", compute: money(input.users * r.saasPerUser), storage: money(storage), transfer: money(transfer), total: money(input.users * r.saasPerUser + storage + transfer), detail: "₹150 per user/month" },
    { id: "on-premise", name: "On-premise", compute: money(r.onPremise.capital / r.onPremise.amortisationMonths + r.onPremise.monthlyUpkeep), storage: money(storage), transfer: money(transfer), total: money(r.onPremise.capital / r.onPremise.amortisationMonths + r.onPremise.monthlyUpkeep + storage + transfer), detail: "Capital amortised over 36 months + upkeep" }
  ].sort((a, b) => a.total - b.total);

  const serviceModel = input.needsOsControl ? "IaaS" : peak > 150 * target ? "PaaS" : "SaaS";
  const deploymentModel = input.dataOnCampus ? (peak > 150 * target ? "Hybrid cloud" : "Private cloud") : "Public cloud";
  const reasons = [
    input.needsOsControl ? "OS-level control is required, so infrastructure access is recommended." : "OS-level control is not required, allowing a managed or ready-to-use service.",
    peak > 150 * target ? "Peak demand exceeds one PaaS instance at 70% target utilisation, so elastic application hosting is suitable." : "The workload fits within a small managed capacity envelope.",
    input.dataOnCampus ? "The data-residency requirement points to a private or hybrid deployment." : "No campus-only data constraint was selected, so public cloud is the most economical default."
  ];

  const simulator = input.traffic.map((requests, hour) => ({
    hour: String(hour).padStart(2, "0") + ":00",
    requests,
    required: requiredPaas[hour],
    available: actualPaas[hour],
    fixed: Math.max(...requiredPaas),
    breach: actualPaas[hour] * r.paas.capacity * target < requests
  }));
  const scaledCost = paasDynamic * 30;
  const fixedCost = paasFixed * 30;
  const saved = Math.max(0, fixedCost - scaledCost);

  return {
    input,
    recommendation: { serviceModel, deploymentModel, reasons },
    selectedVm: { ...vm },
    costs,
    simulator: { hours: simulator, overProvisioningWastePercent: money(waste), monthlySavingsVsFixed: money(saved), slaBreachHours: breaches.map(x => x.hour), fixedMonthlyCost: money(fixedCost), scaledMonthlyCost: money(scaledCost) },
    summary: { peakRequestsPerSecond: peak, peakIaasInstances: peakIaas, peakPaasInstances: Math.max(...requiredPaas), cheapest: costs[0].name, cheapestMonthlyCost: costs[0].total }
  };
}
