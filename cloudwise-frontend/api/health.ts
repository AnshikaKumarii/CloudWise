export default function handler(req: any, res: any) {
  res.status(200).json({
    status: "healthy",
    service: "CloudWise",
    roll_no: "2500321530033",
    problem: "Cloud cost estimation and recommendation platform",
    commit: process.env.VERCEL_GIT_COMMIT_SHA || "673d8882926a0652ef7a35b1c72d83be9e3c467c"
  });
}
