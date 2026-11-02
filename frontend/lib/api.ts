import { TranscriptResponse } from "@/types/transcript";

const BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export async function fetchTranscript(
  url: string,
  targetLanguage: string = "ko"
): Promise<TranscriptResponse> {
  const endpoint = `${BACKEND_BASE_URL}/api/transcript`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        target_language: targetLanguage,
      }),
    });

    if (!response.ok) {
      let errorMessage = `Server error: ${response.status} ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData.detail) {
          errorMessage = typeof errorData.detail === "string" 
            ? errorData.detail 
            : JSON.stringify(errorData.detail);
        }
      } catch {
        // Fallback to HTTP error
      }
      throw new Error(errorMessage);
    }

    const data: TranscriptResponse = await response.json();
    return data;
  } catch (err: unknown) {
    if (err instanceof Error) {
      throw err;
    }
    throw new Error("Failed to connect to transcript translation server.");
  }
}
