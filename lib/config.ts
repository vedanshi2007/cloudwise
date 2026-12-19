export const SYSTEM = {
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelayHours: 1,
  billingHoursPerMonth: 720,
  daysPerMonth: 30,
  rateCard: {
    small: { label: "IaaS VM Small", hourly: 4, capacity: 100, cpu: "2 vCPU", ram: "4 GB" },
    medium: { label: "IaaS VM Medium", hourly: 8, capacity: 200, cpu: "4 vCPU", ram: "8 GB" },
    large: { label: "IaaS VM Large", hourly: 16, capacity: 400, cpu: "8 vCPU", ram: "16 GB" },
    reservedDiscount: 0.40,
    paas: { hourly: 6, capacity: 150 },
    saasPerUser: 150,
    onPremise: { capital: 240000, amortisationMonths: 36, monthlyUpkeep: 3000 },
    storagePerGb: 2,
    transferPerGb: 5
  }
} as const;

export const TRAFFIC_TEMPLATES: Record<string, number[]> = {
  "College ERP": [8,6,5,4,4,6,12,28,55,72,88,95,90,84,76,70,82,96,78,54,35,24,16,10],
  "Food delivery": [12,8,5,4,4,6,10,18,28,34,42,55,68,72,65,58,62,78,96,100,88,70,42,24],
  "E-commerce": [10,7,5,4,4,6,12,20,30,45,52,60,58,55,62,72,85,96,100,92,78,58,35,18],
  "Steady workload": Array(24).fill(45)
};
