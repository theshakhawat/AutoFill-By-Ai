// Generates small sample files for <input type="file">: an avatar image, a one-page CV PDF or a text file.
// Everything is created locally; nothing is downloaded or uploaded by the extension.
(() => {
  const A = (self.__AFBA = self.__AFBA || {});
  if (A.files) return;

  const IMAGE_EXT = /\.(png|jpe?g|webp|gif|bmp)$/i;

  function acceptList(field) {
    return String(field.accept || '')
      .toLowerCase()
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  // Decide which kind of file fits the field: 'png' | 'jpeg' | 'pdf' | 'doc' | 'txt' | 'csv' | null
  function pickKind(field) {
    const acc = acceptList(field);
    const text = (field.label + ' ' + field.name + ' ' + field.help).toLowerCase();
    const wantsImage = /photo|picture|avatar|image|selfie|logo|headshot|profile pic/.test(text);
    if (!acc.length) return wantsImage ? 'png' : 'pdf';
    const has = (t) => acc.some((a) => a === t);
    const imageOk = acc.some((a) => a === 'image/*' || a.startsWith('image/') || IMAGE_EXT.test(a));
    const pdfOk = has('.pdf') || has('application/pdf');
    if (imageOk && (wantsImage || !pdfOk)) {
      if (has('image/*') || has('.png') || has('image/png')) return 'png';
      return 'jpeg';
    }
    if (pdfOk) return 'pdf';
    if (has('.doc') || has('application/msword')) return 'doc';
    if (has('.txt') || has('text/plain') || has('text/*')) return 'txt';
    if (has('.csv') || has('text/csv')) return 'csv';
    if (imageOk) return 'png';
    return null; // e.g. only .docx / .zip accepted: skip rather than upload something invalid
  }

  function initials(p) {
    return ((p.firstName || '?')[0] + (p.lastName || '')[0]).toUpperCase();
  }

  function slug(p) {
    return (p.firstName + '-' + p.lastName).toLowerCase().normalize('NFD').replace(/[^a-z0-9-]/g, '');
  }

  function avatar(persona, type) {
    return new Promise((resolve) => {
      const size = 400;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const hue = Math.floor(Math.random() * 360);
      const grad = g.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, `hsl(${hue}, 65%, 55%)`);
      grad.addColorStop(1, `hsl(${(hue + 40) % 360}, 65%, 40%)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      g.fillStyle = '#fff';
      g.font = 'bold 160px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(initials(persona), size / 2, size / 2 + 8);
      c.toBlob((b) => resolve(b), type === 'jpeg' ? 'image/jpeg' : 'image/png', 0.9);
    });
  }

  // Minimal valid single-page PDF with Helvetica text.
  function cvPdf(p) {
    const esc = (s) =>
      String(s)
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/ß/g, 'ss')
        .replace(/[\\()]/g, (m) => '\\' + m)
        .replace(/[^\x20-\x7e]/g, '?');
    const a = p.address || {};
    const lines = [
      [24, 'Curriculum Vitae'],
      [16, p.fullName],
      [11, p.jobTitle + ' at ' + p.company],
      [11, 'Email: ' + p.email],
      [11, 'Phone: ' + p.phoneNational],
      [11, 'Address: ' + [a.line1, a.city, a.zip, a.country].filter(Boolean).join(', ')],
      [11, ''],
      [13, 'Summary'],
      [11, 'Detail-oriented professional with experience in teamwork, communication and problem solving.'],
      [11, ''],
      [13, 'Education'],
      [11, p.university || 'National University']
    ];
    let y = 780;
    let content = 'BT\n';
    for (const [size, text] of lines) {
      content += `/F1 ${size} Tf 1 0 0 1 60 ${y} Tm (${esc(text)}) Tj\n`;
      y -= size + 12;
    }
    content += 'ET';
    const objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [];
    objs.forEach((o, i) => {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) pdf += String(off).padStart(10, '0') + ' 00000 n \n';
    pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([pdf], { type: 'application/pdf' });
  }

  function cvText(p) {
    const a = p.address || {};
    return [p.fullName, p.jobTitle + ' at ' + p.company, p.email, p.phoneNational, [a.line1, a.city, a.country].filter(Boolean).join(', ')].join('\n');
  }

  async function make(field, persona) {
    const kind = pickKind(field);
    if (!kind) return null;
    const base = slug(persona) || 'sample';
    if (kind === 'png' || kind === 'jpeg') {
      const blob = await avatar(persona, kind);
      return blob && new File([blob], `${base}-photo.${kind === 'jpeg' ? 'jpg' : 'png'}`, { type: blob.type, lastModified: Date.now() });
    }
    if (kind === 'pdf') return new File([cvPdf(persona)], `${base}-cv.pdf`, { type: 'application/pdf', lastModified: Date.now() });
    if (kind === 'doc') return new File([cvText(persona)], `${base}-cv.doc`, { type: 'application/msword', lastModified: Date.now() });
    if (kind === 'csv') return new File(['name,email,phone\n' + [persona.fullName, persona.email, persona.phoneNational].join(',')], `${base}.csv`, { type: 'text/csv' });
    return new File([cvText(persona)], `${base}.txt`, { type: 'text/plain', lastModified: Date.now() });
  }

  // Attach a generated file to the input. Returns true on success.
  async function attach(input, field, persona) {
    const file = await make(field, persona);
    if (!file) return false;
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    input.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    A.filler.track(input, () => {
      input.value = '';
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return true;
  }

  A.files = { pickKind, make, attach };
})();
