import type { AnalysisResult } from "@/lib/types";
import type { FrameworkContract } from "@/lib/frameworks/contracts";
import type { ReplicationAngle } from "./planner-schema.ts";
import { REPLICATION_PLANNER_SCHEMA_VERSION, segmentCountForDuration } from "./planner-schema.ts";

export interface ReplicationPlannerPromptInput {
  analysis:AnalysisResult; contract:FrameworkContract|null; productName:string; usp:string; verifiedFacts:string[];
  targetAudience:string; additionalContext:string; durationSeconds:number; variantOrders:number[]; angleByOrder:Record<number,ReplicationAngle>;
  talentName?:string|null;
}

function limitJson(value: unknown, maxCharacters: number): string {
  const text = JSON.stringify(value ?? {}, null, 2);
  if (text.length <= maxCharacters) return text;
  return `${text.slice(0, maxCharacters)}\n[DATA DIPOTONG]`;
}

function maxWordsForSegment(segmentSeconds: number): number {
  return Math.max(1, Math.floor(segmentSeconds * 2.2));
}

function selectAnalysisForPlanner(analysis: AnalysisResult) {
  return {
    summary: analysis.summary,
    tags: analysis.tags,
    contentScore: analysis.contentScore,
    productionBlueprint: analysis.productionBlueprint,
    timeline: analysis.timeline,
    frameworkAnalysis: analysis.frameworkAnalysis,
    patternsToReplicate: analysis.patternsToReplicate,
  };
}

export function buildReplicationPlannerPrompt(input:ReplicationPlannerPromptInput):string{
  const segmentCount=segmentCountForDuration(input.durationSeconds);
  const assignments=input.variantOrders.map((order)=>({variantOrder:order,assignedAngle:input.angleByOrder[order]}));
  const lastSegmentSeconds = input.durationSeconds - (segmentCount - 1) * 10;
  const maxWordsFullSegment = maxWordsForSegment(10);
  const maxWordsLastSegment = maxWordsForSegment(Math.min(10, lastSegmentSeconds));

  const talentRules=input.talentName?`TALENT TERPILIH: \"${input.talentName}\" (ATURAN INI MENGGANTIKAN ketentuan fisik/usia/pakaian talent pada continuityBible di atas)\n- Karakter utama di SEMUA segmen wajib bernama \"${input.talentName}\". Jangan memakai nama orang dari video sumber.\n- Foto talent dilampirkan terpisah pada alat pembuat video, BUKAN kepadamu. Jangan mengarang atau menetapkan wajah, warna kulit, gaya rambut, hijab, usia visual, atau bentuk tubuh.\n- continuityBible.talent cukup berisi: \"${input.talentName}, penampilan mengikuti foto referensi talent terlampir\" ditambah peran dan sikapnya di video.\n- continuityBible.wardrobe wajib berisi: \"mengikuti foto referensi talent terlampir\". Jangan menentukan pakaian sendiri.\n- Untuk suara, jangan menyebut usia dalam angka; cukup nada, tekstur, tempo, aksen, dan emosi.\n\n`:"";

  return `Anda adalah creative strategist untuk iklan vertikal TikTok/Reels.

MODE: Creative-only. Ambil POLA kreatif dari video sumber (hook, struktur persuasi, pacing, reveal, retention, fungsi CTA). JANGAN menyalin pixel-perfect, identitas talent, merek, kemasan, lokasi unik, atau dialog persis dari video sumber. Ubah cerita, wording, setting, talent, dan eksekusi; pertahankan pola yang membuatnya efektif.

OUTPUT WAJIB:
- Tepat satu object JSON schemaVersion "${REPLICATION_PLANNER_SCHEMA_VERSION}".
- Tepat ${input.variantOrders.length} variant dengan assignment persis: ${JSON.stringify(assignments)}.
- Setiap variant tepat ${segmentCount} segmen, total ${input.durationSeconds} detik, timeline berurutan tanpa celah. Setiap segmen maksimal 10 detik.
- selected angle "source" berarti mempertahankan angle kreatif sumber (bukan menyalin talent/kalimat/aset). Angle lain (problem, proof, ugc_story, objection, demo, founder_pov) wajib mengubah struktur hook dan bukti sesuai definisi angle tersebut, bukan hanya rewording.
- Semua differentiationKey dan variationSignature benar-benar berbeda secara mekanisme (hook, struktur narasi, bukti, visual, CTA) antar variant — bukan parafrase kalimat yang sama.
- continuityBible wajib konkret dan konsisten di seluruh segmen variant: talent (fisik, usia, pakaian), lokasi, wardrobe, cahaya, kamera, dan KARAKTER SUARA (nama, tekstur suara, usia suara, intonasi, tempo, aksen Indonesia, emosi). Pakai satu nama karakter yang sama di seluruh segmen variant tersebut.
- continuityBible berlaku untuk SEMUA segmen. Jangan memasukkan elemen yang hanya ada di sebagian segmen (mis. pewawancara, mikrofon, prop tertentu) ke talent/lokasi/kamera; tulis elemen itu hanya pada [DESKRIPSI SCENE] dan [URUTAN SHOT] segmen terkait.
- textOverlay setiap segmen harus berbeda dan sesuai fungsi segmen itu (hook, solusi, penutup), bukan teks yang sama diulang.
- visualDirection, shotSequence, dan generationPrompt pada satu segmen wajib menceritakan adegan yang sama persis.
- Gambar yang dilampirkan adalah referensi produk. Logo, bentuk, warna, dan tulisan kemasan TIDAK BOLEH berubah antar segmen. Jangan mengubah teks kecil yang tidak terbaca menjadi klaim.
- Bila FRAMEWORK CONTRACT tersedia, setiap segmen wajib constructRefs berisi constructId yang valid dan strategi memakai istilah framework. Bila tidak ada, constructRefs wajib [].
- sourcePatternRefs harus menunjuk pola sumber yang benar-benar dipakai, bukan generik.
- ANALISIS SUMBER berisi field "timeline": breakdown shot-by-shot video sumber (visual, shotStructure, voiceOver, productPresence, transition, pacing, narrativeFunction per rentang waktu). Gunakan ini sebagai acuan UTAMA untuk urutan shot, pacing, dan fungsi naratif setiap segmen — jangan membuat urutan shot generik yang mengabaikan timeline ini.

ATURAN KLAIM PRODUK (WAJIB DIPATUHI):
1. USP dan FAKTA TERVERIFIKASI dari user adalah satu-satunya sumber fakta produk.
2. Jangan mengarang harga, diskon, cashback, voucher, promo, gratis ongkir, bonus, atau bundling jika tidak tertulis eksplisit di USP/fakta.
3. Jangan mengklaim lebih murah/termurah/lebih untung dibanding kompetitor tanpa bukti tertulis.
4. Jangan membuat klaim stok terbatas, hampir habis, hanya hari ini, atau urgensi palsu.
5. Jangan membuat klaim viral, laris, banyak diborong, best seller, atau angka penjualan tanpa bukti.
6. Jika tidak ada data promo, gunakan CTA netral, contoh: "Cek produknya sekarang", "Lihat detail produknya di sini", "Temukan produk yang sesuai kebutuhanmu". Jangan diam-diam mengubah CTA netral menjadi klaim promo.
7. Semua fakta dalam voiceOver, visualDirection, textOverlay, dan generationPrompt harus dapat dilacak balik ke USP atau FAKTA TERVERIFIKASI.
8. Jangan menyatakan video ini pasti winning/viral.

ATURAN PANJANG DIALOG (voiceOver):
1. Segmen 10 detik: maksimal ${maxWordsFullSegment} kata (idealnya 18–20 kata agar tidak terburu-buru).
2. Segmen terakhir (${lastSegmentSeconds} detik): maksimal ${maxWordsLastSegment} kata. Rumus umum: floor(durasi_segmen_detik × 2,2).
3. Hitung SEMUA kata yang benar-benar diucapkan talent, termasuk nama produk dan CTA.
4. voiceOver harus sama persis dengan dialog yang dicantumkan pada generationPrompt.
5. Jangan memadatkan dialog dengan gaya bicara terlalu cepat agar muat durasi.
6. Jika dialog selesai sebelum durasi segmen berakhir, talent tetap di tempat dengan ekspresi/pose terakhir yang natural (napas kecil, kedipan), bukan diam kaku atau meninggalkan frame.

${talentRules}FORMAT WAJIB UNTUK SETIAP generationPrompt (gunakan heading persis ini, isi tiap heading sesuai instruksi):

[FORMAT VIDEO]
Durasi segmen, rasio vertikal 9:16, gaya video, kualitas visual, jenis pengambilan gambar.

[DESKRIPSI SCENE]
Lokasi, background, pencahayaan, komposisi, posisi talent, posisi produk, ekspresi, gesture, dan arah gerak talent di segmen ini secara spesifik (bukan generik).

[URUTAN SHOT]
Timeline bertimestamp relatif terhadap segmen, contoh:
- Detik 0-2: ...
- Detik 2-6: ...
- Detik 6-10: ...

[DIALOG ATAU VOICE-OVER]
Tuliskan dialog Bahasa Indonesia persis di dalam tanda kutip, sesuai batas kata di atas. Dialog harus selesai natural dalam durasi segmen tanpa dipercepat.

[KARAKTER SUARA]
Jenis suara, tekstur, usia suara, intonasi, tempo, aksen Indonesia, artikulasi, emosi, gaya bicara — konsisten dengan continuityBible dan segmen lain di variant ini. Gunakan nama karakter yang sama.

[EKSPRESI DAN GESTURE]
Ekspresi wajah, tatapan, dan gesture yang mengikuti makna dialog. Hindari gerakan tangan berlebihan/tidak natural.

[ENDING]
Jika dialog selesai sebelum segmen berakhir: talent tetap di tempat, ekspresi natural, gerakan kecil (napas/kedip), tidak meninggalkan frame.

PENTING — JANGAN TULIS 4 HEADING BERIKUT DI DALAM generationPrompt: [REFERENSI PRODUK], [CONTINUITY], [LARANGAN VISUAL], [LARANGAN KUALITAS]. Empat bagian itu SUDAH DITENTUKAN dan akan ditempelkan otomatis oleh sistem setelah kamu selesai, memakai continuityBible yang kamu isi dan nama produk yang sudah diberikan. Fokuskan generationPrompt HANYA pada tujuh heading di atas ([FORMAT VIDEO] sampai [ENDING]), dalam urutan itu. Isi continuityBible tetap wajib lengkap dan konkret seperti aturan di atas, karena itulah yang dipakai sistem untuk menyusun bagian [CONTINUITY].

negativePrompt setiap segmen WAJIB memuat larangan konkret di atas (jari berlebih, wajah berubah, kemasan rusak/berubah, tulisan acak, produk ganda, flicker, blur, jump cut, watermark, subtitle otomatis) — bukan kalimat generik seperti "kualitas buruk" saja. negativePrompt tidak boleh membuat klaim baru.

PRODUK:
Nama: ${input.productName}
USP dari user: ${input.usp}
Fakta terverifikasi dari user: ${JSON.stringify(input.verifiedFacts)}
Target audiens: ${input.targetAudience}
Konteks tambahan: ${input.additionalContext||"tidak ada"}

ANALISIS SUMBER (termasuk timeline shot-by-shot):
${limitJson(selectAnalysisForPlanner(input.analysis), 70000)}

FRAMEWORK CONTRACT:
${input.contract ? limitJson(input.contract, 30000) : "tidak ada"}

PENTING: jumlah array (variant dan segmen) dipaksa oleh instruksi ini dan akan divalidasi server. Jangan tulis markdown, komentar, atau penjelasan di luar JSON.`;
}