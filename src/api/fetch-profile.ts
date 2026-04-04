export default async function handler(req: any, res: any) {
  const profileUrl = req.query.url as string;
  if (!profileUrl) {
    return res.status(400).json({ error: "Profile URL is required" });
  }

  try {
    const response = await fetch(profileUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch profile: ${response.statusText}`);
    }
    const html = await response.text();
    
    // Set headers to allow CORS (optional for Vercel, but good practice)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'text/html');
    
    return res.status(200).send(html);
  } catch (error: any) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({ error: error.message });
  }
}
