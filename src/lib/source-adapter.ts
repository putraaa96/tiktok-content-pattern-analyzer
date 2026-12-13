import { env } from "@/lib/env";

export interface PublicVideoData {
  canonicalUrl: string;
  platformVideoId?: string;
  creator?: string;
  caption?: string;
  metrics?: { views?: number; likes?: number; comments?: number; shares?: number; followers?: number; orders?: number; gmv?: number };
  mediaUrl?: string;
  capturedAt: string;
}

export interface PublicSourceAdapter {
  fetch(url: string): Promise<PublicVideoData>;
}

export class ConfigurableProviderAdapter implements PublicSourceAdapter {
  async fetch(url: string): Promise<PublicVideoData> {
    if (!env.kalodataApiKey || !env.kalodataApiBaseUrl || env.kalodataApiBaseUrl.startsWith("MASUKKAN_")) {
      throw new Error("Provider URL belum dikonfigurasi. Gunakan upload video manual.");
    }
    const response = await fetch(env.kalodataApiBaseUrl, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.kalodataApiKey}` }, body: JSON.stringify({ url })
    });
    if (!response.ok) throw new Error(`Provider data publik gagal (${response.status})`);
    const data = await response.json() as Partial<PublicVideoData>;
    return { canonicalUrl: data.canonicalUrl || url, platformVideoId: data.platformVideoId, creator: data.creator, caption: data.caption,
      metrics: data.metrics, mediaUrl: data.mediaUrl, capturedAt: data.capturedAt || new Date().toISOString() };
  }
}
