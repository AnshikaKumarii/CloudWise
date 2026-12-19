
export interface Workload {
  users: number
  hourlyRequests: number[]
  storageGB: number
  dataOutGB: number
  requiresOSControl: boolean
  campusOnly: boolean
}

const RATE = {
  small: { hourly: 4, capacity: 100 },
  medium: { hourly: 8, capacity: 200 },
  large: { hourly: 16, capacity: 400 },
  paas: { hourly: 6, capacity: 150 },
  storage: 2,
  transfer: 5,
  saasPerUser: 150,
  onPremSetup: 240000,
  onPremMonthly: 3000,
}

const HOURS_PER_MONTH = 720
const UTILIZATION = 0.70

function requiredInstances(requests: number, capacity: number) {
  return Math.max(1, Math.ceil(
    Math.max(0, requests) / (capacity * UTILIZATION)
  ))
}

function calculateIaaSHourly(requests: number) {
  const tiers = [
    { ...RATE.small, name: 'Small' },
    { ...RATE.medium, name: 'Medium' },
    { ...RATE.large, name: 'Large' },
  ]

  // Select the lowest-cost tier for this hour.
  const options = tiers.map(tier => {
    const count = requiredInstances(requests, tier.capacity)
    return {
      tier: tier.name,
      instances: count,
      cost: count * tier.hourly,
    }
  })

  return options.reduce((best, current) =>
    current.cost < best.cost ? current : best
  )
}

export function calculateCloudCosts(workload: Workload) {
  const traffic = workload.hourlyRequests.length === 24
    ? workload.hourlyRequests
    : Array(24).fill(0)

  const monthlyTraffic = Array.from(
    { length: HOURS_PER_MONTH },
    (_, hour) => traffic[hour % 24]
  )

  const iaasHours = monthlyTraffic.map(calculateIaaSHourly)

  const iaasCompute = iaasHours.reduce(
    (sum, hour) => sum + hour.cost, 0
  )

  const reservedCompute = iaasCompute * 0.60

  const paasCompute = monthlyTraffic.reduce(
    (sum, requests) =>
      sum + requiredInstances(requests, RATE.paas.capacity) * RATE.paas.hourly,
    0
  )

  const storageCost = workload.storageGB * RATE.storage
  const transferCost = workload.dataOutGB * RATE.transfer

  const onDemandIaaS = iaasCompute + storageCost + transferCost
  const reservedIaaS = reservedCompute + storageCost + transferCost
  const paas = paasCompute + storageCost + transferCost
  const saas = workload.users * RATE.saasPerUser
  const onPremise =
    RATE.onPremSetup / 36 + RATE.onPremMonthly +
    storageCost + transferCost

  let serviceModel = 'SaaS'
  let serviceReason =
    'A managed software model avoids infrastructure administration for this workload.'

  if (workload.requiresOSControl) {
    serviceModel = 'IaaS'
    serviceReason =
      'OS-level control is required, so infrastructure-level access is recommended.'
  } else if (Math.max(...traffic) > 150 * UTILIZATION) {
    serviceModel = 'PaaS'
    serviceReason =
      'The workload has significant traffic demand and benefits from platform scaling.'
  }

  const deploymentModel = workload.campusOnly
    ? 'Private Cloud'
    : 'Public Cloud'

  const deploymentReason = workload.campusOnly
    ? 'The data must remain on campus, so a private deployment is recommended.'
    : 'No campus-only restriction was specified, so public cloud is suitable.'

  return {
    recommendation: {
      serviceModel,
      serviceReason,
      deploymentModel,
      deploymentReason,
    },
    costs: {
      onDemandIaaS,
      reservedIaaS,
      paas,
      saas,
      onPremise,
      storage: storageCost,
      transfer: transferCost,
      iaasCompute,
      reservedCompute,
      paasCompute,
    },
    hourly: iaasHours,
    assumptions: {
      utilization: UTILIZATION,
      hoursPerMonth: HOURS_PER_MONTH,
      reservedDiscount: 40,
    },
  }
}
