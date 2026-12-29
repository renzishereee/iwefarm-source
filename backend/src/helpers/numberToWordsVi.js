const DV = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

const docBaChuSo = (baso, dayDu) => {
  const tram = Math.floor(baso / 100);
  const chuc = Math.floor((baso % 100) / 10);
  const donvi = baso % 10;
  let kq = '';
  if (dayDu || tram > 0) {
    kq += DV[tram] + ' trăm';
    if (chuc === 0 && donvi > 0) kq += ' lẻ';
  }
  if (chuc > 1) {
    kq += ' ' + DV[chuc] + ' mươi';
    if (donvi === 1) kq += ' mốt';
    else if (donvi === 5) kq += ' lăm';
    else if (donvi > 0) kq += ' ' + DV[donvi];
  } else if (chuc === 1) {
    kq += ' mười';
    if (donvi === 5) kq += ' lăm';
    else if (donvi > 0) kq += ' ' + DV[donvi];
  } else if (donvi > 0) {
    kq += ' ' + DV[donvi];
  }
  return kq.trim();
};

export const docSo = (num) => {
  let n = Math.round(Number(num) || 0);
  if (n === 0) return 'không';
  const scales = ['', ' nghìn', ' triệu', ' tỷ'];
  const groups = [];
  while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
  const parts = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    const dayDu = i < groups.length - 1;
    let scaleName;
    if (i < 4) scaleName = scales[i];
    else if (i === 4) scaleName = ' nghìn tỷ';
    else if (i === 5) scaleName = ' triệu tỷ';
    else scaleName = '';
    parts.push(docBaChuSo(groups[i], dayDu) + scaleName);
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
};

export const docTien = (num) => {
  const s = docSo(num) + ' đồng';
  return s.charAt(0).toUpperCase() + s.slice(1);
};
