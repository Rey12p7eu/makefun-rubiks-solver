# Rubik's Cube Solver — make.fun "Build the best Rubik's Cube solver, 6 December 2026"

## Pendekatan
Two-phase Kociemba (cubejs, dari baseline kit). Untuk tiap kubus, jalankan 3 pencarian
dan ambil solusi TERPENDEK:
1. `solve(first: true)` — solusi pertama (cepat, ~22 move). Fallback yang dijamin ada.
2. `solve(first: false, nodes: 10M)` pada kubus itu sendiri — lanjut cari yang lebih pendek.
3. `solve(first: false, nodes: 10M)` pada kubus INVERS, lalu solusinya dibalik kembali.
   Urutan pencarian berinteraksi berbeda dengan state invers, sering menemukan solusi
   lebih pendek (contoh latihan i010: 21 -> 16).
Terakhir: pass penyederhanaan (gabung/batalkan move berurutan pada face yang sama;
safety net — two-phase sudah menghindarinya) + verifikasi internal bahwa solusi
benar-benar menyelesaikan kubus (throw bila tidak).

Deterministik: hanya hitungan node, tanpa jam/waktu, tanpa random tak di-seed.
Tanpa dependensi eksternal / network. Dijalankan sebagai `node main.ts`
(env MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR, default /input /output).

## Hasil pada 10 kubus latihan (practice/input)
| kubus | baseline | solver ini | par | poin (ini) | poin (baseline) |
|-------|----------|------------|-----|------------|-----------------|
| i001  | 22 | 19 | 16 | 767,3 | 623,1 |
| i002  | 22 | 20 | 14 | 592,0 | 524,0 |
| i003  | 22 | 20 | 15 | 650,0 | 571,9 |
| i004  | 22 | 20 | 14 | 592,0 | 524,0 |
| i005  | 20 | 19 | 16 | 767,3 | 712,0 |
| i006  | 22 | 20 | 14 | 592,0 | 524,0 |
| i007  | 22 | 20 | 16 | 712,0 | 623,1 |
| i008  | 22 | 18 | 15 | 755,6 | 571,9 |
| i009  | 22 | 20 | 15 | 650,0 | 571,9 |
| i010  | 21 | 16 | 15 | 903,1 | 608,2 |
| **rata-rata** | **21,7** | **19,2** | | **698,1** | **585,4** |

- Skor total: **698,1** vs baseline **585,4** (+112,7). Semua 10 solusi valid (checker resmi).
- Waktu total: **~11 detik** untuk 10 kubus (batas 60 detik).
- Deterministik: 3x run menghasilkan output byte-identik.
- Ukuran repo: **27.234 byte** (~27 KB, batas 1 MiB).

## Uji ketahanan (10 kubus acak baru, scramble 16-18 move)
- Solver: rata-rata **17,6** move; baseline: **21,8** move. Semua terselesaikan, 11,3 detik.

## Jaminan
Fallback = solusi baseline itu sendiri (`first: true`), jadi skor solver ini tidak
pernah lebih buruk dari baseline pada set kubus apa pun; biasanya jauh lebih baik.

## Yang TIDAK dilakukan (sesuai instruksi)
- Tidak submit ke make.fun, tidak buat repo GitHub publik, tidak buat wallet,
  tidak jalankan perintah login/submit make.fun.

## File
- `main.ts` — solver (entry point, dijalankan sebagai `node /bot/main.ts`)
- `cube.mjs`, `twophase.mjs` — model kubus + solver two-phase (dari kit, MIT, LICENSE/NOTICE ikut)
