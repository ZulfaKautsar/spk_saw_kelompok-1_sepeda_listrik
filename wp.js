// ============================================================
//  SPK — METODE WEIGHTED PRODUCT (WP)
// ============================================================

function processWP() {
    const btn = document.getElementById('btnHitung');
    if (btn.disabled) return;
    btn.disabled = true;
    const loadingUI   = document.getElementById('loadingBarContainer');
    const progressBar = document.getElementById('progressBar');
    document.getElementById('resultContainer').innerHTML = '';
    loadingUI.style.display = 'block';
    progressBar.style.transition = 'none';
    progressBar.style.width = '0%';
    setTimeout(() => { progressBar.style.transition = 'width 1s linear'; progressBar.style.width = '100%'; }, 10);
    setTimeout(() => { loadingUI.style.display = 'none'; hitungWP(); btn.disabled = false; }, 1100);
}

/* ── helpers ─────────────────────────────────────────────── */
function wpF(n, d)   { return (n == null || isNaN(n)) ? '—' : Number(n).toFixed(d ?? 6); }
function wpHarga(n)  { return 'Rp\u00a0' + Number(n).toLocaleString('id-ID'); }
function wpCell(v,c) { return c === 0 ? wpHarga(v) : formatNumber(v); }

/* ── main ───────────────────────────────────────────────── */
function hitungWP() {
    const table = document.getElementById('spkTable');
    const rows  = table.rows;
    let kriteria=[], bobot=[], tipe=[], alternatif=[], nilai=[];

    for (let i=1; i<rows[0].cells.length-1; i++) {
        const sp = rows[0].cells[i].querySelector('span[contenteditable="true"]');
        kriteria.push(sp ? sp.innerText.trim() : '');
    }
    for (let i=1; i<rows[1].cells.length-1; i++) {
        const b = unformatNumber(rows[1].cells[i].innerText.trim());
        bobot.push(isNaN(b)?0:b);
        const sel = rows[2].cells[i].querySelector('select');
        tipe.push(sel ? sel.value : 'benefit');
    }
    for (let r=3; r<rows.length; r++) {
        alternatif.push(rows[r].cells[0].innerText.trim());
        const row=[];
        for (let c=1; c<rows[r].cells.length-1; c++) {
            const n = unformatNumber(rows[r].cells[c].innerText.trim());
            row.push(isNaN(n)?0:n);
        }
        nilai.push(row);
    }
    const m = kriteria.length;

    /* LANGKAH 1 — Normalisasi Bobot */
    // Bobot sudah ternormalisasi (total |w| = 1), sesuai Excel: W = bobot / 1
    const sumAbs = bobot.reduce((a,b)=>a+Math.abs(b), 0);
    const W      = bobot.map(b => b/sumAbs); // sumAbs = 1.0, sehingga W = bobot

    /* LANGKAH 2 — Vektor S  :  S_i = Π x_ij ^ W_j */
    const komp   = nilai.map(row => row.map((v,c) => Math.pow(v, W[c])));
    const S      = komp.map(k => k.reduce((a,b)=>a*b, 1));
    const totalS = S.reduce((a,b)=>a+b, 0);

    /* LANGKAH 3 — Nilai Preferensi V */
    const V      = S.map(s => s/totalS);

    /* LANGKAH 4 — Ranking */
    const ranked = alternatif.map((a,i)=>({nama:a,s:S[i],v:V[i]}))
                              .sort((a,b)=>b.v-a.v);

    /* ─────────────────── BUILD HTML ─────────────────────── */
    let html = `<h2 class="result-title">Hasil Perhitungan WP — Pemilihan Sepeda Listrik Terbaik</h2>`;

    /* ══ LANGKAH 1 ══ */
    html += `
<div class="step-card">
  <div class="step-header"><span class="step-number">1</span><h3>Normalisasi Bobot</h3></div>
  <p class="step-note">
    W<sub>j</sub> = w<sub>j</sub> / Σ|w<sub>j</sub>| &nbsp;|&nbsp;
    COST &rarr; pangkat <b>negatif (−)</b> &nbsp;|&nbsp; BENEFIT &rarr; pangkat <b>positif (+)</b>
  </p>
  <div class="table-scroll">
  <table class="result-table wp-tbl">
    <thead><tr>
      <th class="wp-no">No</th>
      <th>Kriteria</th>
      <th class="wp-c">Tipe</th>
      <th class="wp-c">Bobot Awal</th>
      <th class="wp-c">Perhitungan</th>
      <th class="wp-c">Bobot W<sub>j</sub></th>
      <th class="wp-c">Tipe Pangkat</th>
    </tr></thead>
    <tbody>
      ${kriteria.map((k,c)=>`
      <tr>
        <td class="wp-c">${c+1}</td>
        <td class="alt-name">${k}</td>
        <td class="wp-c"><span class="badge-${tipe[c]}">${tipe[c].toUpperCase()}</span></td>
        <td class="wp-c">${bobot[c]}</td>
        <td class="wp-c">${bobot[c]} / ${Math.round(sumAbs)}</td>
        <td class="wp-c"><b>${W[c]}</b></td>
        <td class="wp-c"><span class="${W[c]<0?'badge-cost':'badge-benefit'}">${W[c]<0?'Negatif (−)':'Positif (+)'}</span></td>
      </tr>`).join('')}
      <tr class="wp-total">
        <td colspan="3" class="wp-r"><b>TOTAL</b></td>
        <td class="wp-c"><b>${Math.round(sumAbs)}</b></td>
        <td></td>
        <td class="wp-c"><b>${Math.round(W.reduce((a,b)=>a+b,0))}</b></td>
        <td></td>
      </tr>
    </tbody>
  </table>
  </div>
</div>`;

    /* ══ LANGKAH 2 ══ */
    /* 2a: tabel komponen */
    html += `
<div class="step-card">
  <div class="step-header"><span class="step-number">2</span><h3>Menghitung Nilai Vektor S</h3></div>
  <p class="step-note">
    S<sub>i</sub> = &prod; X<sub>ij</sub><sup>W<sub>j</sub></sup>
    &nbsp;—&nbsp; COST: pangkat negatif &nbsp;|&nbsp; BENEFIT: pangkat positif
  </p>

  <p class="wp-sub-label">2a &mdash; Tabel Komponen X<sup>W</sup> per Kriteria</p>
  <div class="table-scroll">
  <table class="result-table wp-tbl">
    <thead><tr>
      <th class="wp-no">No</th>
      <th>Alternatif</th>
      ${kriteria.map((k,c)=>`<th class="wp-c">${k}<br><small>W<sub>j</sub>=${W[c]}</small></th>`).join('')}
      <th class="wp-c wp-scol">Nilai S<sub>i</sub></th>
    </tr></thead>
    <tbody>
      ${nilai.map((row,r)=>`
      <tr>
        <td class="wp-c">${r+1}</td>
        <td class="alt-name">${alternatif[r]}</td>
        ${komp[r].map((k,c)=>`
        <td class="wp-c">
          <span class="wp-base">${wpCell(row[c],c)}<sup>${W[c]}</sup></span>
          <span class="wp-hasil">= ${wpF(k,6)}</span>
        </td>`).join('')}
        <td class="wp-c wp-scol"><b>${wpF(S[r],6)}</b></td>
      </tr>`).join('')}
      <tr class="wp-total">
        <td colspan="${2+m}" class="wp-r"><b>Total Seluruh Nilai S (&Sigma; S)</b></td>
        <td class="wp-c wp-scol"><b>${wpF(totalS,6)}</b></td>
      </tr>
    </tbody>
  </table>
  </div>

  <p class="wp-sub-label" style="margin-top:20px">2b &mdash; Rumus Perkalian Lengkap</p>
  <div class="table-scroll">
  <table class="result-table wp-tbl">
    <thead><tr>
      <th class="wp-no">No</th>
      <th>Alternatif</th>
      <th>Perhitungan (Nilai ^ Pangkat)</th>
      <th class="wp-c wp-scol">Nilai S<sub>i</sub></th>
    </tr></thead>
    <tbody>
      ${nilai.map((row,r)=>{
        const rumus = row.map((v,c)=>`(${c===0?v.toLocaleString('id-ID'):v}^${W[c]})`).join(' &times; ');
        return `
      <tr>
        <td class="wp-c">${r+1}</td>
        <td class="alt-name">${alternatif[r]}</td>
        <td class="wp-rumus">${rumus}</td>
        <td class="wp-c wp-scol"><b>${wpF(S[r],6)}</b></td>
      </tr>`;}).join('')}
      <tr class="wp-total">
        <td colspan="3" class="wp-r"><b>Total Seluruh Nilai S</b></td>
        <td class="wp-c wp-scol"><b>${wpF(totalS,6)}</b></td>
      </tr>
    </tbody>
  </table>
  </div>
</div>`;

    /* ══ LANGKAH 3 ══ */
    html += `
<div class="step-card">
  <div class="step-header"><span class="step-number">3</span><h3>Nilai Preferensi (V)</h3></div>
  <p class="step-note">V<sub>i</sub> = S<sub>i</sub> / &Sigma; S<sub>i</sub></p>
  <div class="table-scroll">
  <table class="result-table wp-tbl">
    <thead><tr>
      <th class="wp-no">No</th>
      <th>Alternatif</th>
      <th class="wp-c">Nilai S<sub>i</sub></th>
      <th class="wp-c">Perhitungan</th>
      <th class="wp-c wp-vcol">Nilai V<sub>i</sub></th>
    </tr></thead>
    <tbody>
      ${alternatif.map((a,r)=>`
      <tr>
        <td class="wp-c">${r+1}</td>
        <td class="alt-name">${a}</td>
        <td class="wp-c">${wpF(S[r],6)}</td>
        <td class="wp-c">${wpF(S[r],6)} / ${wpF(totalS,6)}</td>
        <td class="wp-c wp-vcol"><b>${wpF(V[r],6)}</b></td>
      </tr>`).join('')}
      <tr class="wp-total">
        <td colspan="4" class="wp-r"><b>TOTAL</b></td>
        <td class="wp-c wp-vcol"><b>${wpF(V.reduce((a,b)=>a+b,0),4)}</b></td>
      </tr>
    </tbody>
  </table>
  </div>
</div>`;

    /* ══ LANGKAH 4 ══ */
    const medal  = ['🏆','🥈','🥉'];
    const rCls   = ['rank-1','rank-2','rank-3'];
    html += `
<div class="step-card">
  <div class="step-header"><span class="step-number">4</span><h3>Perangkingan Akhir</h3></div>
  <p class="step-note">Alternatif dengan nilai V tertinggi adalah pilihan terbaik.</p>
  <div class="table-scroll">
  <table class="result-table wp-tbl ranking-table">
    <thead><tr>
      <th class="wp-c">Peringkat</th>
      <th>Alternatif</th>
      <th class="wp-c">Nilai S<sub>i</sub></th>
      <th class="wp-c wp-vcol">Nilai V<sub>i</sub></th>
      <th class="wp-c">Keterangan</th>
    </tr></thead>
    <tbody>
      ${ranked.map((item,i)=>`
      <tr class="${rCls[i]||''}">
        <td class="wp-c"><b>${i+1} ${medal[i]||''}</b></td>
        <td class="alt-name">${item.nama}</td>
        <td class="wp-c">${wpF(item.s,6)}</td>
        <td class="wp-c wp-vcol"><b>${wpF(item.v,6)}</b></td>
        <td class="wp-c">${i===0?'<span class="badge-best">Sepeda Listrik Terbaik ✓</span>':''}</td>
      </tr>`).join('')}
    </tbody>
  </table>
  </div>
</div>`;

    document.getElementById('resultContainer').innerHTML = html;
}
