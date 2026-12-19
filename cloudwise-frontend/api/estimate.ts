import {
  calculateCloudCosts,
  type Workload
} from '../src/lib/cloudEngine'

export default function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.',
    })
  }

  try {
    const body = req.body

    if (!body || typeof body !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'A valid JSON workload is required.',
      })
    }

    const {
      users,
      hourlyRequests,
      storageGB,
      dataOutGB,
      requiresOSControl,
      campusOnly,
    } = body

    if (
      !Number.isInteger(users) || users < 1 ||
      !Array.isArray(hourlyRequests) ||
      hourlyRequests.length !== 24 ||
      hourlyRequests.some(
        (value: unknown) =>
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < 0
      ) ||
      typeof storageGB !== 'number' ||
      !Number.isFinite(storageGB) || storageGB < 0 ||
      typeof dataOutGB !== 'number' ||
      !Number.isFinite(dataOutGB) || dataOutGB < 0 ||
      typeof requiresOSControl !== 'boolean' ||
      typeof campusOnly !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        error: 'Invalid workload. Please provide valid workload values.',
      })
    }

    const workload: Workload = {
      users,
      hourlyRequests,
      storageGB,
      dataOutGB,
      requiresOSControl,
      campusOnly,
    }

    const result = calculateCloudCosts(workload)

    return res.status(200).json({
      success: true,
      workload,
      recommendation: result.recommendation,
      costs: result.costs,
      assumptions: result.assumptions,
      currency: 'INR',
      billingPeriod: '30 days',
    })
  } catch {
    return res.status(500).json({
      success: false,
      error: 'Unable to calculate workload estimate.',
    })
  }
}