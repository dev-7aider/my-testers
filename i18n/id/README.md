<div align="center">

<img src="../../assets/logo.svg" alt="" width="96" height="96">

# mobile-agent-testers

**20 penguji AI pada 20 ponsel berbeda, secara paralel, di runner gratis GitHub.**

[![Tests](https://github.com/pierridotite/mobile-agent-testers/actions/workflows/tests.yml/badge.svg)](https://github.com/pierridotite/mobile-agent-testers/actions/workflows/tests.yml)
[![Stars](https://img.shields.io/github/stars/pierridotite/mobile-agent-testers?style=flat)](https://github.com/pierridotite/mobile-agent-testers/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](../../LICENSE)
![iOS + Android](https://img.shields.io/badge/platforms-iOS%20%2B%20Android-blue)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-orange)
[![Paper](https://img.shields.io/badge/paper-Explore--Compile--Replay-18181B)](https://doi.org/10.5281/zenodo.24565285)

**[Contoh](docs/examples.md)** · **[Demo dashboard](https://pierridotite.github.io/mobile-agent-testers/)** · **[Perbandingan](../../docs/compare.md)** · **[FAQ](docs/faq.md)** · **[Persona](../../personas.json)** · **[Berkontribusi](../../CONTRIBUTING.md)**

<sub>[English](../../README.md) · [简体中文](../zh-CN/README.md) · [日本語](../ja/README.md) · [Español](../es/README.md) · [Português](../pt-BR/README.md) · [Tiếng Việt](../vi/README.md) · [Türkçe](../tr/README.md) · [Deutsch](../de/README.md) · [हिन्दी](../hi/README.md) · [한국어](../ko/README.md) · [العربية](../ar/README.md) · [Русский](../ru/README.md) · Bahasa Indonesia · [Italiano](../it/README.md)</sub>

<a href="https://www.linkedin.com/in/pierre-raffalli/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/linkedin-follow-dark.svg"><img src="../../assets/linkedin-follow-light.svg" alt="Follow Pierre Raffalli on LinkedIn" width="264" height="40"></picture></a><br>
<a href="https://trendshift.io/repositories/371956?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-371956" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/371956/daily?language=Python" alt="pierridotite%2Fmobile-agent-testers | Trendshift" width="250" height="55"/></a>
<a href="https://trendshift.io/repositories/371956?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-371956" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/371956/daily" alt="pierridotite%2Fmobile-agent-testers | Trendshift" width="250" height="55"/></a>

<sub>Halaman ini diterjemahkan dari bahasa Inggris dan mungkin sedikit tertinggal; sumber utamanya adalah [README.md](../../README.md).</sub>

</div>

> [!TIP]
> **Menguji situs web?** [web-agent-testers](https://github.com/pierridotite/web-agent-testers) menjalankan penguji yang memainkan persona di browser desktop dan ponsel dari Claude Code, lalu mengubah setiap jalur menjadi tes Playwright.

<p align="center"><a href="../../assets/launch-video.mp4"><img src="../../assets/launch-video.gif" alt="Video peluncuran, 26 detik. Pertama, rekaman layar asli dari 20 penguji AI yang memakai LocalSend secara bersamaan: 10 emulator Android dan 10 simulator iOS dalam 14 bahasa, setiap ponsel menampilkan jumlah masalah yang dilaporkannya, total 103. Lalu peta aplikasi demo di dashboard: setiap layar, satu jalur berwarna per penguji, sebuah bug yang diubah menjadi tes, dan sebuah jalur yang diputar ulang tanpa model. Membuka video dengan suara." width="100%"></a><br>
<sub>Ponsel-ponsel ini adalah rekaman layar asli dari sesi LocalSend; petanya adalah dashboard pada <a href="../../demo-app/">aplikasi demo</a>. <a href="../../assets/launch-video.mp4">Video dengan suara (MP4)</a> · <a href="../../assets/localsend-20.mp4">Ke-20 ponsel, rekaman lengkap</a> · <a href="../../docs/runs/localsend-20.md">Sesinya, per perangkat</a></sub></p>

Tidak perlu menulis skrip tes. Setiap penguji adalah agen Claude Code dengan Simulator
iOS atau emulator Android sendiri di GitHub Actions. Ia memainkan sebuah persona (iPhone
SE berbahasa Swedia dengan ukuran teks terbesar, Pixel 7 pada 200%, iPad berbahasa
Jerman, bahasa Arab dari kanan ke kiri...), memakai aplikasi Anda seperti pengguna baru
(atau menjalankan fitur yang Anda tunjuk) dan menulis laporan bug dengan tangkapan layar.
Flutter, React Native, Expo, Kotlin dan Swift native, Kotlin Multiplatform, Capacitor,
dan .NET MAUI.

Runner GitHub gratis untuk repo publik. Anda hanya membayar untuk model, dengan
langganan Claude atau API key Anda: sekitar $0.15 hingga $0.55 per ponsel pada
[sesi-sesi ini](../../docs/runs/).

## Mulai cepat

```bash
gh repo create my-testers --public --template pierridotite/mobile-agent-testers --clone
cd my-testers && ./setup.sh           # key pair + secrets + Claude token (Windows: .\setup.ps1)
gh workflow run agent-testers.yml     # demo: 2 Android + 2 iOS testers, ~20 min
bash scripts/collect.sh <run id>      # decrypts reports, writes runs/<id>/SUMMARY.md
```

Lalu untuk aplikasi Anda sendiri:

```bash
gh workflow run agent-testers.yml -f source_repo=you/app -f app_id=com.you.app \
  -f android_personas=anna,malik -f ios_personas=clara,jonas
```

Atau biarkan Claude yang mengaturnya untuk Anda: `/plugin marketplace add pierridotite/mobile-agent-testers`, lalu `/plugin install mobile-agent-testers@mobile-agent-testers`.

Semua input (build, brief, laporan bug, model yang lebih murah, argumen build, video) dan framework yang didukung: [docs/configuration.md](docs/configuration.md).

<details>
<summary>Apa yang ditemukan sesi demo</summary>

Aplikasi demo memiliki [11 bug yang sengaja ditanam](../../demo-app/BUGS.md). Dalam [satu sesi](../../docs/runs/), 4 penguji demo menemukan 9 di antaranya (2 hingga 7 menit per agen, sekitar 21 menit untuk keseluruhan sesi, termasuk build), ditambah masalah nyata yang tidak ditanam siapa pun (tombol di bawah bilah navigasi Android, data tidak tersimpan setelah relaunch). Penggunaan model: $0.87 untuk keempatnya.

</details>

## Apa yang dilakukannya

Setiap persona menjelajahi aplikasi Anda seperti pengguna baru dan melaporkan apa yang menghalangi, dengan tangkapan layar bernomor. Satu sesi juga dapat mengikuti satu fitur dari awal hingga akhir, mereproduksi laporan bug, menulis laporan perbaikan, membandingkan dua versi, atau menguji situs web di ponsel. Satu penggunaan per sesi, diatur dengan input di atas.

<details>
<summary>Keenam penggunaan, satu per satu</summary>

| Penggunaan | Yang Anda dapatkan |
|---|---|
| **Menjelajah seperti pengguna baru** (default) | Setiap persona mencoba mencapai tujuannya dan melaporkan apa yang menghalangi, dengan tangkapan layar bernomor. |
| **Menjalankan satu fitur dari awal hingga akhir** | Brief Anda mengirim setiap agen melalui satu mekanisme penuh: ketuk, geser, mengetik, relaunch, deep link. [Brief AnkiDroid](../../briefs/ankidroid.md) menemukan kolom Back dari kartu baru yang tersembunyi di balik keyboard. |
| **Mereproduksi laporan bug** | Setiap ponsel menjawab ya, tidak, atau tidak jelas, dengan tangkapan layar ([brief](../../briefs/reproduce.md)). |
| **Mendapatkan laporan perbaikan** | Di mana setiap persona ragu, apa yang diharapkannya, apa yang harus diubah lebih dulu ([brief](../../briefs/improve.md)). |
| **Membandingkan dua versi** | Persona yang sama pada dua branch atau build, lalu satu tabel tujuan, skor, dan masalah ([caranya](../../docs/compare-versions.md)). |
| **Menguji situs web di ponsel** | Persona yang sama di browser ponsel, pada situs atau aplikasi web apa pun. Berjalan di runner Linux gratis ([konfigurasi](docs/configuration.md)). |

</details>

Model apa pun yang kompatibel dengan Anthropic berfungsi, dari Claude Haiku hingga OpenRouter, DeepSeek, Kimi, GLM, MiniMax, atau Qwen; temuan hanya sebaik kemampuan model membaca tangkapan layar ([docs/cheaper-models.md](../../docs/cheaper-models.md)). Maestro atau Appium menjalankan tes yang Anda tulis; agen-agen ini mencari apa yang tidak terpikirkan untuk diuji siapa pun ([perbandingannya](../../docs/compare.md)).

## Lihat setiap layar dalam satu peta

<a href="https://pierridotite.github.io/mobile-agent-testers/"><img src="../../assets/dashboard.png" alt="Peta LocalSend: setiap layar sebagai kartu, dibaca dari kiri ke kanan sejak peluncuran, satu garis berwarna untuk setiap penguji, garis putus-putus di mana hanya robot yang pergi, ringkasan di sebelah kanan" width="100%"></a>

Setiap layar yang dijangkau penguji, dengan jalur masing-masing dalam warnanya sendiri dan peta panas dari titik ketukan mereka. Pilih perangkat di menu Device untuk melihat layar dalam bentuknya (ponsel atau tablet) dan peta panasnya sendiri. Beri komentar pada sebuah layar, atau ubah apa yang salah di dalamnya menjadi sebuah pemeriksaan.

<p align="center"><a href="https://pierridotite.github.io/mobile-agent-testers/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/demo-try-dark.svg"><img src="../../assets/demo-try-light.svg" alt="Try the live demo in your browser" width="190" height="54"></picture></a></p>

Pada sesi Anda sendiri: `python3 scripts/dashboard.py runs/<id>`. Berjalan di komputer Anda dan hasilnya tidak pernah meninggalkannya ([docs/dashboard.md](../../docs/dashboard.md)).

## Setiap bug menjadi sebuah tes

Penguji yang menemukan bug telah menempuh jalur yang tidak akan pernah ditulis oleh skrip mana pun. Setiap penguji Android menyimpan jalur itu sebagai trace, dengan setiap ketukan dinamai sesuai elemen di bawah jari. Dengan `-f replay_path=true`, jalur tersebut diputar ulang di ponsel yang sama tepat setelah agen, tanpa model. Sebuah pemeriksaan yang ditambahkan pada peta menjadikan bug tersebut bagian dari tes: replay mengatakan `bug` selama bug itu masih ada, dan `fixed` setelah hilang ([docs/replay.md](../../docs/replay.md)).

Trace-trace ini mengikuti Explore-Compile-Replay (ECR), format terbuka saya yang mengompilasi jalur seorang agen menjadi sebuah flow [Maestro](https://maestro.dev). Baru Android untuk saat ini. ECR punya repositori sendiri dan sebuah paper, yang diukur di LocalSend dengan trace yang direkam para tester ini: tidak ada regresi sisipan yang berakhir hijau, dan perbaikan satu langkah diterima untuk 25 dari 26 trace yang rusak karena teks yang diubah kata-katanya.

<p align="center"><a href="https://github.com/pierridotite/explore-compile-replay"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/ecr-cta-dark.svg"><img src="../../assets/ecr-cta-light.svg" alt="Buka Explore-Compile-Replay di GitHub: spesifikasi dan paper di balik setiap replay" width="440" height="66"></picture></a><br>
<sub><a href="https://doi.org/10.5281/zenodo.24565285">Baca paper-nya</a> · <a href="https://github.com/pierridotite/explore-compile-replay#paper">Kutip (BibTeX)</a></sub></p>

## Sesi nyata

Aplikasi open source, tanpa yang ditanam. Pada [LocalSend](https://github.com/localsend/localsend) (Flutter, 100 ribu bintang), 20 ponsel dalam 14 bahasa menemukan 46 bug berbeda dalam 69 menit, dengan biaya model $4.62. Satu di antaranya penghambat: pada iPhone SE berbahasa Swedia dengan ukuran teks terbesar, Anda sama sekali tidak bisa mengirim pesan teks.

<details>
<summary>Tiga sesi: LocalSend, AnkiDroid, contoh animasi Flutter</summary>

| Aplikasi | Ponsel | Yang ditemukan agen | Waktu, penggunaan model |
|---|---|---|---|
| [LocalSend](https://github.com/localsend/localsend) (Flutter, 100 ribu bintang) | 20: 10 Android, 10 iOS, 14 bahasa | 46 bug berbeda, 1 penghambat: pada iPhone SE berbahasa Swedia dengan ukuran teks terbesar, Anda sama sekali tidak bisa mengirim pesan teks | 69 mnt, $4.62 |
| [AnkiDroid](https://github.com/ankidroid/Anki-Android) (Kotlin, 12 ribu bintang, APK rilis) | 10 Android | 43 masalah berbeda, di antaranya tombol jawaban yang terpotong setengah pada font 200% dan "Get started" yang masih berbahasa Inggris pada tiga bahasa | kurang dari 10 mnt, $4.69 |
| [Contoh animasi Flutter](https://github.com/flutter/packages/tree/main/packages/animations/example) | 1 Android, 1 iOS | Typo yang sama, dilaporkan oleh kedua agen secara independen, dan aplikasi yang mengabaikan mode gelap | 19 mnt, $0.47 |

</details>

34 dari 46 bug LocalSend tidak ada hubungannya dengan ukuran teks atau aksesibilitas: alur yang rusak, kegagalan senyap, terjemahan yang hilang, tata letak tablet. Tangkapan layar, setiap temuan, dan perintah untuk menjalankannya lagi: [docs/examples.md](docs/examples.md).

## Berkontribusi

[Issue siap dikerjakan](https://github.com/pierridotite/mobile-agent-testers/issues/9), beberapa di antaranya [good first issues](https://github.com/pierridotite/mobile-agent-testers/labels/good%20first%20issue): persona baru, CLI agen lain, GitLab CI, terjemahan. Beri komentar pada yang Anda ambil agar tidak ada dua orang yang membangun hal yang sama. [CONTRIBUTING.md](../../CONTRIBUTING.md) menjelaskan di mana setiap hal dimulai dan cara mengujinya secara offline. Sudah menggabungkan pull request, atau menjalankannya pada aplikasi Anda? [Tunjukkan hasil kerja Anda](../../docs/share.md).

## Versi hosting untuk tim (sedang dijajaki)

Workflow di sini tetap gratis, open source, dan lengkap. Saya sedang menjajaki versi hosting untuk tim dengan aplikasi privat: termasuk runner macOS (pada repo privat, GitHub menghitung setiap menit macOS sepuluh kali lipat) dan dashboard web untuk berbagi laporan dengan seluruh tim, termasuk manajer produk.

Apakah ini akan membantu tim Anda? [Jawab tiga pertanyaan](https://github.com/pierridotite/mobile-agent-testers/issues/new?template=teams.yml) atau [hubungi saya di LinkedIn](https://www.linkedin.com/in/pierre-raffalli/). Sudah menjalankannya pada aplikasi Anda? [Beri tahu saya apa yang ditemukannya dan apa yang menghalangi](https://github.com/pierridotite/mobile-agent-testers/issues/new?template=usage-feedback.yml).

## Riwayat bintang

<a href="https://star-history.com/#pierridotite/mobile-agent-testers&Date"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=pierridotite/mobile-agent-testers&type=Date&theme=dark"><img src="https://api.star-history.com/svg?repos=pierridotite/mobile-agent-testers&type=Date" alt="Star History Chart"></picture></a>

## Kredit

[Claude Code](https://docs.claude.com/en/docs/claude-code) ·
[AXe](https://github.com/cameroncooke/axe) ·
[android-emulator-runner](https://github.com/ReactiveCircus/android-emulator-runner)

## Kontributor

Terima kasih kepada semua yang telah berkontribusi. Ingin membantu? [Mulai di sini](../../CONTRIBUTING.md).

<a href="https://github.com/pierridotite/mobile-agent-testers/graphs/contributors"><img src="https://contrib.rocks/image?repo=pierridotite/mobile-agent-testers" alt="Contributors" /></a>

Dibuat oleh Pierre Raffalli · [LinkedIn](https://www.linkedin.com/in/pierre-raffalli/) · [GitHub](https://github.com/pierridotite) · Lisensi MIT
