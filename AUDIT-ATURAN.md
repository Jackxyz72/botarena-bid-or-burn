# AUDIT ATURAN SEBELUM KODE — BID OR BURN (aturan 84)
Ditulis sebelum kode entry. Sumber: ~/memory/topics/game-contest-rules.md 1-85,
skill makefun_game_contest + makefun-playbook, pola pikir brief Astra (aturan 75).

## Konsep satu mesin (74/75/83)
BID OR BURN — every win burns your core (Tawar atau Terbakar).
Sealed bid terendah menang crate; menang = kapasitas core 24 terbakar sebesar size
order, panel badan copot terlihat. Resource dua guna (50): kapasitas = amunisi
menang sekaligus nyawa; habis = tidak bisa bid lagi. Keputusan pengorbanan bernama:
BID LOW / PASS / BURN CORE dengan harga-akibat tertulis (49/57).

## Sim jujur (4/48/53/56) — semua angka dari engine
- 30 orders/sequence, size 1-5, ceiling 8-28, cost 3/unit.
- Bid valid: cost < bid <= ceiling dan kapasitas >= size. Terendah menang,
  tie = Seat A (tetap, ditampilkan). Menang: kapasitas -= size, profit += bid-cost.
  Tidak ada bid valid = order ke nobody.
- Sequence dimainkan 2x, seat swap, kapasitas reset 24 tiap playing.
- 8 bot deterministik strategi beda; liga 28 pairs x 5 seeds x 60 orders
  = 8.400 duel-orders (16.800 bid dievaluasi). Footer memakai angka ini,
  bukan perkalian karangan.
- Replay: seed + log hash besar; seed sama = log sama (hash dibuktikan di shot 3).

## Audit per kelompok aturan
- Gerbang (1,3,5,6,55): tidak submit tanpa gas submit; root-run dari / dua kali
  byte-identical; 4 screenshot <=256KiB sisi panjang <=1280; bundle+check dicoba,
  flag repo = berhenti lapor approval persis.
- Genre/juri (8-13,62): BotArena duel dominan; shot1 jawab game apa+menang gimana;
  jangkar bot gladiator 60-70% frame; satu kalimat headline gede; board bersih.
- Depth (14-18,38,41,46-50,53-54,56-57,63,65,79-80,82): tiap sistem token visual
  gede + kepakai keputusan: core capacity meter (badan copot), sealed bid token,
  ceiling/cost margin, seat-swap, replay ghost+hash, bracket liga, minimap arena,
  panel ikon kotak warna angka headline, footer jujur sama tiap shot.
- Visual (19-26,40,61,67,69-70,72,76-78): full painted mahal dari shot1, dunia
  luas kamera wide, 4 shot beda total komposisi/kamera/palet/cahaya/tempat
  (colosseum pagi / duel bid terbakar senja / replay ghost malam teal /
  final liga fajar emas bot rusak vs utuh), rivet/seam/tekstur/bayangan/refleksi,
  supersample 2x downscale 1280, thumbnail 320px dicek.
- HUD (27-29,82): kaca transparan, nol overlap, minimap panel sendiri,
  tulisan gede kebaca 3 detik, panel tidak kayak koran.
- Sistem hidup (30-34): kontrol BID LOW/PASS/BURN CORE beneran jalan lawan bot,
  minimap sinkron sim, fase cahaya per shot sinkron klaim, WebAudio original.
- Sinkron/pola (35-37,44,52,58-60,64,68,71,81): nama/angka/palet sama antar shot,
  pola winner struktur bukan identitas, lapor lengkap defect jujur + shot satu-satu.
- Tidak berlaku genre ini: flight cockpit (42/45), YOU label (23: bot = kendaraan/
  aktor mesin, nama bot di dada), rumah/interior (33).
- Aturan 85 sudah jalan: user memilih konsep ini dari pilihan; build hanya ini.
