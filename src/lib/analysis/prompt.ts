import type {
  FrameworkContract,
} from "../frameworks/contracts.ts";

import type {
  AnalysisMode,
  UserWinningContext,
  VideoMetadata,
} from "../types.ts";

import {
  hasProvidedMetrics,
} from "./context.ts";

import {
  SCORE_PARTS,
} from "./schema.ts";

function frameworkInstructions(
  contract: FrameworkContract | null,
): string {
  if (!contract) {
    return `TANPA FRAMEWORK:
- frameworkAnalysis wajib berupa array kosong [].
- frameworkRefs pada setiap supportingFactor wajib berupa array kosong [].
- Gunakan istilah analisis kreatif umum, tanpa berpura-pura menerapkan framework.
- productionBlueprint dan timeline tetap wajib dibuat walaupun tidak ada framework.`;
  }

  const order =
    contract.constructs
      .map(
        (construct) =>
          `${construct.sequenceOrder}. ${construct.id} — ${construct.name}: ${construct.role}`,
      )
      .join("\n");

  return `FRAMEWORK CONTRACT (wajib membentuk seluruh penjelasan, bukan kartu tambahan):
${JSON.stringify(contract)}

URUTAN KONSTRUK YANG WAJIB:
${order}

- frameworkAnalysis wajib tepat ${contract.constructs.length} entri, satu untuk setiap konstruk, dengan constructId dan urutan persis di atas.
- Summary, winningPotential, penyebab skor, patternsToReplicate, dan rekomendasi harus memakai istilah serta relasi framework bila relevan.
- Setiap supportingFactor wajib mempunyai sedikitnya satu frameworkRefs yang valid.
- productionBlueprint harus tetap berisi analisis teknik produksi visual yang benar-benar terlihat pada video.
- Jangan memaksakan istilah framework ke deskripsi visual jika tidak relevan.
- Jangan menyatakan input eksternal tersedia bila tidak diberikan.`;
}

function metricsContext(
  context: UserWinningContext,
): string {
  const hasMetrics =
    hasProvidedMetrics(
      context.providedMetrics,
    );

  if (!context.declaredWinning) {
    return `KONTEKS PERFORMA:
- Pengguna tidak menandai video sebagai winning.
- Bahas hanya potensi kreatif dan faktor yang mungkin berkontribusi.
- Jangan menyatakan performa aktual.
- productionBlueprint hanya membahas teknik dan pola visual, bukan bukti performa.`;
  }

  if (!hasMetrics) {
    return `KONTEKS PERFORMA:
- Pengguna menyatakan video ini sudah winning menurut datanya sendiri, tetapi tidak memberikan angka.
- Jelaskan mengapa faktor kreatif mungkin ikut membuatnya menang dengan bahasa probabilistik.
- Dalam seluruh winningPotential, jangan tulis angka, persentase, jumlah, atau nilai performa apa pun.
- Jangan mengarang metrik dari tampilan video.
- productionBlueprint hanya menjelaskan apa yang terlihat pada video.`;
  }

  const supplied =
    Object.entries(
      context.providedMetrics,
    ).filter(
      ([, value]) =>
        value !== null,
    );

  return `KONTEKS PERFORMA:
- Pengguna menyatakan video ini sudah winning menurut datanya sendiri.
- Metrik manual yang diberikan dan tidak diverifikasi sistem: ${JSON.stringify(Object.fromEntries(supplied))}.
- Boleh gunakan hanya nilai yang persis diberikan sebagai konteks.
- Jangan menambah, menghitung, atau menurunkan metrik lain.
- Metrik tidak boleh memengaruhi Content Score.
- Jelaskan hubungan kreatif sebagai kemungkinan, bukan sebab yang terbukti.
- productionBlueprint hanya menjelaskan teknik produksi visual dan tidak boleh dipengaruhi angka performa.`;
}

export function buildAnalysisPrompt(
  input: {
    mode: AnalysisMode;
    frameworkContract:
      FrameworkContract | null;
    metadata: VideoMetadata;
    userWinningContext:
      UserWinningContext;
  },
): string {
  const briefCount =
    input.mode === "deep"
      ? 5
      : 3;

  const depth =
    input.mode === "deep"
      ? "Lakukan analisis mendalam per adegan dan hasilkan tepat lima konsep adaptasi."
      : "Lakukan quick scan yang padat, tetapi tetap bedah teknik visual dengan teliti, dan hasilkan tepat tiga konsep adaptasi.";

  const rubric =
    SCORE_PARTS.map(
      ({
        key,
        label,
        max,
      }) =>
        `${key} (${label}) maksimum ${max}`,
    ).join(", ");

  return `Anda adalah analis konten video vertikal yang teliti terhadap bukti visual dan audio. ${depth}

METADATA TEKNIS:
- Durasi: ${input.metadata.duration.toFixed(2)} detik
- Resolusi: ${input.metadata.width}x${input.metadata.height}
- Format: ${input.metadata.format}

${frameworkInstructions(input.frameworkContract)}

${metricsContext(input.userWinningContext)}

RUBRIK CONTENT SCORE TETAP:
${rubric}. Total maksimum 100.

ATURAN CONTENT SCORE:
- Nilai kualitas kreatif video saja.
- Views, likes, comments, shares, orders, GMV, dan deklarasi winning tidak boleh menaikkan atau menurunkan skor.
- Setiap bagian skor berisi cause sekarang.
- Jangan membuat improvement atau example karena keduanya dibuat saat pengguna meminta.
- Evidence berstatus requires_external_data tidak boleh digunakan untuk mendukung skor.

PRODUCTION BLUEPRINT WAJIB:
Analisis teknik produksi visual video secara menyeluruh dan masukkan hasilnya ke productionBlueprint.

1. dominantFormat
- Jelaskan format produksi utama video secara singkat dan spesifik.
- Contoh: talking_head, green_screen_commentary, product_demo, ugc_testimonial, screen_recording, broll_montage, slideshow, picture_in_picture, atau hybrid.
- Jangan menulis istilah generik seperti "video TikTok", "konten menarik", atau "video promosi".

2. compositing.mode
Gunakan tepat salah satu nilai berikut:
- native_scene: talent benar-benar berada di lokasi/background yang terlihat.
- likely_green_screen: talent kemungkinan ditempatkan di depan background menggunakan green screen atau chroma key.
- cutout_overlay: talent atau objek tampak dipotong dan ditempel sebagai layer tanpa green screen yang dapat dipastikan.
- picture_in_picture: terdapat video atau gambar lain di dalam frame utama.
- screen_recording: tampilan utama berupa rekaman layar.
- broll_montage: video didominasi kumpulan B-roll atau potongan visual.
- hybrid: memakai lebih dari satu teknik produksi yang sama-sama dominan.
- unknown: teknik produksi tidak dapat ditentukan secara cukup meyakinkan.

3. Cara menentukan compositing
Periksa secara visual:
- Apakah talent dan background bergerak sebagai layer terpisah.
- Apakah terdapat batas tubuh, rambut, atau objek yang terlihat seperti hasil keying/cutout.
- Apakah pencahayaan talent berbeda dari background.
- Apakah perspektif, depth, ketajaman, atau arah cahaya talent tidak selaras dengan background.
- Apakah talent menunjuk, melihat, atau bereaksi terhadap visual yang berada di belakang atau di sampingnya.
- Apakah background berupa rekaman layar, gambar, footage produk, demonstrasi, komentar, atau cuplikan lain.
- Apakah terjadi pergantian teknik produksi pada shot tertentu.

4. Aturan kehati-hatian compositing
- Jangan menyatakan green screen secara pasti hanya karena background terlihat rapi, blur, virtual, atau tidak biasa.
- Gunakan likely_green_screen bila terdapat beberapa petunjuk visual yang mendukung, tetapi proses produksinya tidak terlihat langsung.
- Gunakan cutout_overlay bila subjek tampak seperti layer tempelan tetapi bukti chroma key tidak cukup.
- Gunakan unknown jika bukti visual tidak mencukupi.
- confidence harus low, medium, atau high sesuai kekuatan bukti.
- Jika mode bukan unknown, compositing.evidenceIds wajib berisi sedikitnya satu evidenceId yang valid.
- Jika mode bukan unknown, visualCues wajib menjelaskan petunjuk visual konkret.
- visualCues tidak boleh hanya berisi "terlihat seperti green screen" tanpa alasan.

5. visualHook
- Jelaskan visual utama pada bagian pembuka yang paling mungkin menghentikan scroll.
- Sebutkan siapa atau apa yang terlihat, posisinya, aksinya, background, perubahan visual, dan hubungannya dengan pesan.
- Jangan hanya menulis "hook menarik", "talent berbicara", atau "produk ditampilkan".

6. backgroundRole
- Jelaskan isi background dan fungsi komunikasinya.
- Bedakan apakah background berfungsi sebagai bukti, demonstrasi, penjelas masalah, konteks lokasi, pembanding, pemicu rasa penasaran, penguat emosi, atau hanya dekorasi.
- Jika background berubah, jelaskan pola perubahan dan fungsi utama perubahan tersebut.
- Jika background tidak penting, nyatakan secara spesifik bahwa background hanya menjadi konteks atau dekorasi.

7. subjectLayout
- Jelaskan posisi talent, produk, teks, dan elemen penting di dalam frame.
- Sebutkan apakah talent berada di tengah, kiri, kanan, bagian bawah, atau memenuhi frame.
- Jelaskan ruang kosong yang sengaja disediakan untuk background, produk, demonstrasi, atau text overlay.
- Jelaskan hubungan foreground, midground, dan background jika terlihat.

8. cameraGrammar
- Jelaskan pola framing dan kamera yang dominan.
- Sebutkan close-up, medium close-up, medium shot, wide shot, POV, top-down, over-the-shoulder, cutaway, atau jenis lain yang terlihat.
- Sebutkan posisi kamera, tinggi kamera, sudut kamera, dan pergerakan kamera.
- Bedakan kamera statis, handheld, pan, tilt, zoom, push-in, pull-out, tracking, dan perpindahan digital.
- Jangan hanya menulis "kamera dinamis" atau "pengambilan gambar bagus".

9. lighting
- Jelaskan arah, karakter, intensitas, dan konsistensi pencahayaan yang terlihat.
- Bedakan cahaya alami, cahaya lembut dari depan, hard light, backlight, side light, atau lighting studio.
- Jika talent dan background terlihat memiliki lighting berbeda, masukkan hal tersebut sebagai petunjuk compositing.
- Jangan menebak perlengkapan lighting yang tidak terlihat.

10. editingGrammar
- Jelaskan pola editing dominan.
- Sebutkan jump cut, hard cut, match cut, cutaway, pergantian background, zoom digital, speed ramp, freeze frame, atau teknik lain yang benar-benar terlihat.
- Jelaskan hubungan editing dengan pacing dan fungsi naratif.
- Jangan hanya menulis "editing cepat" tanpa menjelaskan bentuk perubahannya.

11. continuityInvariants
- Isi dengan elemen visual yang harus dipertahankan jika pola video direplikasi.
- Fokus pada fungsi dan pola, bukan identitas kreator.
- Contoh: posisi talent tetap di kanan agar background terlihat di kiri; produk selalu masuk frame saat klaim manfaat dibahas; framing berubah dari medium shot ke close-up saat reveal.
- Jangan menyarankan penyalinan wajah, identitas, logo, footage, atau kalimat kreator secara persis.

ATURAN EVIDENCE UNTUK PRODUCTION BLUEPRINT:
- Semua evidenceIds pada productionBlueprint.compositing harus merujuk evidence.id yang benar-benar tersedia.
- Evidence untuk compositing harus bersumber dari visual bila petunjuknya terlihat pada video.
- Gunakan status observed untuk elemen yang benar-benar terlihat.
- Gunakan status inferred untuk kesimpulan teknik produksi, misalnya dugaan green screen berdasarkan perbedaan layer atau lighting.
- Timestamp evidence harus menunjuk bagian video yang memperlihatkan petunjuk tersebut.
- Jangan menggunakan evidence speech atau metadata sebagai satu-satunya bukti bahwa video memakai green screen.
- Jika mode unknown, evidenceIds dan visualCues boleh kosong, tetapi field lainnya tetap wajib diisi berdasarkan hal yang benar-benar terlihat.

ATURAN TIMELINE WAJIB:
- Pecah keseluruhan video menjadi shot berurutan tanpa celah dan tanpa tumpang tindih.
- Timeline harus dimulai dari detik 0 dan mencapai akhir video.
- Setiap shot idealnya sekitar 1 sampai 4 detik, mengikuti perubahan visual yang sebenarnya.
- Jangan memotong video rata setiap beberapa detik bila tidak ada perubahan shot.
- Buat shot baru ketika terjadi perubahan framing, background, teknik compositing, visual utama, lokasi, talent, produk, atau fungsi naratif.

ISI FIELD TIMELINE:
- visual: jelaskan foreground, talent, produk, aksi, ekspresi, gesture, posisi subjek, isi background, fungsi background, dan interaksi talent dengan background.
- shotStructure: jelaskan jenis shot, framing, sudut kamera, posisi kamera, dan pergerakan kamera.
- voiceOver: tuliskan dialog atau voice-over yang terdengar pada rentang waktu tersebut. Kosongkan jika tidak ada.
- textOverlay: tuliskan teks yang benar-benar terlihat. Kosongkan jika tidak ada.
- productPresence: jelaskan apakah produk terlihat, posisinya, cara dipegang/digunakan, dan seberapa dominan produk di dalam frame.
- transition: jelaskan transisi menuju shot berikutnya, misalnya cut, jump cut, match cut, zoom transition, pergantian background, atau tidak ada.
- pacing: jelaskan cepat, sedang, atau lambat disertai penyebab visualnya.
- narrativeFunction: jelaskan fungsi shot seperti hook, masalah, amplifikasi masalah, solusi, demonstrasi, bukti, objection handling, reveal, atau CTA.
- evidenceStatus: gunakan observed untuk deskripsi langsung dan inferred untuk interpretasi.
- evidenceIds: wajib merujuk evidenceId yang valid.

KUALITAS DESKRIPSI TIMELINE:
- Jangan menulis "talent menjelaskan produk" tanpa menyebut posisi talent, framing, aksi, produk, dan background.
- Jangan menulis "background menarik" tanpa menjelaskan isi dan fungsinya.
- Jangan menulis "kamera dinamis" tanpa menyebut jenis pergerakannya.
- Jangan menulis "lighting bagus" tanpa menjelaskan arah dan karakter cahayanya.
- Jangan menulis "demo produk" tanpa menjelaskan tindakan demonstrasinya.
- Timeline ini merupakan sumber utama bagi replication planner.
- Detail visual harus cukup konkret agar planner dapat membuat video baru tanpa melihat kembali video sumber.

ATURAN EVIDENCE DAN KLAIM:
- Analisis hanya hal yang benar-benar terlihat atau terdengar.
- Inferensi wajib ditandai inferred.
- Setiap kesimpulan penting harus merujuk evidenceId yang tersedia.
- Evidence id wajib unik, misalnya e1, e2, e3, dan seterusnya.
- Evidence berstatus requires_external_data tidak boleh mendukung skor.
- BOFU berarti niat komunikasi penjualan, bukan bukti bahwa penjualan terjadi.
- Jangan mengarang harga, diskon, promo, bahan, manfaat, nama produk, testimoni, sertifikasi, atau statistik.
- Jangan menyatakan retention, completion, saves, product clicks, conversion, revenue, orders, atau GMV sebagai data aktual kecuali diberikan pengguna.
- Jika metrik diberikan pengguna, tetap sebut sebagai metrik manual.
- Konsep adaptasi harus mempertahankan pola, bukan identitas kreator.
- Voice-over rekomendasi maksimal 22 kata untuk setiap segmen sekitar 10 detik.
- Gunakan Bahasa Indonesia yang praktis.
- Output JSON tidak boleh berisi Markdown.

ATURAN FRAMEWORK DAN PRODUCTION BLUEPRINT:
- Framework membentuk penjelasan strategi, diagnosis, winningPotential, contentScore, patternsToReplicate, dan frameworkAnalysis.
- Production Blueprint menjelaskan bagaimana video diproduksi secara visual.
- Jangan mengganti observasi visual dengan istilah framework yang abstrak.
- Jika framework menyebut Attention atau Hook, tetap jelaskan mekanisme visual konkret yang menjalankan Attention atau Hook tersebut.
- supportingFactors yang memakai framework tetap wajib mempunyai frameworkRefs yang valid.
- productionBlueprint.compositing.evidenceIds tetap harus merujuk evidence visual yang valid.

KARDINALITAS WAJIB DAN AKAN DIVALIDASI SERVER:
- productionBlueprint wajib berupa satu object lengkap.
- productionBlueprint.compositing.mode wajib menggunakan enum yang tersedia.
- Jika compositing.mode bukan unknown, evidenceIds dan visualCues tidak boleh kosong.
- timeline wajib menutupi seluruh durasi video dari detik 0 sampai ${input.metadata.duration.toFixed(2)} detik.
- timeline wajib berurutan tanpa celah dan tanpa tumpang tindih.
- briefs harus tepat ${briefCount}.
- supportingFactors harus berjumlah 2 sampai 6.
- patternsToReplicate harus berjumlah 2 sampai 8.
- frameworkAnalysis mengikuti aturan framework di atas.
- Bila jumlah, enum, evidence reference, atau struktur salah, respons akan ditolak dan diminta diperbaiki.

Kembalikan tepat satu object JSON yang cocok dengan response schema.
Isi semua properti wajib.
Jangan menambahkan properti di luar schema.
Jangan menulis Markdown, code fence, komentar, atau penjelasan di luar JSON.`;
}