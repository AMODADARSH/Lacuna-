export async function readJsonResponse<T>(res: Response): Promise<T & { error?: string }> {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await res.json()) as T & { error?: string };
  }

  const rawText = await res.text();
  if (res.status === 413) {
    throw new Error(
      'File payload is too large for serverless deployment (~3 MB PDF limit on Vercel free tier). Try a compressed PDF or paste the paper DOI/URL instead.'
    );
  }
  if (res.status === 504) {
    throw new Error(
      'The request timed out while waiting for the server. Try analyzing fewer papers at once or retry in a moment.'
    );
  }
  throw new Error(
    rawText.trim().slice(0, 180) || `Server responded with HTTP ${res.status}.`
  );
}
